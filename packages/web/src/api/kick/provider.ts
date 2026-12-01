import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { kickAuth } from "../auth";
import { db } from "../database";
import { channels } from "../database/schema";

const apiBase = "https://api.kick.com/public/v1";
const event = "chat.message.sent";
export class KickAPIError extends Error {
  constructor(public status: number) {
    super(`Kick API HTTP ${status}`);
  }
}
async function api(path: string, accessToken: string, init?: RequestInit) {
  const res = await fetch(`${apiBase}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
    },
    signal: AbortSignal.timeout(6500),
    redirect: "error",
  });
  if (!res.ok) throw new KickAPIError(res.status);
  return res.status === 204 ? null : await res.json();
}
const tokenRequests = new Map<string, Promise<string>>();
export function access(owner: string) {
  const pending = tokenRequests.get(owner);
  if (pending) return pending;
  const request = (async () => {
    const { accessToken } = await kickAuth().api.getAccessToken({
      body: { providerId: "kick", userId: owner },
    });
    if (!accessToken) throw new KickAPIError(401);
    return accessToken;
  })().finally(() => tokenRequests.delete(owner));
  tokenRequests.set(owner, request);
  return request;
}
const subscriptions = z.object({
  data: z
    .array(
      z.object({
        id: z.string(),
        event: z.string(),
        broadcaster_user_id: z.number(),
        version: z.number(),
      }),
    )
    .nullish(),
});
const subscriptionsPath = "/events/subscriptions";
export async function unsubscribe(token: string, id: string) {
  try {
    await api(`${subscriptionsPath}?id=${encodeURIComponent(id)}`, token, { method: "DELETE" });
  } catch (err) {
    if (!(err instanceof KickAPIError) || err.status !== 404) throw err;
  }
}
export async function subscribe(token: string, broadcaster: number) {
  const list = subscriptions.parse(
    await api(`${subscriptionsPath}?broadcaster_user_id=${broadcaster}`, token),
  );
  const exists = list.data?.find(
    (s) => s.event === event && s.version === 1 && s.broadcaster_user_id === broadcaster,
  );
  if (exists) return exists.id;
  const result = z
    .object({
      data: z.array(z.object({ name: z.string(), subscription_id: z.string().nullish() })),
    })
    .parse(
      await api(subscriptionsPath, token, {
        method: "POST",
        body: JSON.stringify({ method: "webhook", events: [{ name: event, version: 1 }] }),
      }),
    );
  const id = result.data.find((d) => d.name === event)?.subscription_id;
  if (!id) throw new KickAPIError(422);
  return id;
}
export async function discover(token: string, broadcaster: number) {
  const result = z
    .object({
      data: z
        .array(
          z.object({
            broadcaster_user_id: z.number(),
            slug: z.string().min(1),
            stream: z.object({ is_live: z.boolean() }).nullish(),
          }),
        )
        .nullish(),
    })
    .parse(await api(`/channels?broadcaster_user_id=${broadcaster}`, token));
  return result.data?.find((c) => c.broadcaster_user_id === broadcaster);
}
export async function isLive(token: string, broadcaster: number) {
  return (await discover(token, broadcaster))?.stream?.is_live === true;
}
export const canActivate = (slug: string) =>
  process.env.KICK_PUBLIC === "true" ||
  (process.env.KICK_PILOT_CHANNEL ?? "").trim().toLowerCase() === slug.toLowerCase();
export async function recordChannelError(owner: string, msg: string) {
  await db
    .update(channels)
    .set({ lastError: msg, errorAt: Date.now() })
    .where(and(eq(channels.owner, owner), eq(channels.active, true)));
}
export async function sendChat(token: string, message: string, broadcaster?: number) {
  const result = z.object({ data: z.object({ is_sent: z.boolean() }) }).parse(
    await api("/chat", token, {
      method: "POST",
      body: JSON.stringify(
        broadcaster === undefined
          ? { type: "bot", content: message }
          : { type: "user", broadcaster_user_id: broadcaster, content: message },
      ),
    }),
  );
  if (!result.data.is_sent) throw new KickAPIError(422);
}
export const kickEvent = event;
