const validId = /^[A-Za-z0-9_-]{11}$/;
export const songQueueLimit = 50;
export const songCooldownMs = 60_000;
export const songHistoryMs = 30 * 24 * 60 * 60_000;

export function youtubeRequest(content: string) {
  const match = /^!sr\s+(https:\/\/[^\s]{1,500})$/i.exec(content.trim());
  if (!match) return null;
  try {
    const url = new URL(match[1]);
    if (url.username || url.password || url.port || url.protocol !== "https:") return null;
    let id: string | null = null;
    if (url.hostname === "youtu.be") {
      id = /^\/([A-Za-z0-9_-]+)\/?$/.exec(url.pathname)?.[1] ?? null;
    } else if (
      ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"].includes(
        url.hostname,
      )
    ) {
      if (url.pathname === "/watch" && url.searchParams.getAll("v").length === 1)
        id = url.searchParams.get("v");
      else id = /^\/(?:shorts|live)\/([A-Za-z0-9_-]+)\/?$/.exec(url.pathname)?.[1] ?? null;
    }
    return id && validId.test(id) ? id : null;
  } catch {
    return null;
  }
}
