import { createHash } from "node:crypto";
import { and, desc, eq, isNull, lte, sql } from "drizzle-orm";
import { db } from "../database";
import {
  channels,
  chatSenders,
  communities,
  communityScores,
  giveawayEntries,
  giveaways,
  webhookReceipts,
} from "../database/schema";
import { canActivate } from "./provider";

export async function recordCommunityChat(event: {
  broadcaster: number;
  subscription: string;
  messageId: string;
  at: number;
  viewer: number;
  name: string;
  joins: boolean;
}) {
  if (event.viewer === event.broadcaster) return;
  const [channel] = await db
    .select({
      owner: channels.owner,
      slug: channels.slug,
      enabled: communities.enabledAt,
      bot: chatSenders.kickId,
    })
    .from(channels)
    .innerJoin(communities, eq(communities.owner, channels.owner))
    .leftJoin(chatSenders, eq(chatSenders.owner, channels.owner))
    .where(
      and(
        eq(channels.broadcaster, event.broadcaster),
        eq(channels.subscription, event.subscription),
        eq(channels.active, true),
      ),
    )
    .limit(1);
  if (
    !channel?.enabled ||
    event.at < channel.enabled ||
    event.viewer === channel.bot ||
    !canActivate(channel.slug)
  )
    return;
  const receipt = `community:${createHash("sha256").update(`${event.broadcaster}:${event.messageId}`).digest("hex")}`;
  // The receipt and counters commit together, even if Kick retries a message ID under a new delivery ID.
  await db.transaction(async (tx) => {
    const [active] = await tx
      .select({ owner: channels.owner })
      .from(channels)
      .innerJoin(communities, eq(channels.owner, communities.owner))
      .where(
        and(
          eq(channels.owner, channel.owner),
          eq(channels.active, true),
          eq(channels.subscription, event.subscription),
          eq(communities.enabledAt, channel.enabled!),
        ),
      )
      .limit(1);
    if (!active) return;
    const [claimed] = await tx
      .insert(webhookReceipts)
      .values({ id: receipt, received: Date.now() })
      .onConflictDoNothing()
      .returning({ id: webhookReceipts.id });
    if (!claimed) return;
    const getsPoint = sql`${event.at} >= ${communityScores.lastPoint} + 30000`;
    await tx
      .insert(communityScores)
      .values({
        owner: channel.owner,
        viewer: event.viewer,
        name: event.name,
        messages: 1,
        points: 1,
        lastPoint: event.at,
      })
      .onConflictDoUpdate({
        target: [communityScores.owner, communityScores.viewer],
        set: {
          name: event.name,
          messages: sql`${communityScores.messages} + 1`,
          points: sql`${communityScores.points} + CASE WHEN ${getsPoint} THEN 1 ELSE 0 END`,
          lastPoint: sql`CASE WHEN ${getsPoint} THEN ${event.at} ELSE ${communityScores.lastPoint} END`,
        },
      });
    if (!event.joins) return;
    const [open] = await tx
      .select({ id: giveaways.id })
      .from(giveaways)
      .where(
        and(
          eq(giveaways.owner, channel.owner),
          isNull(giveaways.closedAt),
          lte(giveaways.startedAt, event.at),
        ),
      )
      .orderBy(desc(giveaways.startedAt))
      .limit(1);
    if (open)
      await tx
        .insert(giveawayEntries)
        .values({ giveaway: open.id, viewer: event.viewer, name: event.name })
        .onConflictDoNothing();
  });
}
