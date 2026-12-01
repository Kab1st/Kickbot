import { websiteOrigin } from "../auth";

// Runable's preview proxy rewrites same-origin POSTs to the internal E2B origin.
// Treat that rewrite as same-origin only when browser metadata still proves
// the request came from the canonical public site. Never trust the proxy origin alone.
export function studioBrowserHeaders(headers: Headers) {
  const proxy = process.env.KICK_PREVIEW_PROXY_ORIGIN;
  if (
    !proxy ||
    headers.get("origin") !== proxy ||
    headers.get("sec-fetch-site") !== "same-origin"
  ) {
    return headers;
  }
  const site = websiteOrigin();
  try {
    const host = new URL(proxy).host;
    const referer = headers.get("referer");
    if (headers.get("host") !== host || !referer || new URL(referer).origin !== site)
      return headers;
  } catch {
    return headers;
  }
  const normalized = new Headers(headers);
  normalized.set("origin", site);
  return normalized;
}
