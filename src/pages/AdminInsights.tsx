/**
 * AdminInsights — "/admin/insights"
 * ──────────────────────────────────────────────────────────────────────────
 * Unified Human + AI analytics command center. Replaces the old AI-only
 * dashboard. The route `/admin/ai-insights` still maps here so any
 * existing bookmarks keep working.
 *
 * Sections:
 *   A. Hero metrics  — Visits, Returning people, Page reads, Time, AI
 *   B. Human report  — Countries, devices, languages, sources, campaigns,
 *                      new vs returning, cookie answers, journeys
 *                      (counting rules: services/visits.ts)
 *   C. AI report     — Bot leaderboard + content audit + llms.txt link
 *
 * Filters (top bar): date range, traffic type, category, country.
 * All panels read from the same filter state so the numbers always agree.
 *
 * ──────────────────────────────────────────────────────────────────────────
 *  DEPRECATION NOTICE — please read before re-adding anything!
 * ──────────────────────────────────────────────────────────────────────────
 * The old "Live Feed" panel was intentionally REMOVED. It listed the most
 * recent 25 raw analytics rows on every dashboard render, which:
 *   • added visual clutter that distracted from the actual KPIs above,
 *   • required a `select *` against `unified_analytics_logs` on every
 *     refresh, which got expensive as the table grew.
 *
 * Do NOT re-introduce a Live Feed without a strong product reason. If you
 * need to inspect raw rows, use the Supabase SQL editor directly. The
 * helper that powered it (`fetchRecentAnalyticsRows`) was deleted from
 * `src/services/unifiedAnalytics.ts` for the same reason.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { isDeviceExcluded, setDeviceExcluded } from "@/services/analyticsGuards";
import { countryName, formatSeconds } from "@/services/engagementStats";
import { fetchVisitSummary, languageName, NOT_RECORDED, summariseVisits, type VisitSummary } from "@/services/visits";
import {
  ArrowLeft, Activity, Bot, RefreshCw, ExternalLink, Users,
  Smartphone, Monitor, Tablet, Globe, ChevronRight, Repeat, BookOpen,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllBlogPosts } from "@/services/blogPosts";
import { fetchAllCmsPages } from "@/services/cmsPages";
import { fetchAllPages } from "@/services/pagination";
import {
  countAnalyticsRows,
  fetchBotLeaderboard,
  fetchConvertedJourneys,
  fetchPageStats,
  fetchVisitorDepth,
  fetchPageTransitions,
  fetchPageBreakdown,
  fetchPageTrend,
  type AnalyticsRangeFilter,
  type TrafficTypeFilter,
  type JourneyRecord,
  type PageStatRow,
  type VisitorDepthRow,
  type TransitionRow,
  type LabelCountRow,
  type PageTrendRow,
} from "@/services/unifiedAnalytics";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import useNoIndex from "@/hooks/useNoIndex";

type DateRangeKey = "today" | "7d" | "30d" | "90d";

const DATE_RANGE_OPTIONS: { key: DateRangeKey; label: string; hours: number }[] = [
  { key: "today", label: "Today", hours: 24 },
  { key: "7d",    label: "7d",    hours: 24 * 7 },
  { key: "30d",   label: "30d",   hours: 24 * 30 },
  { key: "90d",   label: "90d",   hours: 24 * 90 },
];

interface AuditRow {
  id: string;
  title: string;
  slug: string;
  kind: "blog" | "page";
  status: string;
  ai_summary: string | null;
  optimized: boolean;
}

/** Heuristic for "good enough" AI summary: 60–320 chars (snippet sweet spot). */
function isAiSummaryOptimized(summary: string | null | undefined): boolean {
  if (!summary) return false;
  const trimmed = summary.trim();
  return trimmed.length >= 60 && trimmed.length <= 320;
}

