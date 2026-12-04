import type { RouterClient } from "@orpc/server";
import { createApp } from "./__core/app";
import { ping } from "./routes/ping";
import { kickAuth, studioConfigured } from "./auth";
import { community } from "./routes/community";
import { creators } from "./routes/creators";
import { songRequests } from "./routes/song-requests";
import { content } from "./routes/content";
import { studio } from "./routes/studio";
import { finishChatSender, isChatSenderState } from "./kick/chat-sender";
import { studioBrowserHeaders } from "./kick/browser-origin";
import { handleWebhook, startWorker } from "./kick/runtime";
import { bodyLimit } from "hono/body-limit";

// API features are oRPC procedures, one file per feature in ./routes/,
// composed into this router — typed end-to-end via the clients
// (web: src/web/lib/api.ts, mobile: lib/api.ts).
// Keep each routes/ file under 500 lines (`bun run lint` enforces this);
// split into more feature files as they grow.
// Patterns and examples: skills/app/references/api.md
export const router = {
  ping,
  studio,
  community,
  songRequests,
  creators,
  content,
};

export type AppRouter = typeof router;
/** Typed client for the router — used by the web and mobile api clients. */
export type AppRouterClient = RouterClient<AppRouter>;

const app = createApp(router);
// Rare plain-HTTP endpoints (webhooks, streaming, the Better Auth handler)
// register here with full paths, e.g. app.post("/api/webhooks/example", ...)

const authPaths = new Set([
  "POST /api/auth/sign-in/social",
  "POST /api/auth/sign-out",
  "GET /api/auth/get-session",
  "GET /api/auth/error",
  "GET /api/auth/callback/kick",
]);
app.on(["POST", "GET"], "/api/auth/*", (c) => {
  if (!authPaths.has(`${c.req.method} ${c.req.path}`)) return c.json({ error: "Not found" }, 404);
  if (!studioConfigured()) return c.json({ error: "Kick is not configured" }, 503);
  const request = c.req.raw;
  if (c.req.path === "/api/auth/callback/kick" && isChatSenderState(c.req.query("state") ?? null))
    return finishChatSender(request);
  const headers = studioBrowserHeaders(request.headers);
  return kickAuth().handler(
    headers === request.headers ? request : new Request(request, { headers }),
  );
});
app.post(
  "/api/webhooks/kick",
  bodyLimit({ maxSize: 65_536, onError: (c) => c.body(null, 413) }),
  async (c) => {
    const status = await handleWebhook(c.req.raw, Buffer.from(await c.req.arrayBuffer()));
    return c.body(null, status);
  },
);
startWorker();
export default app;
