export const MAX_LINKS = 5;
export const MAX_URL_LENGTH = 2000;

/**
 * Cleans up a pasted link. A link with no scheme ("amazon.co.za/x") gets https://.
 * A link with any scheme other than http or https (javascript:, data:, ftp:) is refused,
 * so it can never become a clickable script link. Returns null when it cannot be used.
 */
export function normalizeUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw || raw.length > MAX_URL_LENGTH) return null;

  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw);
  const candidate = hasScheme ? raw : `https://${raw}`;

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (!url.hostname.includes(".")) return null;
  const out = url.toString();
  return out.length > MAX_URL_LENGTH ? null : out;
}

/** "amazon.co.za" for showing next to a link. */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
