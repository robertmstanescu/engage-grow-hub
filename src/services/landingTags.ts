/**
 * The campaign labels on the link a visitor arrived with, read once when
 * the site loads (before any in-site navigation drops them) and held only
 * in memory. Click identifiers (gclid, fbclid) are not read.
 */
const CAMPAIGN_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

export const readCampaignTags = (search: string): Record<string, string> | null => {
  const params = new URLSearchParams(search);
  const out: Record<string, string> = {};
  for (const key of CAMPAIGN_KEYS) {
    const value = params.get(key)?.trim();
    if (value) out[key] = value.slice(0, 200);
  }
  return Object.keys(out).length ? out : null;
};

export const LANDING_TAGS = typeof window === "undefined" ? null : readCampaignTags(window.location.search);

let countryLookup: Promise<string | null> | undefined;
/** The country the hosting network sees; nothing is read from the device. */
export const networkCountry = (): Promise<string | null> =>
  (countryLookup ??= (async () => {
    try {
      const res = await fetch("/cdn-cgi/trace", { signal: AbortSignal.timeout(2000) });
      if (!res.ok) return null;
      return (await res.text()).match(/^loc=([A-Z]{2})$/m)?.[1] ?? null;
    } catch {
      return null;
    }
  })());
