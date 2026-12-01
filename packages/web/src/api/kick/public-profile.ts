import { ORPCError } from "@orpc/server";
import { z } from "zod";

const tokenSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
});
const channelSchema = z.object({
  data: z
    .array(
      z.object({
        broadcaster_user_id: z.number().int(),
        slug: z.string(),
        banner_picture: z.string().nullish(),
        channel_description: z.string().nullish(),
        stream_title: z.string().nullish(),
        category: z
          .object({ name: z.string().nullish(), thumbnail: z.string().nullish() })
          .nullish(),
        stream: z
          .object({
            is_live: z.boolean().nullish(),
            viewer_count: z.number().int().nonnegative().nullish(),
          })
          .nullish(),
      }),
    )
    .nullish(),
});
const userSchema = z.object({
  data: z
    .array(
      z.object({
        user_id: z.number().int(),
        name: z.string().nullish(),
        profile_picture: z.string().nullish(),
      }),
    )
    .nullish(),
});
let appToken: { token: string; until: number } | undefined;
let tokenRequest: Promise<string> | undefined;
function getToken() {
  if (appToken && appToken.until > Date.now()) return Promise.resolve(appToken.token);
  return (tokenRequest ??= (async () => {
    const { KICK_CLIENT_ID: id, KICK_CLIENT_SECRET: secret } = process.env;
    if (!id || !secret) throw new Error("Kick app not configured");
    const res = await fetch("https://id.kick.com/oauth/token", {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: id,
        client_secret: secret,
      }),
      signal: AbortSignal.timeout(5000),
      redirect: "error",
    });
    if (!res.ok) throw new Error(`Kick token ${res.status}`);
    const result = tokenSchema.parse(await res.json());
    appToken = {
      token: result.access_token,
      until: Date.now() + Math.max(0, result.expires_in - 60) * 1000,
    };
    return appToken.token;
  })().finally(() => {
    tokenRequest = undefined;
  }));
}
async function kickGet(path: string) {
  const token = await getToken();
  const response = await fetch(`https://api.kick.com/public/v1${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(5000),
    redirect: "error",
  });
  if (response.status === 401 && appToken?.token === token) appToken = undefined;
  return response;
}
function image(value?: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}
async function fetchProfile(slug: string) {
  const res = await kickGet(`/channels?slug=${encodeURIComponent(slug)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Kick channels ${res.status}`);
  const channel = channelSchema
    .parse(await res.json())
    .data?.find((item) => item.slug.toLowerCase() === slug);
  if (!channel) return null;
  const user = await kickGet(`/users?id=${channel.broadcaster_user_id}`)
    .then(async (res) =>
      res.ok
        ? userSchema
            .parse(await res.json())
            .data?.find((item) => item.user_id === channel.broadcaster_user_id)
        : undefined,
    )
    .catch(() => undefined);
  return {
    slug: channel.slug,
    name: user?.name?.trim() || channel.slug,
    avatar: image(user?.profile_picture),
    banner: image(channel.banner_picture),
    description: channel.channel_description?.trim() || null,
    title: channel.stream_title?.trim() || null,
    category: channel.category?.name?.trim() || null,
    categoryImage: image(channel.category?.thumbnail),
    live: channel.stream?.is_live ?? null,
    viewers: channel.stream?.is_live ? (channel.stream.viewer_count ?? null) : null,
  };
}
type Profile = Awaited<ReturnType<typeof fetchProfile>>;
const cache = new Map<string, { until: number; profile: Profile }>();
const inflight = new Map<string, Promise<Profile>>();
let windowStart = 0;
let lookups = 0;
export async function lookupProfile(slug: string) {
  const now = Date.now();
  const hit = cache.get(slug);
  if (hit && hit.until > now) return hit.profile;
  const pending = inflight.get(slug);
  if (pending) return pending;
  if (now - windowStart >= 60_000) {
    windowStart = now;
    lookups = 0;
  }
  if (lookups >= 60 || inflight.size >= 8)
    throw new ORPCError("TOO_MANY_REQUESTS", { message: "Түр хүлээгээд дахин хайна уу." });
  lookups += 1;
  const request = fetchProfile(slug)
    .then((profile) => {
      cache.delete(slug);
      if (cache.size >= 360) cache.delete(cache.keys().next().value!);
      cache.set(slug, { profile, until: Date.now() + (profile ? 45_000 : 75_000) });
      return profile;
    })
    .catch(() => {
      throw new ORPCError("SERVICE_UNAVAILABLE", {
        message: "Kick-ээс сувгийн мэдээлэл авч чадсангүй.",
      });
    })
    .finally(() => inflight.delete(slug));
  inflight.set(slug, request);
  return request;
}
