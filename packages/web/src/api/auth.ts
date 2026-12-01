import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "./database";
import * as schema from "./database/auth-schema";

export const websiteOrigin = () => {
  const url = process.env.WEBSITE_URL;
  if (!url) throw new Error("WEBSITE_URL is not configured");
  const origin = new URL(url);
  if (origin.protocol !== "https:") throw new Error("Kick Studio requires an HTTPS WEBSITE_URL");
  return origin.origin;
};
export const studioConfigured = () =>
  Boolean(
    process.env.KICK_CLIENT_ID &&
    process.env.KICK_CLIENT_SECRET &&
    process.env.BETTER_AUTH_SECRET &&
    process.env.WEBSITE_URL,
  );
let instance: ReturnType<typeof createAuth> | undefined;
function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET,
    clientId = process.env.KICK_CLIENT_ID,
    clientSecret = process.env.KICK_CLIENT_SECRET;
  if (!secret || !clientId || !clientSecret)
    throw new Error("Kick authentication is not configured");
  return betterAuth({
    appName: "Kabbot",
    baseURL: websiteOrigin(),
    basePath: "/api/auth",
    secret,
    database: drizzleAdapter(db, { provider: "sqlite", schema }),
    socialProviders: {
      kick: { clientId, clientSecret, scope: ["channel:read", "chat:write", "events:subscribe"] },
    },
    account: { encryptOAuthTokens: true, accountLinking: { enabled: false } },
    advanced: { useSecureCookies: true, cookiePrefix: "kabbot" },
    session: { expiresIn: 60 * 60 * 24 * 7 },
  });
}
export const kickAuth = () => (instance ??= createAuth());
