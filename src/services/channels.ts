/**
 * channels — where visits came from, in words a person uses.
 *
 * Raw referrers arrive as hosts (www.linkedin.com, l.instagram.com,
 * android-app://com.linkedin.android) and campaign links carry labels
 * (utm_source, utm_medium). Here they become a channel (Search, Social,
 * Referral, Direct) and a named source, counted in visits.
 */

export type Channel = "Search" | "Social" | "Referral" | "Direct";

const SOURCES: Array<{ test: RegExp; label: string; channel: Channel }> = [
  { test: /(^|\.)google\.[a-z.]+$|^com\.google\.android/i, label: "Google", channel: "Search" },
  { test: /(^|\.)bing\.com$/i, label: "Bing", channel: "Search" },
  { test: /(^|\.)duckduckgo\.com$/i, label: "DuckDuckGo", channel: "Search" },
  { test: /(^|\.)yahoo\.[a-z.]+$/i, label: "Yahoo", channel: "Search" },
  { test: /(^|\.)ecosia\.org$/i, label: "Ecosia", channel: "Search" },
  { test: /(^|\.)linkedin\.com$|^lnkd\.in$|^com\.linkedin\.android/i, label: "LinkedIn", channel: "Social" },
  { test: /(^|\.)facebook\.com$|^fb\.me$|^com\.facebook\.katana/i, label: "Facebook", channel: "Social" },
  { test: /(^|\.)instagram\.com$|^com\.instagram\.android/i, label: "Instagram", channel: "Social" },
  { test: /(^|\.)twitter\.com$|^t\.co$|(^|\.)x\.com$/i, label: "X", channel: "Social" },
  { test: /(^|\.)youtube\.com$|^youtu\.be$/i, label: "YouTube", channel: "Social" },
  { test: /(^|\.)reddit\.com$/i, label: "Reddit", channel: "Social" },
  { test: /(^|\.)threads\.net$/i, label: "Threads", channel: "Social" },
  { test: /(^|\.)whatsapp\.com$|^com\.whatsapp$/i, label: "WhatsApp", channel: "Social" },
  { test: /(^|\.)t\.me$|(^|\.)telegram\.org$/i, label: "Telegram", channel: "Social" },
];

/** Our own pages are not a source. */
const OWN_SITE = /^(www\.)?themagiccoffin\.com$/i;

/** Host of a referrer, incl. `android-app://com.linkedin.android` → `com.linkedin.android`. */
export const referrerHost = (referrer: string | null | undefined): string => {
  if (!referrer) return "";
  const m = referrer.match(/^android-app:\/\/([^/]+)/i);
  if (m) return m[1].toLowerCase();
  try { return new URL(referrer).host.toLowerCase(); } catch { return referrer.replace(/^https?:\/\//, "").split("/")[0].toLowerCase(); }
};

export type Tags = Record<string, string> | null | undefined;

export const classifyReferrer = (referrer: string | null | undefined, searchEngine?: string | null, tags?: Tags): { channel: Channel; label: string } => {
  // A campaign label on the link is what the owner chose to call it.
  const tagged = tags?.utm_source?.trim();
  if (tagged) {
    const known = SOURCES.find((s) => s.label.toLowerCase() === tagged.toLowerCase());
    if (known) return { channel: known.channel, label: known.label };
    return { channel: /social/i.test(tags?.utm_medium ?? "") ? "Social" : "Referral", label: tagged };
  }
  const host = referrerHost(referrer);
  if (!host || OWN_SITE.test(host)) return { channel: "Direct", label: "Direct or typed" };
  for (const s of SOURCES) if (s.test.test(host)) return { channel: s.channel, label: s.label };
  if (searchEngine) return { channel: "Search", label: searchEngine };
  return { channel: "Referral", label: host.replace(/^www\./, "") };
};

export interface SourceCount { label: string; visits: number; reads: number }
export interface ChannelCount { channel: Channel; visits: number; reads: number; sources: SourceCount[] }

export interface VisitSource { referrer: string | null; search_engine: string | null; attribution?: Tags; reads: number }

/** Visits (and the pages read in them) per channel and per named source. */
export const summariseSources = (visits: VisitSource[]): ChannelCount[] => {
  const byChannel = new Map<Channel, { visits: number; reads: number; sources: Map<string, { visits: number; reads: number }> }>();
  for (const v of visits) {
    const { channel, label } = classifyReferrer(v.referrer, v.search_engine, v.attribution);
    const c = byChannel.get(channel) ?? { visits: 0, reads: 0, sources: new Map() };
    c.visits += 1; c.reads += v.reads;
    const s = c.sources.get(label) ?? { visits: 0, reads: 0 };
    s.visits += 1; s.reads += v.reads;
    c.sources.set(label, s); byChannel.set(channel, c);
  }
  const order: Channel[] = ["Search", "Social", "Referral", "Direct"];
  return Array.from(byChannel, ([channel, c]) => ({
    channel,
    visits: c.visits,
    reads: c.reads,
    sources: Array.from(c.sources, ([label, s]) => ({ label, ...s })).sort((a, b) => b.visits - a.visits || b.reads - a.reads),
  })).sort((a, b) => b.visits - a.visits || order.indexOf(a.channel) - order.indexOf(b.channel));
};
