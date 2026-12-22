/**
 * ownImageUrl — only pictures the site itself serves may be handed to the
 * AI service for retrieval: this project's storage and the site's own host.
 * Anything else (another site, an internal address) is refused, so an
 * admin session cannot be used to make the paid AI account fetch
 * addresses the owner did not choose.
 */
const hostOf = (value: string | undefined): string | null => {
  try { return value ? new URL(value).host.toLowerCase() : null; } catch { return null; }
};

const allowedHosts = (): Set<string> => {
  const hosts = new Set<string>();
  const storage = hostOf(Deno.env.get("SUPABASE_URL"));
  if (storage) hosts.add(storage);
  const site = (hostOf(Deno.env.get("SITE_URL") || "https://themagiccoffin.com") ?? "themagiccoffin.com").replace(/^www\./, "");
  hosts.add(site);
  hosts.add(`www.${site}`);
  return hosts;
};

/** The address when it is an https picture on the site's own hosts, else null. */
export function ownImageUrl(value: unknown): string | null {
  const raw = String(value ?? "").trim();
  if (!raw || raw.length > 2000) return null;
  let url: URL;
  try { url = new URL(raw); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  if (!allowedHosts().has(url.host.toLowerCase())) return null;
  return url.toString();
}
