import { ORPCError } from "@orpc/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { base } from "../__core/app";
import { db } from "../database";
import { siteContent, user } from "../database/schema";
import { studioOwner } from "../kick/studio-owner";
import { kickAuth, studioConfigured } from "../auth";
import { contentLimits, defaultContent, mergeContent, type SiteContent } from "../content-schema";

const KEY = "site";
const field = (max: number) => z.string().trim().min(1).max(max);
const contentInput = z.object({
  landing: z.object({
    eyebrow: field(contentLimits.eyebrow),
    title: field(contentLimits.title),
    subtitle: field(contentLimits.subtitle),
  }),
  dashboard: z.object({
    eyebrow: field(contentLimits.eyebrow),
    title: field(contentLimits.title),
    description: field(contentLimits.description),
  }),
});

const admin = studioOwner.use(async ({ context, next }) => {
  const [row] = await db
    .select({ role: user.role })
    .from(user)
    .where(eq(user.id, context.user.id))
    .limit(1);
  if (row?.role !== "admin") throw new ORPCError("FORBIDDEN");
  return next();
});

async function load(): Promise<{ draft: SiteContent; published: SiteContent; hasPublished: boolean }> {
  const [row] = await db.select().from(siteContent).where(eq(siteContent.key, KEY)).limit(1);
  if (!row) return { draft: defaultContent, published: defaultContent, hasPublished: false };
  return {
    draft: mergeContent(JSON.parse(row.draft)),
    published: mergeContent(row.published ? JSON.parse(row.published) : null),
    hasPublished: row.published !== null,
  };
}

async function write(fields: { draft?: string; published?: string }, by: string) {
  const now = new Date();
  await db
    .insert(siteContent)
    .values({ key: KEY, draft: fields.draft ?? "{}", published: fields.published ?? null, updatedAt: now, updatedBy: by })
    .onConflictDoUpdate({ target: siteContent.key, set: { ...fields, updatedAt: now, updatedBy: by } });
}

export const content = {
  /** Live copy for every visitor. */
  published: base.handler(async () => (await load()).published),
  /** Whether the signed-in user may edit copy. */
  me: base.handler(async ({ context }) => {
    // Visitors (and any misconfigured auth) are simply not admins; never a 500 here.
    try {
      if (!studioConfigured()) return { isAdmin: false };
      const session = await kickAuth().api.getSession({ headers: context.headers });
      if (!session) return { isAdmin: false };
      const [row] = await db
        .select({ role: user.role })
        .from(user)
        .where(eq(user.id, session.user.id))
        .limit(1);
      return { isAdmin: row?.role === "admin" };
    } catch {
      return { isAdmin: false };
    }
  }),
  /** Unpublished draft, for admin preview. */
  draft: admin.handler(async () => (await load()).draft),
  saveDraft: admin.input(contentInput).handler(async ({ input, context }) => {
    await write({ draft: JSON.stringify(input) }, context.user.id);
    return input;
  }),
  /** Copies the draft to the live copy. */
  publish: admin.handler(async ({ context }) => {
    const { draft } = await load();
    await write({ draft: JSON.stringify(draft), published: JSON.stringify(draft) }, context.user.id);
    return draft;
  }),
};
