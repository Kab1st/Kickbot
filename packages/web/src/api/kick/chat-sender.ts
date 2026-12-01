import { createHash, randomBytes } from "node:crypto";
import { symmetricDecrypt, symmetricEncrypt } from "better-auth/crypto";
import { kick } from "better-auth/social-providers";
import { and, eq, gt } from "drizzle-orm";
import { kickAuth, websiteOrigin } from "../auth";
import { db } from "../database";
import { channels, chatSenders, chatSenderStates } from "../database/schema";
import { canActivate, sendChat } from "./provider";

export const isChatSenderState = (value: string | null) =>
  value?.startsWith("kabbot-sender-") ?? false;
const digest = (value: string) => createHash("sha256").update(value).digest("base64url");
const redirectURI = () => `${websiteOrigin()}/api/auth/callback/kick`;
const secret = () => `${process.env.BETTER_AUTH_SECRET!}:kabbot-chat-sender-v1`;
const encrypt = (data: string) => symmetricEncrypt({ key: secret(), data });
const decrypt = (data: string) => symmetricDecrypt({ key: secret(), data });
const provider = () =>
  kick({
    clientId: process.env.KICK_CLIENT_ID!,
    clientSecret: process.env.KICK_CLIENT_SECRET!,
    scope: ["chat:write"],
  });
const expiry = (token: { accessTokenExpiresAt?: Date }) =>
  token.accessTokenExpiresAt?.getTime() ?? Date.now();

async function activeChannel(owner: string) {
  const [channel] = await db
    .select({ slug: channels.slug, broadcaster: channels.broadcaster })
    .from(channels)
    .where(and(eq(channels.owner, owner), eq(channels.active, true)))
    .limit(1);
  return channel && canActivate(channel.slug) ? channel : undefined;
}
export async function beginChatSender(owner: string, sessionId: string) {
  if (!(await activeChannel(owner))) return null;
  const state = `kabbot-sender-${randomBytes(32).toString("base64url")}`;
  const codeVerifier = randomBytes(48).toString("base64url");
  const pending = {
    digest: digest(state),
    sessionId,
    verifier: await encrypt(codeVerifier),
    expires: Date.now() + 10 * 60_000,
  };
  await db
    .insert(chatSenderStates)
    .values({ owner, ...pending })
    .onConflictDoUpdate({ target: chatSenderStates.owner, set: pending });
  const url = await provider().createAuthorizationURL({
    state,
    codeVerifier,
    redirectURI: redirectURI(),
  });
  return url.toString();
}
export async function finishChatSender(request: Request) {
  const finish = (result: string) =>
    new Response(null, {
      status: 303,
      headers: {
        location: `${websiteOrigin()}/studio?bot=${result}`,
        "cache-control": "no-store",
        "referrer-policy": "no-referrer",
      },
    });
  try {
    const params = new URL(request.url).searchParams;
    const state = params.get("state") ?? "";
    if (!/^kabbot-sender-[A-Za-z0-9_-]{43}$/.test(state)) return finish("failed");
    const session = await kickAuth().api.getSession({ headers: request.headers });
    if (!session) return finish("failed");
    const owner = session.user.id;
    const pendingRequest = () =>
      and(
        eq(chatSenderStates.owner, owner),
        eq(chatSenderStates.digest, digest(state)),
        eq(chatSenderStates.sessionId, session.session.id),
        gt(chatSenderStates.expires, Date.now()),
      );
    const [pending] = await db.select().from(chatSenderStates).where(pendingRequest()).limit(1);
    if (!pending) return finish("failed");
    const code = params.get("code");
    if (params.has("error")) {
      await db.delete(chatSenderStates).where(pendingRequest());
      return finish("cancelled");
    }
    if (!code || code.length > 2048 || !(await activeChannel(owner))) return finish("failed");
    const sdk = provider();
    const token = await sdk.validateAuthorizationCode({
      code,
      redirectURI: redirectURI(),
      codeVerifier: await decrypt(pending.verifier),
    });
    if (
      !token.accessToken ||
      !token.refreshToken ||
      (token.scopes?.length && !token.scopes.includes("chat:write"))
    )
      return finish("failed");
    const info = await sdk.getUserInfo(token);
    const kickId = Number(info?.user.id);
    const name = info?.user.name;
    const channel = await activeChannel(owner);
    if (
      !channel ||
      !Number.isSafeInteger(kickId) ||
      kickId <= 0 ||
      typeof name !== "string" ||
      !name.trim()
    )
      return finish("failed");
    if (kickId === channel.broadcaster) return finish("same-account");
    const values = {
      kickId,
      name: name.slice(0, 100),
      access: await encrypt(token.accessToken),
      refresh: await encrypt(token.refreshToken),
      expires: expiry(token),
      generation: randomBytes(18).toString("hex"),
    };
    const linked = await db.transaction(async (tx) => {
      const [claimed] = await tx
        .delete(chatSenderStates)
        .where(pendingRequest())
        .returning({ owner: chatSenderStates.owner });
      if (!claimed) return false;
      const [active] = await tx
        .select({ slug: channels.slug })
        .from(channels)
        .where(and(eq(channels.owner, owner), eq(channels.active, true)))
        .limit(1);
      if (!active || !canActivate(active.slug)) return false;
      await tx
        .insert(chatSenders)
        .values({ owner, ...values })
        .onConflictDoUpdate({ target: chatSenders.owner, set: values });
      await tx
        .update(channels)
        .set({ lastError: null, errorAt: null })
        .where(eq(channels.owner, owner));
      return true;
    });
    return finish(linked ? "linked" : "failed");
  } catch {
    return finish("failed");
  }
}
const refreshes = new Map<string, Promise<string>>();
async function senderToken(link: typeof chatSenders.$inferSelect) {
  if (link.expires > Date.now() + 45_000) return decrypt(link.access);
  const underway = refreshes.get(link.generation);
  if (underway) return underway;
  const next = (async () => {
    const refresh = await decrypt(link.refresh);
    const token = await provider().refreshAccessToken!(refresh);
    if (!token.accessToken) throw new Error("Kick sender refresh failed");
    const saved = await db
      .update(chatSenders)
      .set({
        access: await encrypt(token.accessToken),
        refresh: await encrypt(token.refreshToken ?? refresh),
        expires: expiry(token),
      })
      .where(and(eq(chatSenders.owner, link.owner), eq(chatSenders.generation, link.generation)))
      .returning({ owner: chatSenders.owner });
    if (!saved.length) throw new Error("Kick sender replaced");
    return token.accessToken;
  })().finally(() => refreshes.delete(link.generation));
  refreshes.set(link.generation, next);
  return next;
}
export async function sendAsLinkedAccount(owner: string, broadcaster: number, message: string) {
  const [link] = await db.select().from(chatSenders).where(eq(chatSenders.owner, owner)).limit(1);
  if (!link) return false;
  const token = await senderToken(link);
  const [current] = await db
    .select({ owner: chatSenders.owner })
    .from(chatSenders)
    .innerJoin(channels, eq(chatSenders.owner, channels.owner))
    .where(
      and(
        eq(chatSenders.owner, owner),
        eq(chatSenders.generation, link.generation),
        eq(channels.active, true),
        eq(channels.broadcaster, broadcaster),
      ),
    )
    .limit(1);
  if (!current) throw new Error("Kick sender no longer active");
  await sendChat(token, message, broadcaster);
  return true;
}
