import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { kickAuth, studioConfigured, websiteOrigin } from "../auth";
import { studioBrowserHeaders } from "./browser-origin";

export const studioOwner = base.use(async ({ context, next }) => {
  if (!studioConfigured()) throw new ORPCError("UNAUTHORIZED");
  const headers = studioBrowserHeaders(context.headers);
  const origin = headers.get("origin");
  if (origin && origin !== websiteOrigin()) throw new ORPCError("FORBIDDEN");
  const session = await kickAuth().api.getSession({ headers });
  if (!session) throw new ORPCError("UNAUTHORIZED");
  return next({ context: { user: session.user, sessionId: session.session.id } });
});
