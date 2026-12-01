// Local contract test: SQLite and mock Kick only; no real credentials or messages.
import { Database } from "bun:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generateKeyPairSync, randomBytes, sign } from "node:crypto";
import assert from "node:assert/strict";
const dir = mkdtempSync(join(tmpdir(), "kabbot-test-"));
const file = join(dir, "studio.db");
const store = new Database(file);
const origFetch = globalThis.fetch;
const site = "https://kabbot.example";
const proxy = "https://preview-proxy.example";
const rewritten = {
  origin: proxy,
  host: new URL(proxy).host,
  referer: `${site}/studio`,
  "sec-fetch-site": "same-origin",
};
Object.assign(process.env, {
  DATABASE_URL: `file:${file}`,
  DATABASE_AUTH_TOKEN: "",
  WEBSITE_URL: site,
  KICK_PREVIEW_PROXY_ORIGIN: proxy,
  KICK_CLIENT_ID: "fixture-app",
  KICK_CLIENT_SECRET: "fixture-secret",
  BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
  KICK_PILOT_CHANNEL: "pilot",
  KICK_PUBLIC: "false",
});
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const subscription = "01JGGM2C2C4DB9AQM1KWJ90PVE";
const sent: string[] = [];
const sentModes: string[] = [];
const mockJson = (data: unknown) => Response.json({ data });
globalThis.fetch = Object.assign(
  async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input.toString());
    const request = new Request(input, init);
    if (url.host === "id.kick.com" && url.pathname === "/oauth/token") {
      const form = new URLSearchParams(await request.text());
      const code = form.get("code");
      if (form.get("grant_type") === "refresh_token") {
        assert.equal(form.get("refresh_token"), "refresh-for-bot");
        return Response.json({
          access_token: "token-for-bot",
          refresh_token: "refresh-for-bot",
          expires_in: 3600,
        });
      }
      assert.ok(form.get("code_verifier"));
      return Response.json({
        access_token: `token-for-${code}`,
        refresh_token: `refresh-for-${code}`,
        expires_in: 3600,
        token_type: "Bearer",
      });
    }
    if (url.host !== "api.kick.com") throw new Error(`Unexpected mock request: ${url.host}`);
    const primary = request.headers.get("authorization") === "Bearer token-for-pilot";
    const bot = request.headers.get("authorization") === "Bearer token-for-bot";
    switch (url.pathname) {
      case "/public/v1/users":
        return mockJson([
          {
            user_id: primary ? 123 : bot ? 789 : 456,
            name: primary ? "Pilot" : bot ? "LinkedBot" : "Other",
            email: primary ? "pilot@example.com" : "other@example.com",
          },
        ]);
      case "/public/v1/channels":
        return mockJson([
          {
            broadcaster_user_id: primary ? 123 : 456,
            slug: primary ? "pilot" : "other",
            stream: { is_live: true },
          },
        ]);
      case "/public/v1/events/subscriptions": {
        if (request.method === "GET") return mockJson([]);
        if (request.method === "DELETE") return new Response(null, { status: 204 });
        assert.equal(primary, true);
        return mockJson([{ name: "chat.message.sent", subscription_id: subscription }]);
      }
      case "/public/v1/public-key":
        return mockJson({
          public_key: publicKey.export({ type: "spki", format: "pem" }).toString(),
        });
      case "/public/v1/chat": {
        assert.ok(primary || bot);
        const payload = await request.json();
        assert.equal(payload.type, bot ? "user" : "bot");
        if (bot) assert.equal(payload.broadcaster_user_id, 123);
        sent.push(payload.content);
        sentModes.push(payload.type);
        return mockJson({ is_sent: true });
      }
      default:
        throw new Error(`Unexpected mock request: ${url.pathname}`);
    }
  },
  { preconnect: origFetch.preconnect },
) as typeof fetch;

