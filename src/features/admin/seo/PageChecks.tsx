/**
 * PageChecks — the "Headings audit" view of Insights → SEO checks,
 * redesigned (owner, 18 Dec 2026: "help me have it look a bit easier,
 * and easier to edit").
 *
 * Before: one seven-column table with tiny dots and tooltips. Now:
 *   - one line per page with a score ("4 of 6 done") and the names of
 *     what is still open, pages with the most to fix first;
 *   - a "Needs work / All" switch and a type filter;
 *   - "Fix" opens the page's checks one under another: each says what was
 *     found, why it matters and what to do, with the box to fix it right
 *     there (search title, description, plain answer, AI summary) and a
 *     Google preview that updates as you type. Headlines and pictures are
 *     changed on the page itself, so those checks link straight to it.
 *
 * Every edit writes the same column or hero field the page editors use,
 * so both places always agree. On a live page the edit waits for Publish
 * (US11), and the panel says so.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { fetchAllCmsPages, updateCmsPageMeta } from "@/services/cmsPages";
import { editedSearchValue } from "@/services/searchDrafts";
import { fetchAllBlogPosts, updateBlogPost } from "@/services/blogPosts";
import { fetchAllPages } from "@/services/pagination";
import { fetchSection, saveDraft } from "@/services/siteContent";
import { runDbAction } from "@/services/db-helpers";
import { generateAiSummary, htmlToPlainText, rowsToPlainText } from "@/services/aiSummary";
import { mergeWidgetDataByType } from "@/lib/rowWidgets";
import { supabase } from "@/integrations/supabase/client";
import { invalidateSiteContent } from "@/hooks/useSiteContent";
import { cmsPagePath, isGuideSlug } from "@/lib/cmsPagePath";
import {
  extractHeadings, fullSearchTitle, heroAnswerOf, seoChecks, titleRoom, typedTitle, wordCount, type SeoCheck,
} from "../seoHeadings";

type Kind = "home" | "page" | "guide" | "post";
const KIND_LABEL: Record<Kind, string> = { home: "Home", page: "Page", guide: "Guide", post: "Blog post" };

/** One page in the list, with what its checks need. */
interface PageEntry {
  kind: Kind;
  source: "cms_page" | "blog_post" | "home";
  id: string;
  pageTitle: string;
  path: string;
  live: boolean;
  metaTitle: string;
  metaDescription: string;
  h1s: string[];
  h2s: string[];
  answer: string;
  /** Blog posts show their summary (edited in the post); pages edit the hero's answer. */
  answerEditable: boolean;
  aiSummary: string;
  /** Home has no AI summary field. */
  hasAiSummary: boolean;
  bodyText: string;
  rowsForAlt?: unknown[];
  pageRows?: unknown[];
  draftPageRows?: unknown[] | null;
  homeContent?: Record<string, unknown>;
  homeDraft?: Record<string, unknown> | null;
  /** Home only: its search fields (`main_page_seo`, draft first). */
  homeSeo?: Record<string, string>;
  /** Where the page itself is edited. */
  editHref: string;
  editLabel: string;
}

const checksOf = (e: PageEntry): SeoCheck[] =>
  seoChecks({
    title: e.pageTitle, metaTitle: e.metaTitle, metaDescription: e.metaDescription, h1s: e.h1s, answer: e.answer,
    rows: e.rowsForAlt, isPost: e.kind === "post", aiSummary: e.hasAiSummary ? e.aiSummary : undefined,
  });

