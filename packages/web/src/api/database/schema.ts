import { sql } from "drizzle-orm";
import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { user } from "./auth-schema";
export * from "./auth-schema";
export const channels = sqliteTable("kick_channel", {
  owner: text("owner")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  broadcaster: integer("broadcaster").notNull().unique(),
  slug: text("slug").notNull(),
  subscription: text("subscription").unique(),
  active: integer("active", { mode: "boolean" }).notNull().default(false),
  lastSent: integer("last_sent").notNull().default(0),
  lastError: text("last_error"),
  errorAt: integer("error_at"),
});
export const automations = sqliteTable(
  "kick_automation",
  {
    id: text("id").primaryKey(),
    owner: text("owner")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["command", "timer"] }).notNull(),
    name: text("name").notNull(),
    message: text("message").notNull(),
    active: integer("active", { mode: "boolean" }).notNull(),
    seconds: integer("seconds").notNull(),
    due: integer("due"),
  },
  (t) => [
    uniqueIndex("automation_owner_kind_name").on(t.owner, t.kind, t.name),
    index("automation_due").on(t.kind, t.active, t.due),
  ],
);
export const webhookReceipts = sqliteTable(
  "kick_webhook_receipt",
  { id: text("id").primaryKey(), received: integer("received").notNull() },
  (t) => [index("receipt_time").on(t.received)],
);
export const chatSenders = sqliteTable("kick_chat_sender", {
  owner: text("owner")
    .primaryKey()
    .references(() => channels.owner, { onDelete: "cascade" }),
  kickId: integer("kick_id").notNull(),
  name: text("name").notNull(),
  access: text("access").notNull(),
  refresh: text("refresh").notNull(),
  expires: integer("expires").notNull(),
  generation: text("generation").notNull(),
});
export const chatSenderStates = sqliteTable("kick_chat_sender_state", {
  owner: text("owner")
    .primaryKey()
    .references(() => channels.owner, { onDelete: "cascade" }),
  digest: text("digest").notNull(),
  sessionId: text("session_id").notNull(),
  verifier: text("verifier").notNull(),
  expires: integer("expires").notNull(),
});

export const communities = sqliteTable("kick_community", {
  owner: text("owner")
    .primaryKey()
    .references(() => channels.owner, { onDelete: "cascade" }),
  enabledAt: integer("enabled_at"),
});
export const giveaways = sqliteTable(
  "kick_giveaway",
  {
    id: text("id").primaryKey(),
    owner: text("owner")
      .notNull()
      .references(() => communities.owner, { onDelete: "cascade" }),
    title: text("title").notNull(),
    startedAt: integer("started_at").notNull(),
    closedAt: integer("closed_at"),
    winner: text("winner"),
  },
  (t) => [
    index("giveaway_owner_recent").on(t.owner, t.startedAt),
    uniqueIndex("one_open_giveaway")
      .on(t.owner)
      .where(sql`${t.closedAt} is null`),
  ],
);
export const giveawayEntries = sqliteTable(
  "kick_giveaway_entry",
  {
    giveaway: text("giveaway")
      .notNull()
      .references(() => giveaways.id, { onDelete: "cascade" }),
    viewer: integer("viewer").notNull(),
    name: text("name").notNull(),
  },
  (t) => [primaryKey({ columns: [t.giveaway, t.viewer] })],
);
export const communityScores = sqliteTable(
  "kick_community_score",
  {
    owner: text("owner")
      .notNull()
      .references(() => communities.owner, { onDelete: "cascade" }),
    viewer: integer("viewer").notNull(),
    name: text("name").notNull(),
    messages: integer("messages").notNull(),
    points: integer("points").notNull(),
    lastPoint: integer("last_point").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.owner, t.viewer] }),
    index("community_scores_order").on(t.owner, t.points, t.messages, t.viewer),
  ],
);

export const songSettings = sqliteTable("kick_song_settings", {
  owner: text("owner")
    .primaryKey()
    .references(() => channels.owner, { onDelete: "cascade" }),
  enabled: integer("enabled", { mode: "boolean" }).notNull(),
  enabledAt: integer("enabled_at").notNull(),
});
export const songQueue = sqliteTable(
  "kick_song_request",
  {
    id: text("id").primaryKey(),
    owner: text("owner")
      .notNull()
      .references(() => channels.owner, { onDelete: "cascade" }),
    messageId: text("message_id").notNull(),
    video: text("video").notNull(),
    viewer: integer("viewer").notNull(),
    name: text("name").notNull(),
    created: integer("created").notNull(),
    updated: integer("updated").notNull(),
    status: text("status", {
      enum: ["pending", "queued", "rejected", "played", "removed"],
    }).notNull(),
    position: integer("position"),
  },
  (t) => [
    uniqueIndex("song_message").on(t.owner, t.messageId),
    uniqueIndex("song_active_video")
      .on(t.owner, t.video)
      .where(sql`${t.status} in ('pending', 'queued')`),
    index("song_owner_lane").on(t.owner, t.status, t.position, t.created),
    index("song_viewer_recent").on(t.owner, t.viewer, t.created),
    index("song_expiry").on(t.updated),
  ],
);

// Editable site copy. `draft` is what admins preview; `published` is what visitors see.
export const siteContent = sqliteTable("site_content", {
  key: text("key").primaryKey(),
  draft: text("draft").notNull(),
  published: text("published"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  updatedBy: text("updated_by"),
});