try {
  for (const file of [
    "0000_redundant_quentin_quire.sql",
    "0001_fresh_yellow_claw.sql",
    "0002_fuzzy_kabuki.sql",
  ]) {
    const migration = await Bun.file(new URL(`../drizzle/${file}`, import.meta.url)).text();
    store.exec(migration.replaceAll("--> statement-breakpoint", ""));
  }
  const { default: app } = await import("../src/api/index");
  const { runDue } = await import("../src/api/kick/runtime");
  async function login(code: string) {
    const res = await app.request(`${site}/api/auth/sign-in/social`, {
      method: "POST",
      headers: {
        ...(code === "pilot" ? rewritten : { origin: site }),
        "content-type": "application/json",
      },
      body: JSON.stringify({ provider: "kick", callbackURL: `${site}/studio` }),
    });
    assert.equal(res.status, 200);
    const { url } = await res.json();
    const state = new URL(url).searchParams.get("state");
    const cookies = res.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    const callback = await app.request(
      `${site}/api/auth/callback/kick?code=${code}&state=${state}`,
      { headers: { cookie: cookies } },
    );
    assert.equal(callback.headers.get("location"), `${site}/studio`);
    const cookie = callback.headers
      .getSetCookie()
      .find((c) => c.includes("session_token="))
      ?.split(";")[0];
    assert.ok(cookie);
    return cookie;
  }
  const pilot = await login("pilot");
  const other = await login("other");
  const rpc = (
    procedure: string,
    cookie: string,
    json?: unknown,
    originHeaders = { origin: site },
  ) =>
    app.request(`${site}/api/rpc/studio/${procedure}`, {
      method: "POST",
      headers: { cookie, ...originHeaders, "content-type": "application/json" },
      body: JSON.stringify(json === undefined ? {} : { json }),
    });
  assert.equal((await rpc("status", pilot, undefined, rewritten)).status, 200);
  assert.equal((await rpc("status", "", undefined, rewritten)).status, 401);
  for (const headers of [
    { ...rewritten, referer: "https://foreign.example/studio" },
    { ...rewritten, referer: "" },
    { ...rewritten, "sec-fetch-site": "cross-site" },
    { ...rewritten, host: "foreign.example" },
  ]) {
    assert.equal((await rpc("status", pilot, undefined, headers)).status, 403);
  }
  assert.equal((await rpc("connect", other)).status, 403);
  assert.equal((await rpc("connect", pilot)).status, 200);
  async function startSender() {
    const res = await rpc("startSender", pilot, undefined, rewritten);
    assert.equal(res.status, 200);
    const {
      json: { url },
    } = await res.json();
    const u = new URL(url);
    assert.equal(u.host, "id.kick.com");
    assert.equal(u.searchParams.get("redirect_uri"), `${site}/api/auth/callback/kick`);
    assert.equal(u.searchParams.get("code_challenge_method"), "S256");
    assert.deepEqual(u.searchParams.get("scope")?.split(" "), ["user:read", "chat:write"]);
    return u.searchParams.get("state");
  }
  const senderCallback = (code: string, state: string | null, cookie: string) =>
    app.request(`${site}/api/auth/callback/kick?code=${code}&state=${state}`, {
      headers: { cookie },
    });
  assert.equal((await rpc("startSender", "")).status, 401);
  assert.equal((await rpc("removeSender", "")).status, 401);
  assert.equal((await rpc("startSender", other)).status, 403);
  const sameAccount = await startSender();
  assert.match(
    (await senderCallback("pilot", sameAccount, pilot)).headers.get("location")!,
    /bot=same-account$/,
  );
  const state = await startSender();
  assert.match((await senderCallback("bot", state, other)).headers.get("location")!, /bot=failed$/);
  const result = await senderCallback("bot", state, pilot);
  assert.equal(result.status, 303);
  assert.match(result.headers.get("location")!, /bot=linked$/);
  assert.equal(result.headers.getSetCookie().length, 0);
  assert.match((await senderCallback("bot", state, pilot)).headers.get("location")!, /bot=failed$/);
  const senderStatus = await (await rpc("status", pilot)).json();
  assert.deepEqual(senderStatus.json.sender, { name: "LinkedBot" });
  assert.equal((await (await rpc("status", other)).json()).json.sender, null);
  const credentials = store.query("SELECT access,refresh FROM kick_chat_sender").get() as {
    access: string;
    refresh: string;
  };
  assert.ok(
    !credentials.access.includes("token-for-bot") &&
      !credentials.refresh.includes("refresh-for-bot"),
  );
  store.exec("UPDATE kick_chat_sender SET expires=0");
  const command = await rpc("save", pilot, {
    kind: "command",
    name: "!hello",
    message: "Pilot response",
    active: true,
    seconds: 60,
  });
  assert.equal(command.status, 200);
  const {
    json: { id: commandId },
  } = await command.json();
  assert.equal((await rpc("remove", other, { id: commandId })).status, 404);
  const timer = await rpc("save", pilot, {
    kind: "timer",
    name: "Timer",
    message: "Pilot timer",
    active: true,
    seconds: 60,
  });
  assert.equal(timer.status, 200);
  function webhook(content: string, id: string, good: boolean, extra = {}) {
    const body = JSON.stringify({ content, broadcaster: { user_id: 123 }, ...extra });
    const timestamp = new Date().toISOString();
    const signature = sign(
      "RSA-SHA256",
      Buffer.from(`${id}.${timestamp}.${body}`),
      privateKey,
    ).toString("base64");
    return app.request(`${site}/api/webhooks/kick`, {
      method: "POST",
      headers: {
        "Kick-Event-Message-Id": id,
        "Kick-Event-Message-Timestamp": timestamp,
        "Kick-Event-Signature": good ? signature : "YmFk",
        "Kick-Event-Subscription-Id": subscription,
        "Kick-Event-Type": "chat.message.sent",
        "Kick-Event-Version": "1",
      },
      body,
    });
  }
  const eid = "01JGGM2C2C4DB9AQM1KWJ90PVF";
  assert.equal((await webhook("!hello", eid, false)).status, 401);
  assert.equal((await webhook("!hello", eid, true)).status, 204);
  assert.deepEqual(sent, ["Pilot response"]);
  store.exec("UPDATE kick_channel SET last_sent=0");
  assert.equal((await webhook("!hello", eid, true)).status, 204);
  assert.deepEqual(sent, ["Pilot response"]);
  store.exec("UPDATE kick_automation SET due=1 WHERE kind='timer'");
  await runDue();
  assert.deepEqual(sent, ["Pilot response", "Pilot timer"]);
  assert.deepEqual(sentModes, ["user", "user"]);
  const communityRpc = (action: string, input?: unknown, cookie = "") =>
    app.request(`${site}/api/rpc/community/${action}`, {
      method: "POST",
      headers: { origin: site, cookie, "content-type": "application/json" },
      body: JSON.stringify(input === undefined ? {} : { json: input }),
    });
  for (const action of ["status", "visibility", "start", "close", "draw"])
    assert.equal((await communityRpc(action)).status, 401);
  const audience = async () =>
    (await (await communityRpc("viewer", { slug: "PILOT" })).json()).json;
  assert.equal(await audience(), null);
  assert.equal((await communityRpc("visibility", { enabled: true }, other)).status, 403);
  assert.equal((await communityRpc("start", { title: "Pilot raffle" }, pilot)).status, 403);
  assert.equal((await communityRpc("visibility", { enabled: true }, pilot)).status, 200);
  assert.equal((await audience()).leaderboard.length, 0);
  const raffle = await communityRpc("start", { title: "Pilot raffle" }, pilot);
  assert.equal(raffle.status, 200, await raffle.clone().text());
  const {
    json: { id: giveawayId },
  } = await raffle.json();
  assert.equal((await communityRpc("start", { title: "Duplicate" }, pilot)).status, 409);
  assert.equal((await communityRpc("close", { id: giveawayId }, other)).status, 404);
  assert.equal((await communityRpc("draw", { id: giveawayId }, pilot)).status, 409);
  const chat = (
    n: number,
    content: string,
    viewer: number,
    name: string,
    msg: string,
    good = true,
    extra = {},
  ) =>
    webhook(content, `01JGGM2C2C4DB9AQM1KWJ${String(n).padStart(5, "0")}`, good, {
      message_id: msg,
      sender: { user_id: viewer, username: name, ...extra },
    });
  assert.equal((await chat(1, " !JOIN ", 10, "Alice", "msg-a")).status, 204);
  assert.equal((await chat(2, "!join", 10, "Alice", "msg-b")).status, 204);
  assert.equal((await chat(3, "!join", 10, "Alice", "msg-a")).status, 204);
  assert.equal((await chat(4, "hey", 11, "Bert", "msg-c")).status, 204);
  assert.equal((await chat(5, "!join", 789, "LinkedBot", "msg-d")).status, 204);
  assert.equal((await chat(6, "!join", 123, "Pilot", "msg-e")).status, 204);
  assert.equal((await chat(7, "!join", 12, "Fake", "msg-f", false)).status, 401);
  assert.equal(
    (await chat(8, "!join", 13, "Anonymous", "msg-g", true, { is_anonymous: true })).status,
    204,
  );
  const liveCommunity = await audience();
  assert.deepEqual(liveCommunity.giveaway, {
    title: "Pilot raffle",
    entries: 1,
    closed: false,
    winner: null,
  });
  assert.deepEqual(liveCommunity.leaderboard, [
    { name: "Alice", messages: 2, points: 1 },
    { name: "Bert", messages: 1, points: 1 },
  ]);
  assert.equal((await communityRpc("close", { id: giveawayId }, pilot)).status, 200);
  assert.equal((await chat(9, "!join", 11, "Bert", "msg-h")).status, 204);
  assert.equal((await communityRpc("draw", { id: giveawayId }, other)).status, 404);
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.deepEqual((await (await communityRpc("draw", { id: giveawayId }, pilot)).json()).json, {
      winner: "Alice",
    });
  }
  assert.deepEqual((await audience()).giveaway, {
    title: "Pilot raffle",
    entries: 1,
    closed: true,
    winner: "Alice",
  });
  assert.equal((await communityRpc("start", { title: "Next round" }, pilot)).status, 200);
  assert.equal((await communityRpc("visibility", { enabled: false }, pilot)).status, 200);
  assert.equal(await audience(), null);
  assert.equal((await chat(10, "not recorded", 12, "Carla", "msg-i")).status, 204);
  assert.equal((await communityRpc("visibility", { enabled: true }, pilot)).status, 200);
  assert.equal((await audience()).giveaway.closed, true);
  assert.deepEqual((await audience()).leaderboard.map((v: { name: string }) => v.name).sort(), [
    "Alice",
    "Bert",
  ]);
  console.log(
    "PASS: signed community tracking, private-by-default public page, creator isolation, deduplicated ranking and entry, close, draw, and hide.",
  );
  const pendingUnlink = await startSender();
  assert.equal((await rpc("removeSender", pilot)).status, 200);
  assert.equal((await (await rpc("status", pilot)).json()).json.channel.active, true);
  assert.match(
    (await senderCallback("bot", pendingUnlink, pilot)).headers.get("location")!,
    /bot=failed$/,
  );
  assert.equal((await rpc("disconnect", pilot)).status, 200);
  store.exec("UPDATE kick_automation SET due=1 WHERE kind='timer'");
  await runDue();
  assert.deepEqual(sent, ["Pilot response", "Pilot timer"]);
  assert.equal(
    (
      await app.request(`${site}/api/auth/get-access-token`, {
        method: "POST",
        headers: { cookie: pilot },
      })
    ).status,
    404,
  );
  const signedOut = await app.request(`${site}/api/auth/sign-out`, {
    method: "POST",
    headers: { ...rewritten, cookie: pilot, "content-type": "application/json" },
    body: "{}",
  });
  assert.equal(signedOut.status, 200);
  assert.equal((await rpc("status", pilot, undefined, rewritten)).status, 401);
  const tokens = store.query("SELECT access_token FROM account").all() as {
    access_token: string;
  }[];
  assert.ok(tokens.every((row) => !row.access_token.includes("token-for-")));
  console.log(
    "PASS: separated OAuth sender, refresh, unlink, same-account/replay rejection, preview proxy origin, mock OAuth callback, encrypted tokens, pilot allowlist, cross-account isolation, signed webhook, duplicate events, timer, disconnect.",
  );
} finally {
  globalThis.fetch = origFetch;
  store.close();
  rmSync(dir, { recursive: true, force: true });
}
