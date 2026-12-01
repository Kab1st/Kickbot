import { and, eq, inArray, lt, sql } from "drizzle-orm";
import { db } from "../database";
import { channels, songQueue, songSettings } from "../database/schema";
import { canActivate } from "./provider";
import { songCooldownMs, songHistoryMs, songQueueLimit, youtubeRequest } from "./song-parser";

type RequestEvent = {
  broadcaster: number;
  subscription: string;
  content: string;
  at: number;
  sender?: { viewer: number; name: string; messageId: string };
};

// Called only after Kick signature and event type verification. No chat is sent or stored.
export async function ingestSongRequest(event: RequestEvent) {
  const [channel] = await db
    .select({ owner: channels.owner, slug: channels.slug, since: songSettings.enabledAt })
    .from(channels)
    .innerJoin(songSettings, eq(channels.owner, songSettings.owner))
    .where(
      and(
        eq(channels.active, true),
        eq(channels.subscription, event.subscription),
        eq(channels.broadcaster, event.broadcaster),
        eq(songSettings.enabled, true),
      ),
    )
    .limit(1);
  if (!channel || !canActivate(channel.slug)) return false;
  const video = youtubeRequest(event.content);
  if (!video || !event.sender || event.at < channel.since) return true;
  const { viewer, name, messageId } = event.sender;
  const { owner } = channel;
  const now = Date.now();
  // One guarded write: enforce capacity and cooldown even across concurrent webhook deliveries.
  await db.run(sql`
    insert into ${songQueue} (id, owner, message_id, video, viewer, name, created, updated, status)
    select ${crypto.randomUUID()}, ${owner}, ${messageId}, ${video}, ${viewer}, ${name}, ${now}, ${now}, 'pending'
    where exists (
      select 1 from ${songSettings} s join ${channels} c on c.owner = s.owner
      where s.owner = ${owner} and s.enabled = 1 and s.enabled_at = ${channel.since}
        and c.active = 1 and c.subscription = ${event.subscription} and c.broadcaster = ${event.broadcaster}
    ) and (select count(*) from ${songQueue} where owner = ${owner} and status in ('pending', 'queued')) < ${songQueueLimit}
      and not exists (select 1 from ${songQueue} where owner = ${owner} and viewer = ${viewer} and created > ${now - songCooldownMs})
    on conflict do nothing
  `);
  return true;
}

export const pruneSongHistory = (now: number) =>
  db
    .delete(songQueue)
    .where(
      and(
        inArray(songQueue.status, ["rejected", "played", "removed"]),
        lt(songQueue.updated, now - songHistoryMs),
      ),
    );
