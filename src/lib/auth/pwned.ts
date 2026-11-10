/** Uppercase hex SHA-1, as used by the Have I Been Pwned range API. */
export async function sha1Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-1",
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

/** Finds our hash suffix in a range response ("SUFFIX:COUNT" lines). Padding rows have count 0. */
export function countInRange(body: string, suffix: string): number {
  for (const line of body.split(/\r?\n/)) {
    const [s, c] = line.split(":");
    if (s?.trim() === suffix) return Number(c) || 0;
  }
  return 0;
}

/**
 * k-anonymity check: only the first 5 characters of the SHA-1 leave the server.
 * If the service is unreachable we allow the password rather than block sign-up.
 */
export async function isPasswordPwned(
  password: string,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const hash = await sha1Hex(password);
    const res = await fetchImpl(
      `https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`,
      { headers: { "Add-Padding": "true" }, signal: AbortSignal.timeout(3000) },
    );
    if (!res.ok) return false;
    return countInRange(await res.text(), hash.slice(5)) > 0;
  } catch {
    return false;
  }
}
