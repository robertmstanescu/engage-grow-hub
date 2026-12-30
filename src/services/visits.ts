/**
 * visits — the Insights numbers, counted the owner's way (30 Dec 2026):
 * one visit per person per 24 hours, each page read once per visit, and
 * returning people known only among those who accepted cookies. The server
 * gives every page read its visit; older records fall back to the visitor
 * id until they are cleaned up.
 */
import { supabase } from "@/integrations/supabase/client";
import { summariseSources, type ChannelCount, type Tags } from "./channels";
import { summarise, summariseByPage, type EngagementSummary, type PageEngagement } from "./engagementStats";
import type { AnalyticsRangeFilter } from "./unifiedAnalytics";

export interface ReadRow {
  id: string;
  visit_id: string | null;
  visitor_id: string | null;
  ip_hash: string | null;
  path: string;
  referrer: string | null;
  search_engine: string | null;
  attribution: unknown;
  country: string | null;
  device: string | null;
  browser: string | null;
  language: string | null;
  consent: string | null;
  is_returning: boolean | null;
  duration_seconds: number | null;
  scroll_depth: number | null;
  engaged: boolean;
}

export interface Count { name: string; count: number }
export interface CampaignCount { source: string; medium: string; campaign: string; visits: number; reads: number; returning: number }

export interface VisitSummary {
  visits: number;
  pageReads: number;
  /** Accepted visitors: the only people known across days. */
  recognisedPeople: number;
  returningPeople: number;
  channels: ChannelCount[];
  campaigns: CampaignCount[];
  countries: Count[];
  devices: Count[];
  browsers: Count[];
  languages: Count[];
  cookieAnswers: Count[];
  engagement: EngagementSummary;
  pageEngagement: PageEngagement[];
}

export const NOT_RECORDED = "Not recorded";

const visitKey = (r: ReadRow) => r.visit_id ?? r.visitor_id ?? r.ip_hash ?? r.id;

const tally = (values: Array<string | null>): Count[] => {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  return Array.from(counts, ([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
};

/** `rows` are human page reads, oldest first. */
export const summariseVisits = (rows: ReadRow[]): VisitSummary => {
  const visits = new Map<string, ReadRow[]>();
  for (const r of rows) visits.set(visitKey(r), [...(visits.get(visitKey(r)) ?? []), r]);
  const list = Array.from(visits.values());
  const first = <T,>(reads: ReadRow[], pick: (r: ReadRow) => T | null | undefined): T | null => {
    for (const r of reads) { const v = pick(r); if (v) return v; }
    return null;
  };

  const recognised = new Set(rows.filter((r) => r.consent === "accepted" && r.visitor_id).map((r) => r.visitor_id));
  const returning = new Set(rows.filter((r) => r.is_returning && r.visitor_id).map((r) => r.visitor_id));

  const campaigns = new Map<string, CampaignCount & { people: Set<string> }>();
  for (const reads of list) {
    const tags = first(reads, (r) => r.attribution as Tags);
    if (!tags?.utm_source && !tags?.utm_campaign) continue;
    const source = tags.utm_source || NOT_RECORDED;
    const medium = tags.utm_medium || "—";
    const campaign = tags.utm_campaign || "—";
    const key = JSON.stringify([source, medium, campaign]);
    const c = campaigns.get(key) ?? { source, medium, campaign, visits: 0, reads: 0, returning: 0, people: new Set<string>() };
    c.visits += 1;
    c.reads += reads.length;
    for (const r of reads) if (r.is_returning && r.visitor_id) c.people.add(r.visitor_id);
    c.returning = c.people.size;
    campaigns.set(key, c);
  }

  const answers: Record<string, string> = { accepted: "Accepted all", necessary: "Only necessary", none: "No answer" };

  return {
    visits: list.length,
    pageReads: rows.length,
    recognisedPeople: new Set([...recognised, ...returning]).size,
    returningPeople: returning.size,
    channels: summariseSources(list.map((reads) => ({
      referrer: first(reads, (r) => r.referrer),
      search_engine: first(reads, (r) => r.search_engine),
      attribution: first(reads, (r) => r.attribution as Tags),
      reads: reads.length,
    }))),
    campaigns: Array.from(campaigns.values(), ({ people: _people, ...c }) => c).sort((a, b) => b.visits - a.visits),
    countries: tally(list.map((reads) => first(reads, (r) => r.country))),
    devices: tally(list.map((reads) => first(reads, (r) => r.device) ?? "Unknown")),
    browsers: tally(list.map((reads) => first(reads, (r) => r.browser) ?? "Unknown")),
    languages: tally(list.map((reads) => first(reads, (r) => r.language) ?? NOT_RECORDED)),
    cookieAnswers: tally(list.map((reads) => {
      const consent = first(reads, (r) => r.consent);
      return consent ? answers[consent] ?? consent : null;
    })),
    engagement: summarise(rows),
    pageEngagement: summariseByPage(rows),
  };
};

/** The API returns at most 1,000 rows a request, so read in pages. */
const PAGE = 1000;
const ROW_CAP = 20_000;

export const fetchVisitSummary = async (filters: AnalyticsRangeFilter) => {
  const rows: ReadRow[] = [];
  let error: unknown = null;
  while (rows.length < ROW_CAP) {
    let q = supabase
      .from("unified_analytics_logs")
      .select("id, visit_id, visitor_id, ip_hash, path, referrer, search_engine, attribution, country, device, browser, language, consent, is_returning, duration_seconds, scroll_depth, engaged")
      .eq("is_bot", false)
      .gte("created_at", filters.since)
      .lte("created_at", filters.until);
    if (filters.category) q = q.eq("category", filters.category);
    if (filters.country) q = q.eq("country", filters.country);
    const res = await q.order("created_at").order("id").range(rows.length, rows.length + PAGE - 1);
    if (res.error) { error = res.error; break; }
    const page = (res.data ?? []) as ReadRow[];
    rows.push(...page);
    if (page.length === 0) break;
  }
  return { summary: summariseVisits(rows), error, truncated: rows.length >= ROW_CAP };
};

/** "Swedish" for "sv"; the code itself when the browser cannot name it. */
export const languageName = (code: string): string => {
  if (!/^[a-z]{2,3}$/.test(code)) return code;
  try { return new Intl.DisplayNames(["en"], { type: "language" }).of(code) || code; } catch { return code; }
};