const AdminInsights = ({ embedded = false }: { embedded?: boolean } = {}) => {
  useNoIndex();
  const navigate = useNavigate();
  const [authChecked, setAuthChecked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Filter state
  const [dateRangeKey, setDateRangeKey] = useState<DateRangeKey>("7d");
  const [trafficType, setTrafficType] = useState<TrafficTypeFilter>("all");
  const [excluded, setExcluded] = useState<boolean>(() => isDeviceExcluded());
  const [summary, setSummary] = useState<VisitSummary>(() => summariseVisits([]));
  const [openChannel, setOpenChannel] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<"all" | "blog" | "page">("all");
  const [countryFilter, setCountryFilter] = useState<string>("all");

  // Data state
  const [loading, setLoading] = useState(true);
  // True when any panel's client-side aggregation hit its row cap (see
  // unifiedAnalytics.ts's ROW_CAP note) — the numbers below are computed
  // over a truncated sample of the selected window, not the full thing.
  const [resultsTruncated, setResultsTruncated] = useState(false);
  const [aiMindshare, setAiMindshare] = useState(0);
  const [botLeaderboard, setBotLeaderboard] = useState<Array<{ entity_name: string; count: number }>>([]);
  const [auditRows, setAuditRows] = useState<AuditRow[]>([]);
  const [journeys, setJourneys] = useState<JourneyRecord[]>([]);
  // Server-side aggregated panels (exact, no ROW_CAP sampling).
  const [pageStats, setPageStats] = useState<PageStatRow[]>([]);
  const [visitorDepth, setVisitorDepth] = useState<VisitorDepthRow>({
    total_visitors: 0, multi_page_visitors: 0, avg_pages_per_visitor: 0,
  });
  const [transitions, setTransitions] = useState<TransitionRow[]>([]);
  // Single-page drill-down
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailReferrers, setDetailReferrers] = useState<LabelCountRow[]>([]);
  const [detailDevices, setDetailDevices] = useState<LabelCountRow[]>([]);
  const [detailCountries, setDetailCountries] = useState<LabelCountRow[]>([]);
  const [detailTrend, setDetailTrend] = useState<PageTrendRow[]>([]);
  // NOTE: `recentRows` (the Live Feed data) was removed — see file header
  // for why. Don't add it back without product approval.

  // Compute the active filter window
  const filters: AnalyticsRangeFilter = useMemo(() => {
    const opt = DATE_RANGE_OPTIONS.find((o) => o.key === dateRangeKey)!;
    const until = new Date().toISOString();
    const since = new Date(Date.now() - opt.hours * 60 * 60 * 1000).toISOString();
    return {
      since,
      until,
      trafficType,
      category: categoryFilter === "all" ? undefined : categoryFilter,
      country: countryFilter === "all" ? undefined : countryFilter,
    };
  }, [dateRangeKey, trafficType, categoryFilter, countryFilter]);

  // ── Auth gate (this is a standalone route) ───────────────────────────
  useEffect(() => {
    const check = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate("/admin"); return; }
      const { data } = await supabase.from("admin_users").select("id").eq("user_id", session.user.id).maybeSingle();
      setIsAdmin(!!data);
      setAuthChecked(true);
    };
    check();
  }, [navigate]);

  /**
   * Pull every panel's data in parallel, scoped to the active filter set.
   * Wrapped in try/catch so a single panel's failure doesn't blank the
   * whole dashboard.
   */
  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      const [
        visitResult, botCountResult, leaderboardResult,
        journeysResult, blogResult, pageResult,
        pageStatsResult, depthResult, transitionsResult,
      ] = await Promise.all([
        fetchVisitSummary(filters),
        countAnalyticsRows({ ...filters, trafficType: "bot" }),
        fetchBotLeaderboard(filters),
        fetchConvertedJourneys(filters, 15),
        // `fetchRecentAnalyticsRows` intentionally NOT called — Live Feed
        // panel was deprecated to reduce DB reads. See file header.
        // The content audit below needs every row, so page through each
        // table's `.range()`-based fetcher instead of one unbounded query.
        fetchAllPages(fetchAllBlogPosts),
        fetchAllPages(fetchAllCmsPages),
        fetchPageStats(filters),
        fetchVisitorDepth(filters),
        fetchPageTransitions(filters, 10),
      ]);
      setSummary(visitResult.summary);
      setPageStats(pageStatsResult.data);
      setVisitorDepth(depthResult.data);
      setTransitions(transitionsResult.data);
      setAiMindshare(botCountResult.count ?? 0);
      setBotLeaderboard(leaderboardResult.data || []);
      setJourneys(journeysResult.data || []);
      setResultsTruncated(!!(visitResult.truncated || leaderboardResult.truncated || journeysResult.truncated));

      const blogRows: AuditRow[] = ((blogResult.data as Array<Record<string, unknown>>) || []).map((post) => ({
        id: post.id as string,
        title: post.title as string,
        slug: post.slug as string,
        kind: "blog",
        status: post.status as string,
        ai_summary: (post.ai_summary as string) ?? null,
        optimized: isAiSummaryOptimized(post.ai_summary as string),
      }));
      const pageRows: AuditRow[] = ((pageResult.data as Array<Record<string, unknown>>) || []).map((page) => ({
        id: page.id as string,
        title: page.title as string,
        slug: page.slug as string,
        kind: "page",
        status: page.status as string,
        ai_summary: (page.ai_summary as string) ?? null,
        optimized: isAiSummaryOptimized(page.ai_summary as string),
      }));
      setAuditRows([...pageRows, ...blogRows]);
    } catch (err) {
      console.error("Insights refresh failed:", err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { if (isAdmin) refreshAll(); }, [isAdmin, refreshAll]);

  /**
   * Drill-down loader — runs whenever an admin clicks a row in the
   * "Pages" table (or changes the global filters while one is open).
   */
  useEffect(() => {
    if (!isAdmin || !selectedPath) return;
    let cancelled = false;
    const load = async () => {
      setDetailLoading(true);
      const [ref, dev, ctry, trend] = await Promise.all([
        fetchPageBreakdown(selectedPath, filters, "referrer"),
        fetchPageBreakdown(selectedPath, filters, "device"),
        fetchPageBreakdown(selectedPath, filters, "country"),
        fetchPageTrend(selectedPath, filters),
      ]);
      if (cancelled) return;
      setDetailReferrers(ref.data);
      setDetailDevices(dev.data);
      setDetailCountries(ctry.data);
      setDetailTrend(trend.data);
      setDetailLoading(false);
    };
    load();
    return () => { cancelled = true; };
  }, [isAdmin, selectedPath, filters]);

  if (!authChecked) {
    return (
      <div className="admin-light min-h-screen flex items-center justify-center" style={{ backgroundColor: "hsl(var(--background))" }}>
        <p className="font-body text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>Loading…</p>
      </div>
    );
  }
  if (!isAdmin) {
    return (
      <div className="admin-light min-h-screen flex items-center justify-center" style={{ backgroundColor: "hsl(var(--background))" }}>
        <p className="font-body text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>Access denied.</p>
      </div>
    );
  }

  // Derived
  const totalAudit = auditRows.length;
  const optimizedCount = auditRows.filter((r) => r.optimized).length;
  const visibilityScore = totalAudit > 0 ? Math.round((optimizedCount / totalAudit) * 100) : 0;
  const { engagement, pageEngagement, channels } = summary;
  const topCountries = summary.countries.slice(0, 5).map((c) => ({ country: c.name, count: c.count }));
  const { devices, browsers } = summary;
  const share = (count: number) => (summary.visits ? Math.round((count / summary.visits) * 100) : 0);
  const totalDeviceCount = devices.reduce((s, d) => s + d.count, 0) || 1;
  const totalBrowserCount = browsers.reduce((s, b) => s + b.count, 0) || 1;
  const allCountries = Array.from(new Set([...topCountries.map((c) => c.country), countryFilter !== "all" ? countryFilter : ""].filter(Boolean)));

  const deviceIcon = (name: string) => {
    if (name === "Mobile") return <Smartphone size={13} />;
    if (name === "Tablet") return <Tablet size={13} />;
    if (name === "Desktop") return <Monitor size={13} />;
    return <Globe size={13} />;
  };

  return (
    <div className={embedded ? "" : "admin-light min-h-screen"} style={embedded ? undefined : { backgroundColor: "hsl(var(--background))" }}>
      <div className={embedded ? "space-y-6" : "max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6"}>
        {/* Header */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          {embedded ? <span /> : (
            <Link to="/admin" className="flex items-center gap-1.5 font-body text-xs text-foreground uppercase tracking-wider">
              <ArrowLeft size={14} /> Back to Admin
            </Link>
          )}
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 font-body text-xs cursor-pointer" style={{ color: "hsl(var(--muted-foreground))" }} title="Your own visits from this browser are not counted. Logged-in admins are never counted anyway; this covers the same browser when logged out.">
              <input type="checkbox" checked={excluded} onChange={(e) => { setDeviceExcluded(e.target.checked); setExcluded(e.target.checked); }} />
              Exclude this device
            </label>
            <button onClick={refreshAll} disabled={loading} className="admin-btn">
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
          </div>
        </div>

        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: "hsl(var(--foreground))" }}>
            Insights
          </h1>
          <p className="font-body text-sm mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
            People first: who stayed, where they came from, what they read. Machines last.
          </p>
        </div>

        {/* ── Filter bar ── */}
        <div className="rounded-md border bg-card p-3 flex flex-wrap items-center gap-2" style={{ borderColor: "hsl(var(--border))" }}>
          {/* Date range */}
          <div className="flex items-center gap-1" role="group" aria-label="Date range">
            {DATE_RANGE_OPTIONS.map((opt) => (
              <button key={opt.key} onClick={() => setDateRangeKey(opt.key)} aria-pressed={dateRangeKey === opt.key}
                className={`admin-btn ${dateRangeKey === opt.key ? "" : "ghost"}`}
                style={dateRangeKey === opt.key ? { borderColor: "hsl(var(--foreground))" } : undefined}>{opt.label}</button>
            ))}
          </div>
          {/* Traffic type */}
          <div className="flex items-center gap-1" role="group" aria-label="Traffic type">
            {(["all", "human", "bot"] as TrafficTypeFilter[]).map((t) => (
              <button key={t} onClick={() => setTrafficType(t)} aria-pressed={trafficType === t}
                className={`admin-btn ${trafficType === t ? "" : "ghost"}`}
                style={trafficType === t ? { borderColor: "hsl(var(--foreground))" } : undefined}>{t === "all" ? "Combined" : t === "human" ? "Humans" : "Bots"}</button>
            ))}
          </div>
          {/* Category */}
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
            className="px-3 py-1.5 rounded-md border font-body text-xs"
            style={{ borderColor: "hsl(var(--border))", backgroundColor: "hsl(var(--card))", color: "hsl(var(--foreground))" }}>
            <option value="all">All content</option>
            <option value="blog">Blogs only</option>
            <option value="page">Pages only</option>
          </select>
          {/* Country */}
          {allCountries.length > 0 && (
            <select value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)}
              className="px-3 py-1.5 rounded-md border font-body text-xs"
              style={{ borderColor: "hsl(var(--border))", backgroundColor: "hsl(var(--card))", color: "hsl(var(--foreground))" }}>
              <option value="all">All countries</option>
              {allCountries.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
        </div>

        {resultsTruncated && (
          <div
            className="rounded-lg border px-4 py-2.5 font-body text-xs"
            style={{ borderColor: "hsl(var(--admin-warn) / 0.4)", backgroundColor: "hsl(var(--admin-warn) / 0.1)", color: "hsl(var(--admin-warn))" }}
          >
            Results may be incomplete for this range — one or more panels hit their row cap and are
            computed over a partial sample. Narrow the date range or filters for an exact count.
          </div>
        )}

        {/* ── Section A: Hero metrics ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard icon={<Users size={16} />} label="Visits" value={summary.visits.toString()}
            hint="One per person per 24 hours" accentHsl="var(--foreground)" />
          <StatCard icon={<Repeat size={16} />} label="Returning people" value={summary.returningPeople.toString()}
            hint={`Of ${summary.recognisedPeople} who accepted cookies`} accentHsl="var(--admin-ok)" />
          <StatCard icon={<BookOpen size={16} />} label="Page reads" value={summary.pageReads.toString()}
            hint="Each page once per visit" accentHsl="var(--foreground)" />
          <StatCard icon={<Activity size={16} />} label="Time on page" value={engagement.engagedViews ? formatSeconds(engagement.medianSeconds) : "—"}
            hint={engagement.engagedViews ? `Median over ${engagement.engagedViews} engaged reads` : "Arrives with the first engaged view"} accentHsl="var(--admin-info)" />
          <StatCard icon={<Bot size={16} />} label="AI Mindshare" value={aiMindshare.toString()}
            hint="Crawler hits in window" accentHsl="var(--admin-accent)" />
        </div>

        {/* ── Section B: Human Behavioural Report ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Panel title="Where they are" loading={loading}>
            {topCountries.length === 0 ? (
              <Empty>No country data yet.</Empty>
            ) : (
              <ul className="space-y-2">
                {topCountries.map((c) => {
                  const pct = share(c.count);
                  return (
                    <li key={c.country} className="space-y-1">
                      <div className="flex justify-between font-body text-xs"><span>{countryName(c.country)}</span><span style={{ color: "hsl(var(--muted-foreground))" }}>{c.count}</span></div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "hsl(var(--muted))" }}>
                        <div className="h-full" style={{ width: `${pct}%`, backgroundColor: "hsl(var(--foreground))" }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title="Devices" loading={loading}>
            {devices.length === 0 ? <Empty>No device data yet.</Empty> : (
              <ul className="space-y-2">
                {devices.slice(0, 5).map((d) => (
                  <li key={d.name} className="flex items-center justify-between font-body text-xs">
                    <span className="flex items-center gap-2" style={{ color: "hsl(var(--foreground))" }}>{deviceIcon(d.name)} {d.name}</span>
                    <span style={{ color: "hsl(var(--muted-foreground))" }}>{Math.round((d.count / totalDeviceCount) * 100)}% · {d.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Browsers" loading={loading}>
            {browsers.length === 0 ? <Empty>No browser data yet.</Empty> : (
              <ul className="space-y-2">
                {browsers.slice(0, 5).map((b) => (
                  <li key={b.name} className="flex items-center justify-between font-body text-xs">
                    <span style={{ color: "hsl(var(--foreground))" }}>{b.name}</span>
                    <span style={{ color: "hsl(var(--muted-foreground))" }}>{Math.round((b.count / totalBrowserCount) * 100)}% · {b.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Languages" loading={loading}>
            {summary.languages.length === 0 ? <Empty>No visits in this window yet.</Empty> : (
              <ul className="space-y-2">
                {summary.languages.slice(0, 6).map((l) => (
                  <li key={l.name} className="flex items-center justify-between font-body text-xs">
                    <span style={{ color: "hsl(var(--foreground))" }}>{l.name === NOT_RECORDED ? l.name : languageName(l.name)}</span>
                    <span style={{ color: "hsl(var(--muted-foreground))" }}>{share(l.count)}% · {l.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {/* ── Per-page performance ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <Panel title="What they read" loading={loading}>
              {pageStats.length === 0 ? <Empty>No page views in this window yet.</Empty> : (
                <div className="max-h-[420px] overflow-y-auto">
                  <table className="w-full font-body text-xs">
                    <thead>
                      <tr style={{ color: "hsl(var(--muted-foreground))" }}>
                        <th className="text-left font-medium pb-2">Page</th>
                        <th className="text-right font-medium pb-2" title="Each page once per visit">Reads</th>
                        <th className="text-right font-medium pb-2" title="People who accepted cookies are counted once; others once per visit">People</th>
                        <th className="text-right font-medium pb-2" title="Median foreground time over engaged views">Time</th>
                        <th className="text-right font-medium pb-2" title="Share of engaged views that reached half the page">Read&nbsp;½</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageStats.map((row) => (
                        <tr
                          key={row.path}
                          onClick={() => setSelectedPath(row.path === selectedPath ? null : row.path)}
                          className="cursor-pointer"
                          style={{
                            backgroundColor: selectedPath === row.path ? "hsl(var(--muted))" : "transparent",
                          }}
                        >
                          <td className="py-1.5 pr-2 truncate max-w-[240px]" style={{ color: "hsl(var(--foreground))" }}>{row.path}</td>
                          <td className="py-1.5 text-right" style={{ color: "hsl(var(--foreground))" }}>{row.views}</td>
                          <td className="py-1.5 text-right" style={{ color: "hsl(var(--muted-foreground))" }}>{row.unique_visitors}</td>
                          <td className="py-1.5 text-right" style={{ color: "hsl(var(--muted-foreground))" }}>{(() => { const e = pageEngagement.find((p) => p.path === row.path); return e ? formatSeconds(e.medianSeconds) : "—"; })()}</td>
                          <td className="py-1.5 text-right" style={{ color: "hsl(var(--muted-foreground))" }}>{(() => { const e = pageEngagement.find((p) => p.path === row.path); return e ? `${e.depth.reached50}%` : "—"; })()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </div>

          <div className="space-y-4">
            <Panel title="Where they came from" loading={loading}>
              {channels.length === 0 ? <Empty>No visits in this window yet.</Empty> : (
                <ul className="space-y-1.5 font-body text-xs">
                  {channels.map((c) => {
                    const total = channels.reduce((n, x) => n + x.visits, 0) || 1;
                    const open = openChannel === c.channel;
                    return (
                      <li key={c.channel}>
                        <button type="button" onClick={() => setOpenChannel(open ? null : c.channel)} className="w-full text-left" aria-expanded={open}>
                          <div className="flex justify-between"><span style={{ color: "hsl(var(--foreground))" }}>{c.channel}</span><span style={{ color: "hsl(var(--muted-foreground))" }}>{c.visits} {c.visits === 1 ? "visit" : "visits"}</span></div>
                          <div className="h-1.5 rounded-full overflow-hidden mt-1" style={{ backgroundColor: "hsl(var(--muted))" }}><div className="h-full" style={{ width: `${Math.round((c.visits / total) * 100)}%`, backgroundColor: "hsl(var(--foreground))" }} /></div>
                        </button>
                        {open && (
                          <ul className="mt-1.5 mb-2 pl-3 space-y-1" style={{ borderLeft: "1px solid hsl(var(--border))" }}>
                            {c.sources.slice(0, 8).map((src) => (
                              <li key={src.label} className="flex justify-between"><span style={{ color: "hsl(var(--foreground))" }}>{src.label}</span><span style={{ color: "hsl(var(--muted-foreground))" }}>{src.visits} · {src.reads} reads</span></li>
                            ))}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>

            <Panel title="Read depth" loading={loading}>
              {engagement.depth.views === 0 ? (
                <Empty>How far down the page people reach; arrives with the first engaged view.</Empty>
              ) : (
                <ul className="space-y-2 font-body text-xs mb-3">
                  {([["Started", 25, engagement.depth.reached25], ["Halfway", 50, engagement.depth.reached50], ["Most of it", 75, engagement.depth.reached75], ["To the end", 100, engagement.depth.reached100]] as Array<[string, number, number]>).map(([label, mark, pct]) => (
                    <li key={mark} className="space-y-1">
                      <div className="flex justify-between"><span style={{ color: "hsl(var(--foreground))" }}>{label} <span style={{ color: "hsl(var(--muted-foreground))" }}>· {mark}%</span></span><span style={{ color: "hsl(var(--muted-foreground))" }}>{pct}%</span></div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "hsl(var(--muted))" }}><div className="h-full" style={{ width: `${pct}%`, backgroundColor: "hsl(var(--foreground))" }} /></div>
                    </li>
                  ))}
                </ul>
              )}
              <ul className="space-y-2 font-body text-xs">
                <li className="flex justify-between"><span style={{ color: "hsl(var(--muted-foreground))" }}>Visits</span><span style={{ color: "hsl(var(--foreground))" }}>{visitorDepth.total_visitors}</span></li>
                <li className="flex justify-between"><span style={{ color: "hsl(var(--muted-foreground))" }}>Read 2+ pages</span><span style={{ color: "hsl(var(--foreground))" }}>{visitorDepth.multi_page_visitors}</span></li>
                <li className="flex justify-between"><span style={{ color: "hsl(var(--muted-foreground))" }}>Avg pages / visit</span><span style={{ color: "hsl(var(--foreground))" }}>{visitorDepth.avg_pages_per_visitor}</span></li>
              </ul>
            </Panel>
          </div>
        </div>

        {/* Campaigns, returning people and cookie answers */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <Panel title="Campaigns" loading={loading}>
              {summary.campaigns.length === 0 ? (
                <Empty>Links with campaign labels show here. Add ?utm_source=linkedin&amp;utm_medium=social&amp;utm_campaign=name to a link you share.</Empty>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full font-body text-xs">
                    <thead>
                      <tr style={{ color: "hsl(var(--muted-foreground))" }}>
                        <th className="text-left font-medium pb-2">Source · medium · campaign</th>
                        <th className="text-right font-medium pb-2">Visits</th>
                        <th className="text-right font-medium pb-2">Reads</th>
                        <th className="text-right font-medium pb-2">Returning</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.campaigns.map((c) => (
                        <tr key={`${c.source}|${c.medium}|${c.campaign}`}>
                          <td className="py-1.5 pr-2" style={{ color: "hsl(var(--foreground))" }}>{c.source} · {c.medium} · {c.campaign}</td>
                          <td className="py-1.5 text-right">{c.visits}</td>
                          <td className="py-1.5 text-right">{c.reads}</td>
                          <td className="py-1.5 text-right">{c.returning}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </div>

          <Panel title="New vs returning" loading={loading}>
            <ul className="space-y-1.5 font-body text-xs">
              <li className="flex justify-between"><span style={{ color: "hsl(var(--muted-foreground))" }}>New people</span><span>{summary.recognisedPeople - summary.returningPeople}</span></li>
              <li className="flex justify-between"><span style={{ color: "hsl(var(--muted-foreground))" }}>Returning people</span><span>{summary.returningPeople}</span></li>
            </ul>
            <p className="font-body text-[11px] mt-3" style={{ color: "hsl(var(--muted-foreground))" }}>Only people who accepted cookies are recognised across days.</p>
          </Panel>

          <Panel title="Cookie answers" loading={loading}>
            {summary.cookieAnswers.length === 0 ? <Empty>Shows once visitors see the new banner.</Empty> : (
              <ul className="space-y-1.5 font-body text-xs">
                {summary.cookieAnswers.map((a) => (
                  <li key={a.name} className="flex justify-between">
                    <span style={{ color: "hsl(var(--muted-foreground))" }}>{a.name}</span>
                    <span>{share(a.count)}% · {a.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {/* Page drill-down */}
        {selectedPath && (
          <Panel title={`Page detail · ${selectedPath}`} loading={detailLoading}>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <MiniList title="Came from" rows={detailReferrers} />
              <MiniList title="Devices" rows={detailDevices} />
              <MiniList title="Countries" rows={detailCountries} />
              <div>
                <h4 className="font-body text-[10px] uppercase tracking-wider mb-2" style={{ color: "hsl(var(--muted-foreground))" }}>Daily views</h4>
                {detailTrend.length === 0 ? <Empty>No data.</Empty> : (
                  <ul className="space-y-1 max-h-[160px] overflow-y-auto">
                    {detailTrend.map((d) => (
                      <li key={d.day} className="flex justify-between font-body text-xs">
                        <span style={{ color: "hsl(var(--muted-foreground))" }}>{d.day}</span>
                        <span style={{ color: "hsl(var(--foreground))" }}>{d.views} reads · {d.unique_visitors}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <button onClick={() => setSelectedPath(null)} className="mt-3 font-body text-[11px] uppercase tracking-wider" style={{ color: "hsl(var(--foreground))" }}>
              Close detail
            </button>
          </Panel>
        )}

        {/* Where visitors go next */}
        <Panel title="Where they go next" loading={loading}>
          {transitions.length === 0 ? <Empty>Not enough multi-page sessions yet.</Empty> : (
            <ul className="space-y-1.5">
              {transitions.map((t) => (
                <li key={`${t.from_path}->${t.to_path}`} className="flex items-center gap-2 font-body text-xs">
                  <span className="px-1.5 py-0.5 rounded truncate max-w-[38%]" style={{ backgroundColor: "hsl(var(--muted))", color: "hsl(var(--foreground))" }}>{t.from_path}</span>
                  <ChevronRight size={11} style={{ color: "hsl(var(--muted-foreground))" }} />
                  <span className="px-1.5 py-0.5 rounded truncate max-w-[38%]" style={{ backgroundColor: "hsl(var(--admin-accent) / 0.18)", color: "hsl(var(--foreground))" }}>{t.to_path}</span>
                  <span className="ml-auto" style={{ color: "hsl(var(--muted-foreground))" }}>{t.transitions}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* Path to Lead */}
        <Panel title="Path to a lead" loading={loading}>
          {journeys.length === 0 ? (
            <Empty>No converted visitors yet — once someone fills a lead form, their visit history appears here.</Empty>
          ) : (
            <ul className="space-y-2">
              {journeys.map((j, idx) => (
                <li key={idx} className="p-2.5 rounded-lg border" style={{ borderColor: "hsl(var(--border))", backgroundColor: "hsl(var(--card))" }}>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-body text-xs font-semibold truncate" style={{ color: "hsl(var(--foreground))" }}>{j.stitched_email}</span>
                    <span className="font-body text-[10px]" style={{ color: "hsl(var(--muted-foreground))" }}>{new Date(j.converted_at).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-1 flex-wrap font-body text-[11px]" style={{ color: "hsl(var(--muted-foreground))" }}>
                    {j.path_sequence.slice(0, 6).map((p, i) => (
                      <span key={i} className="flex items-center gap-1">
                        <span className="px-1.5 py-0.5 rounded" style={{ backgroundColor: "hsl(var(--muted))" }}>{p}</span>
                        {i < Math.min(j.path_sequence.length, 6) - 1 && <ChevronRight size={10} />}
                      </span>
                    ))}
                    {j.path_sequence.length > 6 && <span>+{j.path_sequence.length - 6} more</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* ── Section C: AI Crawler & AEO Report ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Panel title="Machines · crawlers and scanners" loading={loading}>
            {botLeaderboard.length === 0 ? <Empty>No AI crawlers yet.</Empty> : (
              <ul className="space-y-2">
                {botLeaderboard.slice(0, 8).map((b) => (
                  <li key={b.entity_name} className="flex items-center justify-between font-body text-xs">
                    <span className="truncate" style={{ color: "hsl(var(--foreground))" }}>{b.entity_name.split(" (")[0]}</span>
                    <span style={{ color: "hsl(var(--foreground))" }}>{b.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <div className="lg:col-span-2">
            <Panel title={`Content Audit · ${visibilityScore}% optimised`} loading={loading}>
              {auditRows.length === 0 ? <Empty>No content yet.</Empty> : (
                <ul className="space-y-2 max-h-[360px] overflow-y-auto">
                  {auditRows.map((row) => (
                    <li key={`${row.kind}-${row.id}`} className="flex items-start justify-between gap-3 p-3 rounded-lg border" style={{ borderColor: "hsl(var(--border))", backgroundColor: "hsl(var(--card))" }}>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Tag color={row.kind === "blog" ? "purple" : "gold"}>{row.kind}</Tag>
                          <Tag color={row.status === "published" ? "green" : "amber"}>{row.status}</Tag>
                          <Tag color={row.optimized ? "green" : "red"}>{row.optimized ? "Optimised" : "Needs summary"}</Tag>
                        </div>
                        <div className="font-body text-sm font-medium mt-1.5 truncate" style={{ color: "hsl(var(--foreground))" }}>{row.title}</div>
                        <div className="font-body text-xs mt-0.5 line-clamp-2" style={{ color: "hsl(var(--muted-foreground))" }}>
                          {row.ai_summary ? `"${row.ai_summary.slice(0, 200)}${row.ai_summary.length > 200 ? "…" : ""}"` : "No AI summary set."}
                        </div>
                      </div>
                      <a href={row.kind === "blog" ? `/blog/${row.slug}` : `/p/${row.slug}`} target="_blank" rel="noopener noreferrer"
                        className="p-1.5 rounded hover:opacity-70" style={{ color: "hsl(var(--muted-foreground))" }} title="Open page">
                        <ExternalLink size={14} />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>

        {/* llms.txt link card */}
        <div className="rounded-md border bg-card p-4" style={{ borderColor: "hsl(var(--border))" }}>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h3 className="font-display text-sm font-bold" style={{ color: "hsl(var(--foreground))" }}>llms.txt manifest</h3>
              <p className="font-body text-xs text-foreground mt-0.5">The AI-readable index your bots crawl. Auto-updated on every blog publish.</p>
            </div>
            <div className="flex items-center gap-2">
              <a href={`https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/llms-txt`} target="_blank" rel="noopener noreferrer"
                className="admin-btn">
                View llms.txt <ExternalLink size={11} className="inline ml-1" />
              </a>
              <a href={`https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/llms-txt?full=1`} target="_blank" rel="noopener noreferrer"
                className="font-body text-[11px] uppercase tracking-wider px-3 py-1.5 rounded-full text-muted bg-primary">
                View llms-full.txt <ExternalLink size={11} className="inline ml-1" />
              </a>
            </div>
          </div>
        </div>

        {/*
          Live Feed panel removed — see file header. Don't reintroduce it
          without product approval; it was a per-render `select *` against
          `unified_analytics_logs` that scaled poorly and added clutter.
        */}
      </div>
    </div>
  );
};

// ── Tiny sub-components, kept inline because they're page-specific ─────
const StatCard = ({ icon, label, value, hint, accentHsl }: { icon: React.ReactNode; label: string; value: string; hint: string; accentHsl: string }) => (
  <div className="rounded-md border p-4 sm:p-5 bg-card" style={{ borderColor: "hsl(var(--border))" }}>
    <div className="flex items-center gap-2 mb-2">
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full" style={{ backgroundColor: `hsl(${accentHsl} / 0.1)`, color: `hsl(${accentHsl})` }}>{icon}</span>
      <span className="font-body text-[10px] uppercase tracking-wider" style={{ color: "hsl(var(--muted-foreground))" }}>{label}</span>
    </div>
    <div className="font-display text-2xl sm:text-3xl font-bold leading-tight" style={{ color: "hsl(var(--foreground))" }}>{value}</div>
    <div className="font-body text-xs mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>{hint}</div>
  </div>
);

const Panel = ({ title, loading, children }: { title: string; loading: boolean; children: React.ReactNode }) => (
  <div className="rounded-md border bg-card p-4 sm:p-5" style={{ borderColor: "hsl(var(--border))" }}>
    <h2 className="font-display text-base font-bold mb-3" style={{ color: "hsl(var(--foreground))" }}>{title}</h2>
    {loading ? <ListSkeleton rows={4} rowHeight="h-8" /> : children}
  </div>
);

/** Compact label/count list used by the single-page drill-down. */
const MiniList = ({ title, rows }: { title: string; rows: Array<{ label: string; visits: number }> }) => (
  <div>
    <h4 className="font-body text-[10px] uppercase tracking-wider mb-2" style={{ color: "hsl(var(--muted-foreground))" }}>{title}</h4>
    {rows.length === 0 ? <Empty>No data.</Empty> : (
      <ul className="space-y-1 max-h-[160px] overflow-y-auto">
        {rows.slice(0, 8).map((r) => (
          <li key={r.label} className="flex justify-between gap-2 font-body text-xs">
            <span className="truncate" style={{ color: "hsl(var(--muted-foreground))" }}>{r.label}</span>
            <span style={{ color: "hsl(var(--foreground))" }}>{r.visits}</span>
          </li>
        ))}
      </ul>
    )}
  </div>
);

const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="font-body text-xs py-4 text-center" style={{ color: "hsl(var(--muted-foreground))" }}>{children}</p>
);

const Tag = ({ color, children }: { color: "purple" | "gold" | "green" | "red" | "amber"; children: React.ReactNode }) => {
  const palette: Record<string, { bg: string; fg: string }> = {
    purple: { bg: "hsl(var(--muted))", fg: "hsl(var(--foreground))" },
    gold:   { bg: "hsl(var(--admin-accent) / 0.18)",  fg: "hsl(var(--foreground))" },
    green:  { bg: "hsl(var(--admin-ok) / 0.15)",   fg: "hsl(var(--admin-ok))" },
    red:    { bg: "hsl(var(--admin-bad) / 0.15)",  fg: "hsl(var(--admin-bad))" },
    amber:  { bg: "hsl(var(--admin-warn) / 0.15)", fg: "hsl(var(--admin-warn))" },
  };
  const p = palette[color];
  return <span className="font-body text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded" style={{ backgroundColor: p.bg, color: p.fg }}>{children}</span>;
};

export default AdminInsights;
