import { ORPCError } from "@orpc/server";
import { and, count, eq } from "drizzle-orm";
import { z } from "zod";
import { studioOwner as authenticated } from "../kick/studio-owner";
import { db } from "../database";
import { account, automations, channels, chatSenders, chatSenderStates } from "../database/schema";
import { beginChatSender } from "../kick/chat-sender";
import { access, canActivate, discover, subscribe, unsubscribe } from "../kick/provider";
const publicChannel = () => ({
  slug: channels.slug,
  active: channels.active,
  lastError: channels.lastError,
  errorAt: channels.errorAt,
});
const itemFields = {
  id: automations.id,
  kind: automations.kind,
  name: automations.name,
  message: automations.message,
  active: automations.active,
  seconds: automations.seconds,
};
const row = (owner: string) => eq(channels.owner, owner);
const notify = () =>
  new ORPCError("BAD_GATEWAY", {
    message:
      "Kick тохиргоог баталгаажуулж чадсангүй. Дахин нэвтэрч үзээд, Developer хэсэгт webhook идэвхтэй эсэхийг шалгана уу.",
  });
export const studio = {
  status: authenticated.handler(async ({ context }) => {
    const [channel] = await db
      .select(publicChannel())
      .from(channels)
      .where(row(context.user.id))
      .limit(1);
    const items = await db
      .select(itemFields)
      .from(automations)
      .where(eq(automations.owner, context.user.id))
      .orderBy(automations.name);
    const [sender] = await db
      .select({ name: chatSenders.name })
      .from(chatSenders)
      .where(eq(chatSenders.owner, context.user.id))
      .limit(1);
    return {
      channel: channel ?? null,
      items,
      sender: sender ?? null,
      pilot: process.env.KICK_PUBLIC !== "true",
    };
  }),
  startSender: authenticated.handler(async ({ context }) => {
    const url = await beginChatSender(context.user.id, context.sessionId);
    if (!url)
      throw new ORPCError("FORBIDDEN", { message: "Эхлээд өөрийн Kick сувгаа холбоно уу." });
    return { url };
  }),
  removeSender: authenticated.handler(async ({ context }) => {
    await db.batch([
      db.delete(chatSenderStates).where(eq(chatSenderStates.owner, context.user.id)),
      db.delete(chatSenders).where(eq(chatSenders.owner, context.user.id)),
    ]);
    return { ok: true };
  }),
  connect: authenticated.handler(async ({ context }) => {
    const owner = context.user.id;
    const [profile] = await db
      .select({ id: account.accountId })
      .from(account)
      .where(and(eq(account.userId, owner), eq(account.providerId, "kick")))
      .limit(1);
    const id = Number(profile?.id);
    if (!Number.isSafeInteger(id) || id < 1) throw new ORPCError("FORBIDDEN");
    let channel: Awaited<ReturnType<typeof discover>>, token: string;
    try {
      token = await access(owner);
      channel = await discover(token, id);
    } catch {
      throw notify();
    }
    if (!channel)
      throw new ORPCError("NOT_FOUND", {
        message: "Энэ Kick бүртгэлд стримерийн суваг олдсонгүй.",
      });
    if (!canActivate(channel.slug))
      throw new ORPCError("FORBIDDEN", {
        message: `@${channel.slug} суваг туршилтын жагсаалтад байхгүй байна.`,
      });
    let subscription: string;
    try {
      subscription = await subscribe(token, id);
    } catch {
      throw notify();
    }
    await db
      .insert(channels)
      .values({ owner, broadcaster: id, slug: channel.slug, subscription, active: true })
      .onConflictDoUpdate({
        target: channels.owner,
        set: { slug: channel.slug, subscription, active: true, lastError: null, errorAt: null },
      });
    return { slug: channel.slug };
  }),
  disconnect: authenticated.handler(async ({ context }) => {
    const owner = context.user.id;
    const [channel] = await db.select().from(channels).where(row(owner)).limit(1);
    if (!channel) return { subscriptionRemoved: true };
    await db.batch([
      db.update(channels).set({ active: false, lastError: null, errorAt: null }).where(row(owner)),
      db.delete(chatSenderStates).where(eq(chatSenderStates.owner, owner)),
    ]);
    if (!channel.subscription) return { subscriptionRemoved: true };
    try {
      await unsubscribe(await access(owner), channel.subscription);
    } catch {
      return { subscriptionRemoved: false };
    }
    await db
      .update(channels)
      .set({ subscription: null })
      .where(
        and(
          row(owner),
          eq(channels.active, false),
          eq(channels.subscription, channel.subscription),
        ),
      );
    return { subscriptionRemoved: true };
  }),
  save: authenticated
    .input(
      z.object({
        id: z.uuid().optional(),
        kind: z.enum(["command", "timer"]),
        name: z.string().trim().min(1).max(60),
        message: z.string().trim().min(1).max(400),
        seconds: z.number().int().min(60).max(3600),
        active: z.boolean(),
      }),
    )
    .handler(async ({ context, input }) => {
      const owner = context.user.id;
      const { kind, seconds, active, message } = input;
      const name =
        kind === "command" ? `!${input.name.replace(/^!+/, "").toLowerCase()}` : input.name;
      if (kind === "command" && !/^![\p{L}\p{N}_-]{1,32}$/u.test(name))
        throw new ORPCError("BAD_REQUEST", {
          message: "Командын нэрэнд 1–32 үсэг, тоо, _ эсвэл - ашиглана.",
        });
      if (message.startsWith("!") || message.startsWith("/"))
        throw new ORPCError("BAD_REQUEST", {
          message: "Давталтаас сэргийлж ботын хариу ! эсвэл / тэмдэгтээр эхэлж болохгүй.",
        });
      const due = kind === "timer" && active ? Date.now() + seconds * 1000 : null;
      try {
        if (input.id) {
          const result = await db
            .update(automations)
            .set({ name, message, active, seconds, due })
            .where(
              and(
                eq(automations.id, input.id),
                eq(automations.owner, owner),
                eq(automations.kind, kind),
              ),
            )
            .returning({ id: automations.id });
          if (!result.length) throw new ORPCError("NOT_FOUND");
          return result[0];
        }
        const [total] = await db
          .select({ n: count() })
          .from(automations)
          .where(eq(automations.owner, owner));
        if (total.n >= 100)
          throw new ORPCError("TOO_MANY_REQUESTS", {
            message: "Нэг сувагт нийт 100 тохиргоо хадгална.",
          });
        const [item] = await db
          .insert(automations)
          .values({ id: crypto.randomUUID(), owner, kind, name, message, active, seconds, due })
          .returning({ id: automations.id });
        return item;
      } catch (err) {
        if (String(err instanceof Error ? (err.cause ?? err) : err).match(/UNIQUE|constraint/i))
          throw new ORPCError("CONFLICT", { message: "Ийм нэртэй тохиргоо байна." });
        throw err;
      }
    }),
  remove: authenticated.input(z.object({ id: z.uuid() })).handler(async ({ context, input }) => {
    const deleted = await db
      .delete(automations)
      .where(and(eq(automations.id, input.id), eq(automations.owner, context.user.id)))
      .returning({ id: automations.id });
    if (!deleted.length) throw new ORPCError("NOT_FOUND");
    return { ok: true };
  }),
};
