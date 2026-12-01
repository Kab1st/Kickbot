import { createPublicKey, verify, type KeyObject } from "node:crypto";
import { clearInterval, setInterval } from "node:timers";
import { and, asc, eq, gt, lt, lte } from "drizzle-orm";
import { z } from "zod";
import { studioConfigured } from "../auth";
import { db } from "../database";
import { automations, channels, chatSenderStates, webhookReceipts } from "../database/schema";
import { access, canActivate, isLive, kickEvent, recordChannelError, sendChat } from "./provider";

import { ingestSongRequest, pruneSongHistory } from "./song-requests";
import { recordCommunityChat } from "./community";
import { sendAsLinkedAccount } from "./chat-sender";

let key: { value: KeyObject; until: number } | undefined;
let pendingKey: Promise<KeyObject> | undefined;
async function publicKey(force = false) {
  if (key && !force && key.until > Date.now()) return key.value;
  if (pendingKey) return pendingKey;
  pendingKey = (async () => {
    const res = await fetch("https://api.kick.com/public/v1/public-key", {
      signal: AbortSignal.timeout(3500),
      redirect: "error",
    });
    if (!res.ok) throw new Error("Kick public key unavailable");
    const { data } = z
      .object({ data: z.object({ public_key: z.string().min(1) }) })
      .parse(await res.json());
    const value = createPublicKey(data.public_key);
    key = { value, until: Date.now() + 60 * 60 * 1000 };
    return value;
  })().finally(() => {
    pendingKey = undefined;
  });
  return pendingKey;
}
let lastKeyRefresh = 0;
const chatPayload = z.object({
  content: z.string().max(4000),
  broadcaster: z.object({ user_id: z.number().int().positive() }),
});
const communityPayload = z.object({
  message_id: z.string().min(1).max(120),
  created_at: z.string().optional(),
  sender: z.object({
    user_id: z.number().int().positive(),
    username: z.string().trim().min(1).max(80),
    is_anonymous: z.boolean().optional(),
  }),
});
const sendGap = 8000;
async function reserve(owner: string, subscription: string) {
  const now = Date.now();
  const reserved = await db
    .update(channels)
    .set({ lastSent: now })
    .where(
      and(
        eq(channels.owner, owner),
        eq(channels.active, true),
        eq(channels.subscription, subscription),
        lt(channels.lastSent, now - sendGap),
      ),
    )
    .returning({ owner: channels.owner });
  return reserved.length > 0;
}
// Record routing milestones only; never log chat content, headers or tokens.
function pilotWebhook<T extends number>(stage: string, status: T) {
  if (process.env.KICK_PILOT_CHANNEL && process.env.KICK_PUBLIC !== "true") {
    console.info(`[Kabbot] Kick webhook: ${stage} (${status})`);
  }
  return status;
}
export async function handleWebhook(request: Request, body: Buffer) {
  const id = request.headers.get("Kick-Event-Message-Id");
  const timestamp = request.headers.get("Kick-Event-Message-Timestamp");
  const signature = request.headers.get("Kick-Event-Signature");
  if (
    !id ||
    !/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(id) ||
    !timestamp ||
    !signature ||
    signature.length > 1024 ||
    !Number.isFinite(Date.parse(timestamp)) ||
    Math.abs(Date.now() - Date.parse(timestamp)) > 10 * 60_000
  )
    return pilotWebhook(signature ? "invalid-envelope" : "unsigned", 401);
  const payload = Buffer.concat([Buffer.from(`${id}.${timestamp}.`), body]);
  const signed = Buffer.from(signature, "base64");
  let verified = false;
  try {
    verified = verify("RSA-SHA256", payload, await publicKey(), signed);
    if (!verified && Date.now() - lastKeyRefresh > 60_000) {
      lastKeyRefresh = Date.now();
      verified = verify("RSA-SHA256", payload, await publicKey(true), signed);
    }
  } catch {
    return pilotWebhook("key-unavailable", 503);
  }
  if (!verified) return pilotWebhook("signature-rejected", 401);
  const subscription = request.headers.get("Kick-Event-Subscription-Id");
  if (
    !subscription ||
    request.headers.get("Kick-Event-Type") !== kickEvent ||
    request.headers.get("Kick-Event-Version") !== "1"
  )
    return pilotWebhook("event-ignored", 204);
  let raw: unknown;
  try {
    raw = JSON.parse(body.toString("utf8"));
  } catch {
    return pilotWebhook("invalid-json", 400);
  }
  const parsed = chatPayload.safeParse(raw);
  if (!parsed.success) return pilotWebhook("invalid-payload", 400);
  const command = parsed.data.content.trim().toLowerCase().split(/\s+/, 1)[0];
  let communityFailed = false;
  const community = communityPayload.safeParse(raw);
  if (community.success && !community.data.sender.is_anonymous) {
    const chat = community.data;
    const created = Date.parse(chat.created_at ?? timestamp);
    try {
      await recordCommunityChat({
        broadcaster: parsed.data.broadcaster.user_id,
        subscription,
        messageId: chat.message_id,
        at: Number.isFinite(created)
          ? Math.min(created, Date.now())
          : Math.min(Date.parse(timestamp), Date.now()),
        viewer: chat.sender.user_id,
        name: chat.sender.username,
        joins: parsed.data.content.trim().toLowerCase() === "!join",
      });
    } catch {
      communityFailed = true;
    }
  }
  const ack = (stage: string) =>
    communityFailed ? pilotWebhook("community-unavailable", 503) : pilotWebhook(stage, 204);
  if (command === "!sr") {
    const at = Date.parse(timestamp);
    const sender =
      community.success && !community.data.sender.is_anonymous
        ? {
            messageId: community.data.message_id,
            viewer: community.data.sender.user_id,
            name: community.data.sender.username,
          }
        : undefined;
    try {
      if (
        await ingestSongRequest({
          broadcaster: parsed.data.broadcaster.user_id,
          subscription,
          content: parsed.data.content,
          at,
          sender,
        })
      )
        return ack("song-request");
    } catch {
      return pilotWebhook("song-requests-unavailable", 503);
    }
  }
  if (!/^![\p{L}\p{N}_-]{1,32}$/u.test(command)) return ack("not-a-command");
  const [entry] = await db
    .select({ owner: channels.owner, slug: channels.slug, message: automations.message })
    .from(channels)
    .innerJoin(automations, eq(automations.owner, channels.owner))
    .where(
      and(
        eq(channels.broadcaster, parsed.data.broadcaster.user_id),
        eq(channels.subscription, subscription),
        eq(channels.active, true),
        eq(automations.kind, "command"),
        eq(automations.name, command),
        eq(automations.active, true),
      ),
    )
    .limit(1);
  if (!entry || !canActivate(entry.slug)) return ack("no-active-match");
  const recorded = await db
    .insert(webhookReceipts)
    .values({ id, received: Date.now() })
    .onConflictDoNothing()
    .returning({ id: webhookReceipts.id });
  if (!recorded.length || !(await reserve(entry.owner, subscription)))
    return ack("duplicate-or-throttled");
  try {
    if (!(await sendAsLinkedAccount(entry.owner, parsed.data.broadcaster.user_id, entry.message)))
      await sendChat(await access(entry.owner), entry.message);
    return ack("reply-sent");
  } catch {
    await recordChannelError(
      entry.owner,
      "Командын хариу илгээгдсэнгүй. Kick-ийн холболтоо шалгана уу.",
    );
  }
  return ack("reply-failed");
}
const liveCache = new Map<number, { live: boolean; until: number }>();
async function live(token: string, broadcaster: number) {
  const saved = liveCache.get(broadcaster);
  if (saved && saved.until > Date.now()) return saved.live;
  const live = await isLive(token, broadcaster);
  liveCache.set(broadcaster, { live, until: Date.now() + 45_000 });
  return live;
}
let lastCleanup = 0;
let busy = false;
export async function runDue() {
  if (
    busy ||
    !studioConfigured() ||
    (!process.env.KICK_PILOT_CHANNEL?.trim() && process.env.KICK_PUBLIC !== "true")
  )
    return;
  busy = true;
  try {
    const now = Date.now();
    if (now - lastCleanup > 60 * 60_000) {
      await db.delete(webhookReceipts).where(lt(webhookReceipts.received, now - 24 * 60 * 60_000));
      await db.delete(chatSenderStates).where(lt(chatSenderStates.expires, now));
      await pruneSongHistory(now).catch(() =>
        console.error("[Kabbot] Song history cleanup failed"),
      );
      lastCleanup = now;
      for (const [key, entry] of liveCache) if (entry.until < now) liveCache.delete(key);
    }
    const due = await db
      .select({
        id: automations.id,
        due: automations.due,
        seconds: automations.seconds,
        message: automations.message,
        owner: channels.owner,
        slug: channels.slug,
        broadcaster: channels.broadcaster,
        subscription: channels.subscription,
      })
      .from(automations)
      .innerJoin(channels, eq(automations.owner, channels.owner))
      .where(
        and(
          eq(channels.active, true),
          eq(automations.kind, "timer"),
          eq(automations.active, true),
          lte(automations.due, now),
          gt(automations.seconds, 0),
        ),
      )
      .orderBy(asc(automations.due))
      .limit(16);
    await Promise.allSettled(
      due.map(async (item) => {
        if (!item.due || !item.subscription) return;
        const claimed = await db
          .update(automations)
          .set({ due: now + item.seconds * 1000 })
          .where(
            and(
              eq(automations.id, item.id),
              eq(automations.active, true),
              eq(automations.due, item.due),
            ),
          )
          .returning({ id: automations.id });
        if (!claimed.length || !canActivate(item.slug)) return;
        try {
          const token = await access(item.owner);
          if (!(await live(token, item.broadcaster))) return;
          if (!(await reserve(item.owner, item.subscription))) {
            await db
              .update(automations)
              .set({ due: Date.now() + sendGap + 1000 })
              .where(
                and(
                  eq(automations.id, item.id),
                  eq(automations.active, true),
                  eq(automations.due, now + item.seconds * 1000),
                ),
              );
            return;
          }
          if (!(await sendAsLinkedAccount(item.owner, item.broadcaster, item.message)))
            await sendChat(token, item.message);
        } catch {
          await recordChannelError(
            item.owner,
            "Таймерын мессеж илгээгдсэнгүй. Kick-ийн холболтоо шалгана уу.",
          );
        }
      }),
    );
  } finally {
    busy = false;
  }
}
const worker = globalThis as typeof globalThis & { kabbotTimer?: ReturnType<typeof setInterval> };
export function startWorker() {
  if (worker.kabbotTimer) clearInterval(worker.kabbotTimer);
  worker.kabbotTimer = setInterval(() => {
    void runDue().catch((error: unknown) => {
      const cause = error instanceof Error ? (error.cause ?? error) : error;
      const code = cause && typeof cause === "object" && "code" in cause ? cause.code : null;
      const safeCode =
        typeof code === "string" && /^[A-Z][A-Z0-9_]{1,40}$/.test(code) ? code : "UNKNOWN";
      console.error(`[Kabbot] Timer processing failed (${safeCode})`);
    });
  }, 5000);
  worker.kabbotTimer.unref?.();
}
