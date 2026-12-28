/** The two small decisions behind a counted page view, kept apart from the request. */

/**
 * Labels our own links may carry in `?utm_source=`. A free text could hold
 * a personal code, so anything else is dropped. Keep in step with
 * `SOURCE_LABELS` in `src/services/pageCount.ts` (a test compares them).
 */
export const SOURCE_LABELS: readonly string[] = ["linkedin"];

export const sourceLabel = (value: unknown): string | null => {
  const label = typeof value === "string" ? value.trim().toLowerCase() : "";
  return SOURCE_LABELS.includes(label) ? label : null;
};

/**
 * Stand-in for an address, only for the daily flood limit. It is never
 * stored: the database mixes it with that day's random key first, so the
 * same address gives a different code tomorrow.
 */
export async function addressCode(address: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(`page-count:${address}`));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