const PageChecks = () => {
  const [entries, setEntries] = useState<PageEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [show, setShow] = useState<"todo" | "all">("todo");
  const [kind, setKind] = useState<"" | Kind>("");
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [cmsRes, blogRes, homeRes, homeSeoRes] = await Promise.all([
      fetchAllPages(fetchAllCmsPages),
      fetchAllPages(fetchAllBlogPosts),
      fetchSection<{ rows?: unknown[] }>("page_rows"),
      fetchSection<{ meta_title?: string; meta_description?: string }>("main_page_seo"),
    ]);
    // Home's search fields live in `main_page_seo`; the draft is what Publish sends.
    const homeSeoRow = homeSeoRes.data as { content?: Record<string, string>; draft_content?: Record<string, string> | null } | null;
    const homeSeo = { meta_title: "", meta_description: "", ...(homeSeoRow?.draft_content ?? homeSeoRow?.content ?? {}) };
    const out: PageEntry[] = [];
    if (homeRes.data) {
      const home = homeRes.data as { content?: { rows?: unknown[] }; draft_content?: { rows?: unknown[] } | null };
      // US11: check what Publish will send, so the draft rows come first.
      const rows = Array.isArray(home.draft_content?.rows) ? home.draft_content!.rows! : home.content?.rows || [];
      const { h1s, h2s } = extractHeadings(rows);
      out.push({
        kind: "home", source: "home", id: "home", pageTitle: "Home", path: "/", live: true,
        metaTitle: homeSeo.meta_title || "", metaDescription: homeSeo.meta_description || "", homeSeo,
        h1s, h2s, answer: heroAnswerOf(rows), answerEditable: true,
        aiSummary: "", hasAiSummary: false, bodyText: rowsToPlainText(rows as never), rowsForAlt: rows,
        homeContent: (home.content || {}) as Record<string, unknown>, homeDraft: (home.draft_content as Record<string, unknown> | null) || null,
        editHref: "/admin/site", editLabel: "Open Home in the page builder",
      });
    }
    for (const p of (cmsRes.data || []) as Array<Record<string, any>>) {
      const rows = p.draft_page_rows?.length ? p.draft_page_rows : p.page_rows || [];
      const { h1s, h2s } = extractHeadings(rows);
      const guide = isGuideSlug(p.slug);
      out.push({
        kind: guide ? "guide" : "page", source: "cms_page", id: p.id, pageTitle: p.title || "(untitled)", path: cmsPagePath(p.slug),
        live: p.status === "published",
        metaTitle: editedSearchValue(p, "meta_title"), metaDescription: editedSearchValue(p, "meta_description"),
        h1s, h2s, answer: heroAnswerOf(rows), answerEditable: true,
        aiSummary: editedSearchValue(p, "ai_summary"), hasAiSummary: true, bodyText: rowsToPlainText(rows),
        rowsForAlt: rows, pageRows: p.page_rows || [], draftPageRows: p.draft_page_rows || null,
        editHref: guide ? `/admin/guides?guide=${p.id}` : `/admin/site/pages/${p.id}`,
        editLabel: guide ? "Open the guide's form" : "Open the page in the builder",
      });
    }
    for (const b of (blogRes.data || []) as Array<Record<string, any>>) {
      out.push({
        kind: "post", source: "blog_post", id: b.id, pageTitle: b.title || "(untitled)", path: `/blog/${b.slug}/`,
        live: b.status === "published",
        metaTitle: b.meta_title || "", metaDescription: b.meta_description || "",
        // A post's headline is its title; its sections live inside the article.
        h1s: b.title ? [b.title] : [], h2s: [], answer: b.excerpt || "", answerEditable: false,
        aiSummary: b.ai_summary || "", hasAiSummary: true, bodyText: htmlToPlainText(b.content || "") || b.excerpt || "",
        editHref: "/admin/blog", editLabel: "Open Blog",
      });
    }
    setEntries(out);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const patchEntry = (e: PageEntry, patch: Partial<PageEntry>) =>
    setEntries((prev) => prev.map((x) => (x.id === e.id && x.source === e.source ? { ...x, ...patch } : x)));

  const waitNote = (e: PageEntry) => (e.live && e.source !== "blog_post" ? " It goes live when you publish the page." : "");

  /** Search title or description: the page's own columns (drafts on a live page). */
  const saveMeta = async (e: PageEntry, field: "meta_title" | "meta_description", value: string) => {
    const current = field === "meta_title" ? e.metaTitle : e.metaDescription;
    if (value === current) return;
    if (e.source === "home") {
      // Home is always live: its search fields wait in the draft until Home is published.
      const next = { ...(e.homeSeo ?? {}), [field]: value };
      const res = await runDbAction({ action: () => saveDraft("main_page_seo", next), successMessage: "Saved. It goes live when you publish Home." });
      if (res !== null) {
        invalidateSiteContent("main_page_seo");
        patchEntry(e, { homeSeo: next, ...(field === "meta_title" ? { metaTitle: value } : { metaDescription: value }) });
      }
      return;
    }
    const action = e.source === "cms_page" ? () => updateCmsPageMeta(e.id, field, value, e.live) : () => updateBlogPost(e.id, { [field]: value });
    const res = await runDbAction({ action, successMessage: `Saved.${waitNote(e)}` });
    if (res !== null) patchEntry(e, field === "meta_title" ? { metaTitle: value } : { metaDescription: value });
  };

  const saveAi = async (e: PageEntry, value: string) => {
    if (value === e.aiSummary) return;
    const action = e.source === "cms_page" ? () => updateCmsPageMeta(e.id, "ai_summary", value, e.live) : () => updateBlogPost(e.id, { ai_summary: value });
    const res = await runDbAction({ action, successMessage: `AI summary saved.${waitNote(e)}` });
    if (res !== null) patchEntry(e, { aiSummary: value });
  };

  const generateAi = async (e: PageEntry): Promise<string | null> => {
    try {
      return await generateAiSummary({ title: e.pageTitle, content: e.bodyText || e.pageTitle, kind: e.source === "blog_post" ? "blog post" : "page" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not write a summary");
      return null;
    }
  };

  /** The plain answer lives in the page's hero (Home: in its site content). */
  const saveAnswer = async (e: PageEntry, value: string) => {
    const answer = value.trim();
    if (answer === e.answer) return;
    const patch = { answer };
    if (e.source === "cms_page") {
      const draft = mergeWidgetDataByType(((e.draftPageRows ?? e.pageRows) || []) as never, "hero", patch);
      const live = e.live ? ((e.pageRows || []) as never) : mergeWidgetDataByType((e.pageRows || []) as never, "hero", patch);
      const res = await runDbAction({
        action: async () => {
          const r = await supabase.from("cms_pages").update(e.live ? { draft_page_rows: draft as never } : { page_rows: live as never, draft_page_rows: draft as never }).eq("id", e.id);
          return { data: r.data, error: r.error };
        },
        successMessage: `Plain answer saved.${waitNote(e)}`,
      });
      if (res !== null) patchEntry(e, { answer, pageRows: live as unknown[], draftPageRows: draft as unknown[] });
    } else if (e.source === "home") {
      const content = e.homeContent || {};
      const base = e.homeDraft && Array.isArray(e.homeDraft.rows) ? e.homeDraft : content;
      const draft = { ...base, rows: mergeWidgetDataByType(((base.rows as unknown[]) || []) as never, "hero", patch) };
      const res = await runDbAction({
        action: async () => {
          const r = await supabase.from("site_content").update({ draft_content: draft as never }).eq("section_key", "page_rows");
          return { data: r.data, error: r.error };
        },
        successMessage: "Plain answer saved. It goes live when you publish Home.",
      });
      if (res !== null) {
        invalidateSiteContent("page_rows");
        patchEntry(e, { answer, homeDraft: draft as Record<string, unknown> });
      }
    }
  };

  const scored = useMemo(
    () =>
      entries
        .map((e) => {
          const checks = checksOf(e);
          return { e, checks, open: checks.filter((c) => !c.ok) };
        })
        .sort((a, b) => b.open.length - a.open.length || a.e.pageTitle.localeCompare(b.e.pageTitle, "en")),
    [entries],
  );
  const todoCount = scored.filter((s) => s.open.length > 0).length;
  const visible = scored.filter(({ e, open }) => {
    if (show === "todo" && open.length === 0 && openId !== `${e.source}-${e.id}`) return false;
    if (kind && e.kind !== kind) return false;
    const q = query.trim().toLowerCase();
    return !q || `${e.pageTitle} ${e.path} ${e.metaTitle} ${e.h1s.join(" ")}`.toLowerCase().includes(q);
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 size={18} className="animate-spin mr-2" />
        <span className="font-body text-sm">Checking every page…</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="admin-panel" style={{ padding: 14 }}>
        <p className="font-body text-sm text-foreground">
          <strong>{scored.length - todoCount} of {scored.length}</strong> pages pass every check.{" "}
          {todoCount > 0 ? `${todoCount} need${todoCount === 1 ? "s" : ""} work; the ones with the most to fix are at the top.` : "Nothing to fix."}
        </p>
        <p className="admin-sub" style={{ marginTop: 4 }}>
          Press <strong>Fix</strong> on a page. Each open check says what is wrong, why it matters and what to do, with the box to fix it right there.
        </p>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="admin-seg" role="tablist" aria-label="Which pages">
          <button type="button" role="tab" aria-selected={show === "todo"} className={show === "todo" ? "on" : ""} onClick={() => setShow("todo")}>Needs work ({todoCount})</button>
          <button type="button" role="tab" aria-selected={show === "all"} className={show === "all" ? "on" : ""} onClick={() => setShow("all")}>All ({scored.length})</button>
        </div>
        <select className="admin-search" style={{ maxWidth: 180 }} value={kind} onChange={(e) => setKind(e.target.value as Kind | "")} aria-label="Type of page">
          <option value="">Every type</option>
          <option value="home">Home</option>
          <option value="page">Pages</option>
          <option value="guide">Guides</option>
          <option value="post">Blog posts</option>
        </select>
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input className="admin-search w-full" style={{ paddingLeft: 30 }} placeholder="Find a page" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Find a page" />
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="admin-panel admin-empty">{show === "todo" ? "Every page here passes. Switch to All to see them." : "No page matches."}</p>
      ) : (
        <ul className="space-y-2">
          {visible.map(({ e, checks, open }) => {
            const key = `${e.source}-${e.id}`;
            const expanded = openId === key;
            const done = checks.length - open.length;
            return (
              <li key={key} className="admin-panel" style={{ padding: 0 }}>
                <div className="seo-row">
                  <div className="min-w-0">
                    <p className="font-body text-sm font-semibold text-foreground truncate">{e.pageTitle}</p>
                    <p className="admin-sub truncate">
                      <span className="admin-tag" style={{ marginLeft: 0, marginRight: 6 }}>{KIND_LABEL[e.kind]}</span>
                      <a href={e.path} target="_blank" rel="noopener noreferrer">{e.path}</a>
                    </p>
                  </div>
                  <div className="seo-score" aria-label={`${done} of ${checks.length} checks done`}>
                    <span className="seo-meter" aria-hidden><span style={{ width: `${(done / checks.length) * 100}%` }} /></span>
                    <span className="admin-sub">{done} of {checks.length} done</span>
                  </div>
                  <div className="seo-open">
                    {open.length === 0
                      ? <span className="admin-st live">All good</span>
                      : open.map((c) => <span key={c.key} className="seo-chip">{c.label}</span>)}
                  </div>
                  <button type="button" className={`admin-btn ${open.length ? "primary" : ""}`} aria-expanded={expanded} onClick={() => setOpenId(expanded ? null : key)}>
                    {expanded ? "Close" : open.length ? "Fix" : "View"}
                  </button>
                </div>
                {expanded && (
                  <FixPanel
                    entry={e}
                    checks={checks}
                    onMeta={(f, v) => saveMeta(e, f, v)}
                    onAnswer={(v) => saveAnswer(e, v)}
                    onAi={(v) => saveAi(e, v)}
                    onGenerate={() => generateAi(e)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

/* ── The fix panel ───────────────────────────────────────────────── */

const FixPanel = ({
  entry: e, checks, onMeta, onAnswer, onAi, onGenerate,
}: {
  entry: PageEntry;
  checks: SeoCheck[];
  onMeta: (field: "meta_title" | "meta_description", value: string) => void;
  onAnswer: (value: string) => void;
  onAi: (value: string) => void;
  onGenerate: () => Promise<string | null>;
}) => {
  const [title, setTitle] = useState(typedTitle(e.metaTitle));
  const [desc, setDesc] = useState(e.metaDescription);
  const [answer, setAnswer] = useState(e.answer);
  const [ai, setAi] = useState(e.aiSummary);
  const [busy, setBusy] = useState(false);
  const room = titleRoom();
  const by = Object.fromEntries(checks.map((c) => [c.key, c])) as Record<string, SeoCheck | undefined>;

  const editLink = e.editHref.startsWith("/admin")
    ? <Link className="admin-btn" to={e.editHref}>{e.editLabel}</Link>
    : <a className="admin-btn" href={e.editHref}>{e.editLabel}</a>;

  return (
    <div className="seo-fix">
      {/* What Google shows, live as you type. */}
      <div className="seo-preview" aria-label="Google preview">
        <p className="seo-preview-url">themagiccoffin.com{e.path}</p>
        <p className="seo-preview-title">{fullSearchTitle(title, e.pageTitle)}</p>
        <p className="seo-preview-desc">{desc || "No description yet: Google will pick a sentence from the page."}</p>
      </div>
      {e.live && e.source !== "blog_post" && (
        <p className="admin-sub">This page is live. Changes made here wait in its draft until you publish the page ({e.kind === "guide" ? "in the guide's form" : "in the page builder"}).</p>
      )}

      {by.title && (
        <CheckRow check={by.title}>
          <>
              <input className="admin-input" value={title} placeholder="What people type into Google" onChange={(x) => setTitle(x.target.value)}
                onBlur={() => onMeta("meta_title", title.trim())} onKeyDown={(x) => { if (x.key === "Enter") (x.target as HTMLInputElement).blur(); }} aria-label="Search title" />
              <Counter now={title.trim().length} min={room - 10} max={room} unit="characters" note={`then " | The Magic Coffin" is added`} />
          </>
        </CheckRow>
      )}

      {by.description && (
        <CheckRow check={by.description}>
          <>
              <textarea className="admin-input" rows={3} value={desc} placeholder="One or two sentences: what the reader gets" onChange={(x) => setDesc(x.target.value)} onBlur={() => onMeta("meta_description", desc.trim())} aria-label="Search description" />
              <Counter now={desc.trim().length} min={120} max={155} unit="characters" />
          </>
        </CheckRow>
      )}

      {by.h1 && (
        <CheckRow check={by.h1}>
          {/* The page outline: the headline, then each section's heading. */}
          <ol className="seo-outline">
            {e.h1s.map((h, i) => <li key={`h1-${i}`} className="h1"><span>H1</span>{h}</li>)}
            {e.h2s.map((h, i) => <li key={`h2-${i}`}><span>H2</span>{h}</li>)}
          </ol>
          {!by.h1.ok || e.kind !== "post" ? <div>{editLink}</div> : null}
        </CheckRow>
      )}

      {by.answer && (
        <CheckRow check={by.answer}>
          {e.answerEditable ? (
            <>
              <textarea className="admin-input" rows={3} value={answer} placeholder="What this is, for whom, how you work." onChange={(x) => setAnswer(x.target.value)} onBlur={() => onAnswer(answer)} aria-label="Plain answer" />
              <Counter now={wordCount(answer)} min={25} max={45} unit="words" />
            </>
          ) : (
            <p className="admin-sub">A post's short summary is edited in the post. {editLink}</p>
          )}
        </CheckRow>
      )}

      {by.ai && (
        <CheckRow check={by.ai}>
          <textarea className="admin-input" rows={4} value={ai} placeholder="The 40 to 60 word answer AI tools quote" onChange={(x) => setAi(x.target.value)} onBlur={() => onAi(ai.trim())} aria-label="AI summary" />
          <div className="flex items-center gap-3 flex-wrap">
            <Counter now={wordCount(ai)} min={40} max={60} unit="words" />
            <button type="button" className="admin-btn" disabled={busy} onClick={async () => {
              setBusy(true);
              const text = await onGenerate();
              setBusy(false);
              if (text) { setAi(text); onAi(text); }
            }}>
              {busy ? <Loader2 size={12} className="animate-spin" aria-hidden /> : <Sparkles size={12} aria-hidden />} {ai ? "Write it again" : "Generate"}
            </button>
          </div>
        </CheckRow>
      )}

      {by.alt && (
        <CheckRow check={by.alt}>
          {!by.alt.ok && <div>{editLink}</div>}
        </CheckRow>
      )}
    </div>
  );
};

/** One check: status, what was found, why it matters, what to do, then the box to fix it. */
const CheckRow = ({ check, children }: { check: SeoCheck; children?: React.ReactNode }) => (
  <section className={`seo-check ${check.ok ? "ok" : "todo"}`}>
    <header>
      <span className={`admin-st ${check.ok ? "live" : "changes"}`}>{check.ok ? "Done" : "To fix"}</span>
      <strong>{check.label}</strong>
      <span className="admin-sub">{check.detail}</span>
    </header>
    {!check.ok && (
      <div className="admin-sub">
        <p><strong>What to do:</strong> {check.fix}</p>
        <p><strong>Why it matters:</strong> {check.why}</p>
      </div>
    )}
    {children}
  </section>
);

/** A live count with the target range, green inside it. */
const Counter = ({ now, min, max, unit, note }: { now: number; min: number; max: number; unit: string; note?: string }) => {
  const ok = now >= min && now <= max;
  return (
    <p className="font-body text-[11px]" style={{ color: ok ? "hsl(var(--admin-ok))" : now === 0 ? "hsl(var(--admin-bad))" : "hsl(var(--admin-warn))" }}>
      {now} {unit} (aim for {min} to {max}){note ? `, ${note}` : ""}.
    </p>
  );
};

export default PageChecks;
