import { ORPCError } from "@orpc/server";
import { and, asc, desc, eq, gt, inArray, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../database";
import { channels, songQueue, songSettings } from "../database/schema";
import { canActivate } from "../kick/provider";
import { studioOwner } from "../kick/studio-owner";
import { songHistoryMs, songQueueLimit } from "../kick/song-parser";

const fields = {
  id: songQueue.id,
  video: songQueue.video,
  name: songQueue.name,
  created: songQueue.created,
  updated: songQueue.updated,
  status: songQueue.status,
};
const missing = () =>
  new ORPCError("NOT_FOUND", { message: "Хүсэлт олдсонгүй эсвэл төлөв нь өөрчлөгдсөн байна." });
const transitions = {
  approve: ["pending", "queued"],
  reject: ["pending", "rejected"],
  play: ["queued", "played"],
  remove: ["queued", "removed"],
} as const;

export const songRequests = {
  status: studioOwner.handler(async ({ context }) => {
    const owner = context.user.id;
    const scope = eq(songQueue.owner, owner);
    const [settings, active, history] = await Promise.all([
      db
        .select({
          slug: channels.slug,
          active: channels.active,
          subscription: channels.subscription,
          enabled: songSettings.enabled,
        })
        .from(channels)
        .leftJoin(songSettings, eq(channels.owner, songSettings.owner))
        .where(eq(channels.owner, owner))
        .limit(1),
      db
        .select(fields)
        .from(songQueue)
        .where(and(scope, inArray(songQueue.status, ["pending", "queued"])))
        .orderBy(asc(songQueue.position), asc(songQueue.created), asc(songQueue.id))
        .limit(songQueueLimit),
      db
        .select(fields)
        .from(songQueue)
        .where(
          and(
            scope,
            inArray(songQueue.status, ["played", "rejected", "removed"]),
            gt(songQueue.updated, Date.now() - songHistoryMs),
          ),
        )
        .orderBy(desc(songQueue.updated), desc(songQueue.id))
        .limit(20),
    ]);
    const channel = settings[0];
    return {
      enabled: !!channel?.enabled,
      available: !!(channel?.active && channel.subscription && canActivate(channel.slug)),
      pending: active.filter((row) => row.status === "pending"),
      queue: active.filter((row) => row.status === "queued"),
      history,
      limit: songQueueLimit,
    };
  }),
  settings: studioOwner
    .input(z.object({ enabled: z.boolean() }))
    .handler(async ({ context, input }) => {
      const owner = context.user.id;
      await db.transaction(async (tx) => {
        const [channel] = await tx
          .select({
            slug: channels.slug,
            active: channels.active,
            subscription: channels.subscription,
          })
          .from(channels)
          .where(eq(channels.owner, owner))
          .limit(1);
        if (
          !channel ||
          (input.enabled &&
            (!channel.active || !channel.subscription || !canActivate(channel.slug)))
        )
          throw new ORPCError("CONFLICT", { message: "Эхлээд Kick сувгаа идэвхжүүлнэ үү." });
        const now = Date.now();
        await tx
          .insert(songSettings)
          .values({ owner, enabled: input.enabled, enabledAt: now })
          .onConflictDoUpdate({
            target: songSettings.owner,
            set: {
              enabled: input.enabled,
              enabledAt: sql`case when ${songSettings.enabled} = ${Number(input.enabled)} then ${songSettings.enabledAt} else ${now} end`,
            },
          });
      });
      return { ok: true };
    }),
  transition: studioOwner
    .input(z.object({ id: z.uuid(), action: z.enum(["approve", "reject", "play", "remove"]) }))
    .handler(async ({ context, input }) => {
      const owner = context.user.id;
      const [from, status] = transitions[input.action];
      const [updated] = await db
        .update(songQueue)
        .set({
          status,
          updated: Date.now(),
          position:
            status === "queued"
              ? sql`(select coalesce(max(q.position), 0) + 1 from ${songQueue} q where q.owner = ${owner} and q.status = 'queued')`
              : null,
        })
        .where(
          and(eq(songQueue.owner, owner), eq(songQueue.id, input.id), eq(songQueue.status, from)),
        )
        .returning({ id: songQueue.id });
      if (!updated) throw missing();
      return updated;
    }),
  move: studioOwner
    .input(z.object({ id: z.uuid(), neighbor: z.uuid(), direction: z.enum(["up", "down"]) }))
    .handler(async ({ context, input }) => {
      const scope = and(eq(songQueue.owner, context.user.id), eq(songQueue.status, "queued"));
      return db.transaction(async (tx) => {
        const [item] = await tx
          .select({ position: songQueue.position })
          .from(songQueue)
          .where(and(scope, eq(songQueue.id, input.id)))
          .limit(1);
        if (item?.position == null) throw missing();
        const up = input.direction === "up";
        const [neighbor] = await tx
          .select({ id: songQueue.id, position: songQueue.position })
          .from(songQueue)
          .where(
            and(
              scope,
              up ? lt(songQueue.position, item.position) : gt(songQueue.position, item.position),
            ),
          )
          .orderBy(up ? desc(songQueue.position) : asc(songQueue.position))
          .limit(1);
        if (neighbor?.id !== input.neighbor || neighbor.position == null)
          throw new ORPCError("CONFLICT", {
            message: "Дараалал өөрчлөгдсөн байна. Дахин оролдоно уу.",
          });
        await tx
          .update(songQueue)
          .set({
            position: sql`case when ${songQueue.id} = ${input.id} then ${neighbor.position} else ${item.position} end`,
          })
          .where(and(scope, inArray(songQueue.id, [input.id, neighbor.id])));
        return { ok: true };
      });
    }),
};
