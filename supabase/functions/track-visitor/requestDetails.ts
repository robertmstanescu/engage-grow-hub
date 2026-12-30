/**
 * What a visit needs to know, read from what the browser sends with every
 * request anyway (user agent, language header) or from the hosting
 * network's country, so nothing extra is read from the visitor's device.
 */

/** Coarse browser name from the User-Agent header. Order matters. */
export const browserOf = (userAgent: string): string => {
  if (/Edg\//i.test(userAgent)) return "Edge";
  if (/OPR\/|Opera/i.test(userAgent)) return "Opera";
  if (/Firefox|FxiOS/i.test(userAgent)) return "Firefox";
  if (/Chrome|CriOS/i.test(userAgent)) return "Chrome";
  if (/Safari/i.test(userAgent)) return "Safari";
  return "Other";
};

export const deviceOf = (userAgent: string): string => {
  if (/iPad|Tablet/i.test(userAgent)) return "Tablet";
  if (/Mobi|Android|iPhone|iPod/i.test(userAgent)) return "Mobile";
  return "Desktop";
};

/** First language the browser asks for, as a base code ("sv-SE,en" → "sv"). */
export const languageOf = (acceptLanguage: string | null): string | null => {
  const code = (acceptLanguage ?? "").split(",")[0].split(";")[0].trim().split("-")[0].toLowerCase();
  return /^[a-z]{2,3}$/.test(code) ? code : null;
};

const countryCode = (value: unknown): string | null =>
  typeof value === "string" && /^[A-Z]{2}$/.test(value) && value !== "XX" ? value : null;

/** A header from the edge wins; otherwise the hosting network's answer the page passes on. */
export const countryOf = (header: string | null, fromPage: unknown): { country: string | null; source: string | null } => {
  const fromHeader = countryCode(header);
  if (fromHeader) return { country: fromHeader, source: "header" };
  const network = countryCode(fromPage);
  return network ? { country: network, source: "network" } : { country: null, source: null };
};

/** Our own site as "where they came from" is not a source. */
export const isOwnSite = (url: string): boolean => {
  try { return /^(www\.)?themagiccoffin\.com$/i.test(new URL(url).host); } catch { return false; }
};

const CAMPAIGN_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];

/** Campaign labels from the link, and nothing else (no click identifiers). */
export const campaignTags = (raw: unknown): Record<string, string> | null => {
  if (!raw || typeof raw !== "object") return null;
  const out: Record<string, string> = {};
  for (const key of CAMPAIGN_KEYS) {
    const value = (raw as Record<string, unknown>)[key];
    if (typeof value === "string" && value.trim()) out[key] = value.trim().slice(0, 200);
  }
  return Object.keys(out).length ? out : null;
};
