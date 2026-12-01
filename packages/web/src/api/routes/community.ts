import { randomInt } from "node:crypto";
import { ORPCError } from "@orpc/server";
import { and, asc, count, desc, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { base } from "../__core/app";
import { db } from "../database";
import {
  channels,
  communities,
  communityScores,
  giveawayEntries,
  giveaways,
} from "../database/schema";
import { canActivate } from "../kick/provider";
import { studioOwner } from "../kick/studio-owner";

const giveawayFields = {
  id: giveaways.id,
  title: giveaways.title,
  startedAt: giveaways.startedAt,
  closedAt: giveaways.closedAt,
  winner: giveaways.winner,
};
async function latest(owner: string) {
  const [item] = await db
    .select(giveawayFields)
    .from(giveaways)
    .where(eq(giveaways.owner, owner))
    .orderBy(desc(giveaways.startedAt), desc(giveaways.id))
    .limit(1);
  if (!item) return null;
  const [entries] = await db
    .select({ n: count() })
    .from(giveawayEntries)
    .where(eq(giveawayEntries.giveaway, item.id));
  return { ...item, entries: entries.n };
}
const needChannel = () => new ORPCError("FORBIDDEN", { message: "Эхлээд Kick сувгаа холбоно уу." });
const needCommunity = () =>
  new ORPCError("FORBIDDEN", { message: "Эхлээд үзэгчийн хуудсаа идэвхжүүлнэ үү." });

export const community = {
  status: studioOwner.handler(async ({ context }) => {
    const owner = context.user.id;
    const [channel] = await db
      .select({ slug: channels.slug, active: channels.active, since: communities.enabledAt })
      .from(channels)
      .leftJoin(communities, eq(channels.owner, communities.owner))
      .where(eq(channels.owner, owner))
      .limit(1);
    return {
      slug: channel?.slug ?? null,
      available: !!channel?.active && canActivate(channel.slug),
      enabled: !!channel?.since,
      giveaway: channel?.since ? await latest(owner) : null,
    };
  }),
  visibility: studioOwner
    .input(z.object({ enabled: z.boolean() }))
    .handler(async ({ context, input }) => {
      const owner = context.user.id;
      await db.transaction(async (tx) => {
        const [channel] = await tx
          .select({ slug: channels.slug, active: channels.active })
          .from(channels)
          .where(eq(channels.owner, owner))
          .limit(1);
        if (!channel || (input.enabled && (!channel.active || !canActivate(channel.slug))))
          throw needChannel();
        const now = Date.now();
        await tx
          .insert(communities)
          .values({ owner, enabledAt: input.enabled ? now : null })
          .onConflictDoUpdate({
            target: communities.owner,
            set: {
              enabledAt: input.enabled ? sql`coalesce(${communities.enabledAt}, ${now})` : null,
            },
          });
        if (!input.enabled)
          await tx
            .update(giveaways)
            .set({ closedAt: now })
            .where(and(eq(giveaways.owner, owner), isNull(giveaways.closedAt)));
      });
      return { ok: true };
    }),
  start: studioOwner
    .input(z.object({ title: z.string().trim().min(1).max(100) }))
    .handler(async ({ context, input }) => {
      const owner = context.user.id;
      return db.transaction(async (tx) => {
        const [channel] = await tx
          .select({ slug: channels.slug, active: channels.active, enabled: communities.enabledAt })
          .from(channels)
          .leftJoin(communities, eq(channels.owner, communities.owner))
          .where(eq(channels.owner, owner))
          .limit(1);
        if (!channel?.active || !canActivate(channel.slug)) throw needChannel();
        if (!channel.enabled) throw needCommunity();
        const [prior] = await tx
          .select(giveawayFields)
          .from(giveaways)
          .where(eq(giveaways.owner, owner))
          .orderBy(desc(giveaways.startedAt), desc(giveaways.id))
          .limit(1);
        if (prior && !prior.winner) {
          const [total] = await tx
            .select({ n: count() })
            .from(giveawayEntries)
            .where(eq(giveawayEntries.giveaway, prior.id));
          if (!prior.closedAt || total.n)
            throw new ORPCError("CONFLICT", { message: "Өмнөх giveaway-гаа дуусгана уу." });
        }
        const id = crypto.randomUUID();
        await tx.insert(giveaways).values({ id, owner, title: input.title, startedAt: Date.now() });
        return { id };
      });
    }),
  close: studioOwner.input(z.object({ id: z.uuid() })).handler(async ({ context, input }) => {
    const [item] = await db
      .update(giveaways)
      .set({ closedAt: Date.now() })
      .where(
        and(
          eq(giveaways.id, input.id),
          eq(giveaways.owner, context.user.id),
          isNull(giveaways.closedAt),
        ),
      )
      .returning({ id: giveaways.id });
    if (!item) throw new ORPCError("NOT_FOUND", { message: "Нээлттэй giveaway олдсонгүй." });
    return item;
  }),
  draw: studioOwner.input(z.object({ id: z.uuid() })).handler(async ({ context, input }) =>
    db.transaction(async (tx) => {
      const scope = and(eq(giveaways.id, input.id), eq(giveaways.owner, context.user.id));
      const [item] = await tx.select(giveawayFields).from(giveaways).where(scope).limit(1);
      if (!item) throw new ORPCError("NOT_FOUND", { message: "Giveaway олдсонгүй." });
      if (!item.closedAt)
        throw new ORPCError("CONFLICT", { message: "Эхлээд бүртгэлээ хаана уу." });
      if (item.winner) return { winner: item.winner };
      const filter = eq(giveawayEntries.giveaway, input.id);
      const [total] = await tx.select({ n: count() }).from(giveawayEntries).where(filter);
      if (!total.n) throw new ORPCError("CONFLICT", { message: "Бүртгүүлсэн хүн алга." });
      const [picked] = await tx
        .select({ name: giveawayEntries.name })
        .from(giveawayEntries)
        .where(filter)
        .orderBy(asc(giveawayEntries.viewer))
        .limit(1)
        .offset(randomInt(total.n));
      await tx
        .update(giveaways)
        .set({ winner: picked.name })
        .where(and(scope, isNull(giveaways.winner)));
      return { winner: picked.name };
    }),
  ),
  viewer: base
    .input(
      z.object({
        slug: z
          .string()
          .trim()
          .min(1)
          .max(60)
          .regex(/^[a-z0-9_-]+$/i),
      }),
    )
    .handler(async ({ input }) => {
      const [channel] = await db
        .select({ owner: channels.owner, slug: channels.slug, enabled: communities.enabledAt })
        .from(channels)
        .innerJoin(communities, eq(channels.owner, communities.owner))
        .where(and(eq(channels.slug, input.slug.toLowerCase()), eq(channels.active, true)))
        .limit(1);
      if (!channel?.enabled || !canActivate(channel.slug)) return null;
      const [giveaway, leaderboard] = await Promise.all([
        latest(channel.owner),
        db
          .select({
            name: communityScores.name,
            messages: communityScores.messages,
            points: communityScores.points,
          })
          .from(communityScores)
          .where(eq(communityScores.owner, channel.owner))
          .orderBy(
            desc(communityScores.points),
            desc(communityScores.messages),
            desc(communityScores.viewer),
          )
          .limit(100),
      ]);
      return {
        slug: channel.slug,
        giveaway: giveaway && {
          title: giveaway.title,
          entries: giveaway.entries,
          closed: !!giveaway.closedAt,
          winner: giveaway.winner,
        },
        leaderboard,
      };
    }),
};
