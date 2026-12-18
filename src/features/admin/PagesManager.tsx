import { useState, useEffect, useCallback } from "react";
import { Eye, ChevronDown, ChevronRight, Folder, FolderPlus } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import ActionMenu from "./ui/ActionMenu";
import { MENU_DIVIDER } from "./ui/menu";
import { toast } from "sonner";
import RowsManager from "./site-editor/RowsManager";
import { SectionBox, Field, TextArea, SelectField } from "./site-editor/FieldComponents";
import { FEATURED_MAX, WORK_PAGE_DEFAULTS, WORK_PAGE_KEY, readWorkPage, type WorkPageContent } from "@/features/site/work/workPageContent";
import { fetchPublishedWorkItems } from "@/services/workItems";
import SeoFields from "./site-editor/SeoFields";
import type { PageRow } from "@/types/rows";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { SpinnerButton } from "@/components/ui/spinner-button";
import { runDbAction, runOptimisticAction } from "@/services/db-helpers";
import {
  type CmsPage,
  fetchAllCmsPages, createCmsPage, deleteCmsPage,
  togglePublishCmsPage, duplicateCmsPage, renameCmsPage, RESERVED_SLUGS,
} from "@/services/cmsPages";
import { fetchAllPages } from "@/services/pagination";
import { cmsPagePath } from "@/lib/cmsPagePath";
import {
  PAGE_FOLDERS_KEY, EMPTY_FOLDERS, groupPages, movePage, newFolderId, readFolders, removeFolder,
  type FolderGroup, type PageFoldersData,
} from "./pageFolders";
import { fetchSection, publishSection, saveDraft } from "@/services/siteContent";
import { hasUnpublishedChanges } from "./overviewTasks";
import { notifyIndexNow } from "@/services/searchEngines";
import { useListFilters } from "@/hooks/useListFilters";
import { createRedirect } from "@/services/redirects";
import ListFilters from "@/components/ui/list-filters";
import { contentState, STATE_LABEL } from "./naming";

/**
 * ════════════════════════════════════════════════════════════════════
 * ERROR PAGE COPY EDITORS
 * ════════════════════════════════════════════════════════════════════
 * The 404 (`/...not-found`) page and the global "Something went wrong"
 * fallback are rendered by `src/pages/NotFound.tsx` and
 * `src/components/ui/error-boundary.tsx` respectively. Their copy lives
 * in `site_content` under the keys below so admins can edit it without
 * touching code. If a key is missing in the DB, the components fall back
 * to hardcoded defaults (defined in their own files) so the site still
 * renders during error storms.
 */
const ERROR_404_KEY = "error_404";
const ERROR_BOUNDARY_KEY = "error_boundary";

interface Error404Content {
  headline: string;
  subhead: string;
  cta_label: string;
}
const ERROR_404_DEFAULTS: Error404Content = {
  headline: "404",
  subhead: "Oops! We couldn’t find that page.",
  cta_label: "Return to home",
};

interface ErrorBoundaryContent {
  headline: string;
  body: string;
  retry_label: string;
  home_label: string;
  technical_details_label: string;
  row_fallback_label: string;
  row_fallback_retry_label: string;
}
const ERROR_BOUNDARY_DEFAULTS: ErrorBoundaryContent = {
  headline: "Something went wrong",
  body: "We hit an unexpected snag while loading this page. The rest of the site is still working — you can head back to the homepage or try again.",
  retry_label: "Try again",
  home_label: "Back to home",
  technical_details_label: "Technical details",
  row_fallback_label: "Section unavailable",
  row_fallback_retry_label: "Retry",
};

interface CmsPageRef {
  id: string;
  slug: string;
  title: string;
}

interface Props {
  onEditPage?: (page: CmsPageRef | null) => void;
  /**
   * When true, opens the "Create Page" inline form on first mount. The
   * Admin Overview Dashboard sets this when the user clicks its
   * prominent "Create New Page" CTA so the create form is one click —
   * not two — away from the welcome screen. Resets after consumption
   * so re-rendering the tab won't re-open the form.
   */
  autoOpenCreate?: boolean;
  /** Called once `autoOpenCreate` has been consumed. */
  onAutoOpenConsumed?: () => void;
}

const PagesManager = ({ onEditPage, autoOpenCreate, onAutoOpenConsumed }: Props) => {
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [loading, setLoading] = useState(true);
  /* Guides have their own screen (Guides in the menu); here they are only counted. */
  const [guideCount, setGuideCount] = useState(0);
  /* Folders (owner, 18 Dec 2026): admin-only filing, see pageFolders.ts. */
  const [folders, setFolders] = useState<PageFoldersData>(EMPTY_FOLDERS);
  const [closed, setClosed] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem("admin.pages.closedFolders") || "[]") as string[]); } catch { return new Set(); }
  });
  const [moving, setMoving] = useState<string | null>(null);
  const [newFolder, setNewFolder] = useState<string | null>(null);
  const [renamingFolder, setRenamingFolder] = useState<{ id: string; name: string } | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; title: string; slug: string } | null>(null);
  /* Home lives in site_content; "unpublished changes" = its draft differs from live. */
  const [homeChanges, setHomeChanges] = useState(false);
  const [editingBlog, setEditingBlog] = useState(false);
  // The /work index: its header, plain answer, search fields and extra rows.
  const [editingWork, setEditingWork] = useState(false);
  const [workContent, setWorkContent] = useState<WorkPageContent>(WORK_PAGE_DEFAULTS);
  /** What /work shows now; the editor works on the draft (US11). */
  const [workLive, setWorkLive] = useState<WorkPageContent>(WORK_PAGE_DEFAULTS);
  const [workPublishing, setWorkPublishing] = useState(false);
  // Published pieces offered for the top three on the Work page.
  const [workOptions, setWorkOptions] = useState<{ label: string; value: string }[]>([]);
  // Which error-page editor is open (null = none).
  const [editingError, setEditingError] = useState<"404" | "boundary" | null>(null);
  const [error404, setError404] = useState<Error404Content>(ERROR_404_DEFAULTS);
  const [errorBoundary, setErrorBoundary] = useState<ErrorBoundaryContent>(ERROR_BOUNDARY_DEFAULTS);
  const [blogContent, setBlogContent] = useState<{ rows_above: PageRow[]; rows_below: PageRow[]; header_label: string; header_title: string; header_subtitle: string; meta_title: string; meta_description: string }>({
    rows_above: [], rows_below: [], header_label: "The blog", header_title: "Blog", header_subtitle: "Articles, updates and ideas.", meta_title: "", meta_description: "",
  });
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [isCreatingPage, setIsCreatingPage] = useState(false);

  // Honour the dashboard's "Create New Page" CTA — open the inline
  // form on mount, then signal consumption so the parent can clear
  // the flag (prevents the form re-opening on every re-render).
  useEffect(() => {
    if (autoOpenCreate) {
      setShowCreate(true);
      onAutoOpenConsumed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpenCreate]);

  // Search/filter/sort over the CMS pages list. Searches title + slug + status.
  // Type filter dropdown surfaces published/draft. URL params: ?pq, ?ptype, ?psort.
  const pageFilters = useListFilters<CmsPage>({
    items: pages,
    paramPrefix: "p",
    defaultSort: "manual",
    searchableText: (p) => `${p.title} ${p.slug} ${p.status}`.toLowerCase(),
    categoryOf: (p) => p.status,
    alphaKey: (p) => p.title.toLowerCase(),
    // "Last Edited" is the natural sort axis for a CMS page table —
    // editors usually want to find the page they touched most recently.
    updatedKey: (p) => p.updated_at || p.created_at,
  });
  const filteredPages = pageFilters.filteredItems;

  const load = useCallback(async () => {
    // Every page at once: folders need the whole list, and it is small.
    const { data } = await fetchAllPages((n, size) => fetchAllCmsPages(n, size));
    const all = ((data as unknown) as CmsPage[]) || [];
    const isGuide = (p: CmsPage) => p.slug === "guides" || p.slug.startsWith("guides/");
    setPages(all.filter((p) => !isGuide(p)));
    setGuideCount(all.filter((p) => p.slug.startsWith("guides/")).length);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadBlogPage(); loadWorkPage(); loadErrorPages(); loadHome(); loadFolders(); }, []);

  const loadFolders = async () => {
    const { data } = await fetchSection(PAGE_FOLDERS_KEY);
    setFolders(readFolders(data?.content));
  };

  /** Save folders straight away: they are admin-only, nothing to publish. */
  const saveFolders = (next: PageFoldersData, message: string) => {
    const before = folders;
    setFolders(next);
    return runDbAction({
      action: () => publishSection(PAGE_FOLDERS_KEY, next as unknown as Record<string, unknown>),
      successMessage: message,
      errorMessage: "Folders not saved",
      onError: () => setFolders(before),
    });
  };

  const toggleFolder = (id: string) => {
    setClosed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      try { localStorage.setItem("admin.pages.closedFolders", JSON.stringify([...next])); } catch { /* private mode */ }
      return next;
    });
  };

  const addFolder = (name: string, thenMove?: string) => {
    const clean = name.trim();
    if (!clean) return;
    const id = newFolderId();
    let next: PageFoldersData = { ...folders, folders: [...folders.folders, { id, name: clean }] };
    if (thenMove) next = movePage(next, thenMove, id);
    setNewFolder(null);
    setMoving(null);
    return saveFolders(next, thenMove ? `Moved to ${clean}` : "Folder added");
  };

  const loadHome = async () => {
    const { data } = await supabase.from("site_content").select("content, draft_content").eq("section_key", "page_rows").maybeSingle();
    if (data) setHomeChanges(data.draft_content != null && JSON.stringify(data.draft_content) !== JSON.stringify(data.content));
  };

  const loadWorkPage = async () => {
    const [{ data }, { data: pieces }] = await Promise.all([fetchSection(WORK_PAGE_KEY), fetchPublishedWorkItems()]);
    if (data?.content) {
      setWorkLive(readWorkPage(data.content));
      setWorkContent(readWorkPage(data.draft_content ?? data.content));
    }
    setWorkOptions(
      (Array.isArray(pieces) ? (pieces as { slug?: string; title?: string }[]) : [])
        .filter((p) => typeof p.slug === "string" && p.slug)
        .map((p) => ({ label: p.title || (p.slug as string), value: p.slug as string })),
    );
  };

  /** Edits save to the draft; /work changes only on Publish (US11). */
  const saveWorkPage = (updates: Partial<WorkPageContent>) => {
    const next = { ...workContent, ...updates };
    setWorkContent(next);
    return runDbAction({
      action: () => saveDraft(WORK_PAGE_KEY, next),
      successMessage: "Draft saved",
      errorMessage: "Save failed",
    });
  };

  const publishWorkPage = async () => {
    setWorkPublishing(true);
    await runDbAction({
      action: () => publishSection(WORK_PAGE_KEY, workContent),
      successMessage: "Published",
      errorMessage: "Publish failed",
      onSuccess: () => {
        setWorkLive(workContent);
        notifyIndexNow(["/work/"]);
      },
    });
    setWorkPublishing(false);
  };
  const workChanges = JSON.stringify(workContent) !== JSON.stringify(workLive);

  const loadBlogPage = async () => {
    const { data } = await fetchSection("blog_page");
    if (data?.content) {
      const c = data.content as any;
      setBlogContent({
        rows_above: c.rows_above || [],
        rows_below: c.rows_below || [],
        header_label: c.header_label ?? "The blog",
        header_title: c.header_title || "Blog",
        header_subtitle: c.header_subtitle || "Articles, updates and ideas.",
        meta_title: c.meta_title || "",
        meta_description: c.meta_description || "",
      });
    }
  };

  /**
   * Load editable copy for the 404 + global error pages. We merge over
   * the hardcoded defaults so newly-added fields auto-populate on first
   * render, and so the editor never shows undefined inputs.
   */
  const loadErrorPages = async () => {
    const [{ data: e404 }, { data: eBoundary }] = await Promise.all([
      fetchSection(ERROR_404_KEY),
      fetchSection(ERROR_BOUNDARY_KEY),
    ]);
    if (e404?.content) setError404({ ...ERROR_404_DEFAULTS, ...(e404.content as Error404Content) });
    if (eBoundary?.content) setErrorBoundary({ ...ERROR_BOUNDARY_DEFAULTS, ...(eBoundary.content as ErrorBoundaryContent) });
  };

  const saveBlogPage = (updates: Partial<typeof blogContent>) => {
    const next = { ...blogContent, ...updates };
    setBlogContent(next);
    return runDbAction({
      action: () => publishSection("blog_page", next),
      successMessage: "Saved",
      errorMessage: "Save failed",
    });
  };

  /** Persist 404 copy. Field components save on blur, so this is debounced naturally. */
  const saveError404 = (updates: Partial<Error404Content>) => {
    const next = { ...error404, ...updates };
    setError404(next);
    return runDbAction({
      action: () => publishSection(ERROR_404_KEY, next),
      successMessage: "Saved",
      errorMessage: "Save failed",
    });
  };

  const saveErrorBoundary = (updates: Partial<ErrorBoundaryContent>) => {
    const next = { ...errorBoundary, ...updates };
    setErrorBoundary(next);
    return runDbAction({
      action: () => publishSection(ERROR_BOUNDARY_KEY, next),
      successMessage: "Saved",
      errorMessage: "Save failed",
    });
  };

  const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  const createPage = async () => {
    if (!newTitle.trim()) { toast.error("Title required"); return; }
    const slug = newSlug.trim() || slugify(newTitle);

    if (RESERVED_SLUGS.includes(slug)) {
      toast.error(`"${slug}" is a reserved system route. Choose a different slug.`);
      return;
    }

    const result = await runDbAction({
      action: () => createCmsPage(newTitle.trim(), slug),
      setLoading: setIsCreatingPage,
      successMessage: "Page created",
    });

    if (result !== null) {
      setNewTitle("");
      setNewSlug("");
      setShowCreate(false);
      load();
    }
  };

  /**
   * Optimistic delete: remove from the list immediately and roll back if
   * the server says no. This makes deletes feel instant on a slow network.
   * See db-helpers.ts header for the pattern.
   */
  const deletePage = (id: string) => {
    if (!confirm("Delete this page? Visitors get a redirect to the home page.")) return;
    // Redirects manager — capture the slug before the row is gone so a
    // published page's old URL redirects home instead of 404ing.
    const target = pages.find((p) => p.id === id);
    return runOptimisticAction({
      snapshot: () => pages,
      applyOptimistic: () => {
        setPages((p) => p.filter((x) => x.id !== id));
      },
      rollback: (prev) => {
        setPages(prev);
      },
      action: async () => {
        const result = await deleteCmsPage(id);
        if (!result.error && target?.status === "published" && target.slug) {
          createRedirect(`/${target.slug}`, "/", "auto");
        }
        return result;
      },
      successMessage: "Deleted",
    });
  };

  /**
   * Duplicate a page (US 3.2). Server-side helper handles the slug
   * collision logic — we just toast and reload. We deliberately do NOT
   * jump the user into the new page's editor: the table view is the
   * mental model here, and surprising context switches break flow.
   */
  const duplicatePage = async (id: string) => {
    const result = await runDbAction({
      action: () => duplicateCmsPage(id),
      successMessage: "Page duplicated",
      errorMessage: "Could not duplicate page",
    });
    if (result !== null) load();
  };

  const previewPage = (page: CmsPage) => {
    window.open(`${cmsPagePath(page.slug)}?preview=draft`, "_blank");
  };

  const togglePublish = async (page: CmsPage) => {
    const newStatus = page.status === "published" ? "draft" : "published";
    const result = await runDbAction({
      action: () => togglePublishCmsPage(page.id, newStatus),
      successMessage: newStatus === "published" ? "Published!" : "Unpublished",
    });
    if (result !== null) load();
  };

  const renamePage = async () => {
    if (!renaming) return;
    // Keep a section path (services/pay-transparency): tidy each part, not the slash.
    const slug = (renaming.slug || slugify(renaming.title)).split("/").map(slugify).filter(Boolean).join("/");
    if (!renaming.title.trim()) { toast.error("Title required"); return; }
    if (RESERVED_SLUGS.includes(slug)) { toast.error(`"${slug}" is a reserved address.`); return; }
    const old = pages.find((p) => p.id === renaming.id);
    const result = await runDbAction({
      action: () => renameCmsPage(renaming.id, renaming.title.trim(), slug),
      successMessage: "Renamed",
      errorMessage: "Could not rename",
    });
    if (result !== null) {
      if (old && old.status === "published" && old.slug !== slug) createRedirect(`/${old.slug}`, `/${slug}`, "auto");
      setRenaming(null);
      load();
    }
  };

  if (loading) return <ListSkeleton rows={3} rowHeight="h-14" />;

  /**
   * ────────────────────────────────────────────────────────────────
   * ERROR PAGE EDITORS
   * ────────────────────────────────────────────────────────────────
   * Inline editors for the 404 + global error fallback copy. Each
   * <Field> auto-saves on blur via the saveError404/saveErrorBoundary
   * helpers above (which write to `site_content` and toast).
   *
   * To add a new editable string:
   *   1. Extend the corresponding interface (Error404Content / ErrorBoundaryContent).
   *   2. Add it to the matching DEFAULTS object with a sensible value.
   *   3. Add a <Field> below.
   *   4. Read it in NotFound.tsx or error-boundary.tsx via useSiteContent().
   */
  if (editingError === "404") {
    return (
      <div className="space-y-4">
        <button
          onClick={() => setEditingError(null)}
          className="font-body text-xs uppercase tracking-wider hover:opacity-70"
          style={{ color: "hsl(var(--primary))" }}>
          ← Back to Pages
        </button>
        <h2 className="font-display text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
          404 / Not Found Page
          <span className="font-body text-xs font-normal ml-2" style={{ color: "hsl(var(--muted-foreground))" }}>system</span>
        </h2>
        <p className="font-body text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          Shown to visitors who land on a URL that doesn't exist. Light theme — kept visually neutral on purpose.
        </p>
        <div className="space-y-3">
          <Field label="Headline" value={error404.headline} onChange={(v) => saveError404({ headline: v })} />
          <Field label="Subhead" value={error404.subhead} onChange={(v) => saveError404({ subhead: v })} />
          <Field label="Button text" value={error404.cta_label} onChange={(v) => saveError404({ cta_label: v })} />
        </div>
        <a
          href="/__force-404-preview"
          target="_blank"
          className="inline-flex items-center gap-1.5 font-body text-xs uppercase tracking-wider px-4 py-2 rounded-md hover:opacity-80"
          style={{ border: "1px solid hsl(var(--primary) / 0.4)", color: "hsl(var(--primary))" }}>
          <Eye size={13} /> Preview live 404
        </a>
      </div>
    );
  }

  if (editingError === "boundary") {
    return (
      <div className="space-y-4">
        <button
          onClick={() => setEditingError(null)}
          className="font-body text-xs uppercase tracking-wider hover:opacity-70"
          style={{ color: "hsl(var(--primary))" }}>
          ← Back to Pages
        </button>
        <h2 className="font-display text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
          Error / "Something went wrong" Page
          <span className="font-body text-xs font-normal ml-2" style={{ color: "hsl(var(--muted-foreground))" }}>system</span>
        </h2>
        <p className="font-body text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          Shown when a page or section crashes unexpectedly. The first 4 fields drive the full-page fallback; the last 2 drive the inline per-row fallback.
        </p>
        <div className="space-y-3">
          <Field label="Headline" value={errorBoundary.headline} onChange={(v) => saveErrorBoundary({ headline: v })} />
          <Field label="Body" value={errorBoundary.body} onChange={(v) => saveErrorBoundary({ body: v })} />
          <Field label="Retry button label" value={errorBoundary.retry_label} onChange={(v) => saveErrorBoundary({ retry_label: v })} />
          <Field label="Home button label" value={errorBoundary.home_label} onChange={(v) => saveErrorBoundary({ home_label: v })} />
          <Field label="Technical details toggle label" value={errorBoundary.technical_details_label} onChange={(v) => saveErrorBoundary({ technical_details_label: v })} />
          <Field label="Inline row fallback label" value={errorBoundary.row_fallback_label} onChange={(v) => saveErrorBoundary({ row_fallback_label: v })} />
          <Field label="Inline row retry label" value={errorBoundary.row_fallback_retry_label} onChange={(v) => saveErrorBoundary({ row_fallback_retry_label: v })} />
        </div>
      </div>
    );
  }


  if (editingWork) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => setEditingWork(false)}
          className="font-body text-xs uppercase tracking-wider hover:opacity-70"
          style={{ color: "hsl(var(--primary))" }}>
          ← Back to Pages
        </button>
        <h2 className="font-display text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
          Work
          <span className="font-body text-xs font-normal ml-2" style={{ color: "hsl(var(--muted-foreground))" }}>/work</span>
        </h2>
        <p className="font-body text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
          The cards come from the pieces under Work in the menu on the left. Here you edit the page around them.
        </p>
        <div className="flex items-center gap-3 flex-wrap">
          <span className={`admin-st ${workChanges ? "changes" : "live"}`}>{workChanges ? "Unpublished changes" : "Live"}</span>
          <SpinnerButton type="button" className="admin-btn primary" isLoading={workPublishing} loadingLabel="Publishing…" disabled={!workChanges} onClick={publishWorkPage}>
            Publish
          </SpinnerButton>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Small label above the title" value={workContent.header_label} onChange={(v) => saveWorkPage({ header_label: v })} />
          <Field label="Header Title" value={workContent.header_title} onChange={(v) => saveWorkPage({ header_title: v })} />
        </div>
        <TextArea label="Header Subtitle" value={workContent.header_subtitle} onChange={(v) => saveWorkPage({ header_subtitle: v })} />
        <TextArea
          label="Plain answer (shown in the footer under In plain words)"
          value={workContent.answer}
          onChange={(v) => saveWorkPage({ answer: v })}
        />

        <SeoFields
          metaTitle={workContent.meta_title}
          metaDescription={workContent.meta_description}
          onTitleChange={(v) => saveWorkPage({ meta_title: v })}
          onDescriptionChange={(v) => saveWorkPage({ meta_description: v })}
        />

        <SectionBox label="Top three (scrolls by itself under the title)">
          <Field label="Small label above them" value={workContent.featured_label} onChange={(v) => saveWorkPage({ featured_label: v })} />
          <div className="grid grid-cols-3 gap-3 mt-3">
            {Array.from({ length: FEATURED_MAX }, (_, slot) => (
              <SelectField
                key={slot}
                label={`Piece ${slot + 1}`}
                value={workContent.featured_slugs[slot] ?? ""}
                options={[{ label: "None", value: "" }, ...workOptions]}
                onChange={(v) => {
                  const next = [...workContent.featured_slugs];
                  next[slot] = v;
                  saveWorkPage({ featured_slugs: [...new Set(next.filter(Boolean))].slice(0, FEATURED_MAX) });
                }}
              />
            ))}
          </div>
        </SectionBox>

        <SectionBox label="Rows above the work cards">
          <RowsManager rows={workContent.rows_above} onChange={(rows) => saveWorkPage({ rows_above: rows })} />
        </SectionBox>

        <div className="p-4 rounded-lg border-2 border-dashed text-center" style={{ borderColor: "hsl(var(--border))", color: "hsl(var(--muted-foreground))" }}>
          <span className="font-body text-xs uppercase tracking-wider">⬇ Work cards and filters (from the published pieces) ⬇</span>
        </div>

        <SectionBox label="Rows below the work cards">
          <RowsManager rows={workContent.rows_below} onChange={(rows) => saveWorkPage({ rows_below: rows })} />
        </SectionBox>
      </div>
    );
  }

  if (editingBlog) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => setEditingBlog(false)}
          className="font-body text-xs uppercase tracking-wider hover:opacity-70"
          style={{ color: "hsl(var(--primary))" }}>
          ← Back to Pages
        </button>
        <h2 className="font-display text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
          Blog Page
          <span className="font-body text-xs font-normal ml-2" style={{ color: "hsl(var(--muted-foreground))" }}>/blog</span>
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Small label above the title" value={blogContent.header_label} onChange={(v) => saveBlogPage({ header_label: v })} />
          <Field label="Header Title" value={blogContent.header_title} onChange={(v) => saveBlogPage({ header_title: v })} />
          <Field label="Header Subtitle" value={blogContent.header_subtitle} onChange={(v) => saveBlogPage({ header_subtitle: v })} />
        </div>

        <SeoFields
          metaTitle={blogContent.meta_title}
          metaDescription={blogContent.meta_description}
          onTitleChange={(v) => saveBlogPage({ meta_title: v })}
          onDescriptionChange={(v) => saveBlogPage({ meta_description: v })}
        />

        <SectionBox label="Rows above the post list">
          <RowsManager rows={blogContent.rows_above} onChange={(rows) => saveBlogPage({ rows_above: rows })} />
        </SectionBox>

        <div className="p-4 rounded-lg border-2 border-dashed text-center" style={{ borderColor: "hsl(var(--border))", color: "hsl(var(--muted-foreground))" }}>
          <span className="font-body text-xs uppercase tracking-wider">⬇ Blog Posts Listing (auto-generated) ⬇</span>
        </div>

        <SectionBox label="Rows below the post list">
          <RowsManager rows={blogContent.rows_below} onChange={(rows) => saveBlogPage({ rows_below: rows })} />
        </SectionBox>
      </div>
    );
  }

  const status = (p: CmsPage) => {
    const st = contentState(p.status, p.publish_at);
    const changes = st === "live" && hasUnpublishedChanges(p as never);
    return changes ? { cls: "changes", label: "Unpublished changes" } : { cls: st, label: STATE_LABEL[st] };
  };
  const when = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const blocks = (p: CmsPage) => (Array.isArray(p.page_rows) ? p.page_rows.length : 0);

  /** One page's row (or its rename / move form). */
  const renderPage = (page: CmsPage, inFolder: boolean) => {
            const st = status(page);
            const live = page.status === "published";
            if (moving === page.id) {
              return (
                <tr key={page.id}>
                  <td colSpan={6}>
                    <div className="flex items-end gap-2 flex-wrap">
                      <div style={{ flex: "0 1 360px" }}>
                        <label className="font-body text-[11px] block mb-1" style={{ color: "hsl(var(--muted-foreground))" }}>Move "{page.title}" to</label>
                        {newFolder !== null ? (
                          <input
                            className="admin-input"
                            placeholder="New folder name"
                            value={newFolder}
                            onChange={(e) => setNewFolder(e.target.value)}
                            onKeyDown={(e) => { if (e.key === "Enter") void addFolder(newFolder, page.id); }}
                            autoFocus
                          />
                        ) : (
                          <select
                            className="admin-input"
                            value={folders.assign[page.id] ?? ""}
                            onChange={(e) => {
                              if (e.target.value === "__new") { setNewFolder(""); return; }
                              const target = folders.folders.find((f) => f.id === e.target.value);
                              void saveFolders(movePage(folders, page.id, e.target.value), target ? `Moved to ${target.name}` : "Taken out of the folder");
                              setMoving(null);
                            }}
                            autoFocus
                          >
                            <option value="">No folder</option>
                            {folders.folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                            <option value="__new">New folder…</option>
                          </select>
                        )}
                      </div>
                      {newFolder !== null && (
                        <button type="button" className="admin-btn primary" disabled={!newFolder.trim()} onClick={() => addFolder(newFolder, page.id)}>Make folder and move</button>
                      )}
                      <button type="button" className="admin-btn" onClick={() => { setMoving(null); setNewFolder(null); }}>Cancel</button>
                    </div>
                  </td>
                </tr>
              );
            }
            if (renaming?.id === page.id) {
              return (
                <tr key={page.id}>
                  <td colSpan={6}>
                    <div className="flex items-end gap-2 flex-wrap">
                      <div style={{ flex: "1 1 200px" }}>
                        <label className="font-body text-[11px] block mb-1" style={{ color: "hsl(var(--muted-foreground))" }}>Title</label>
                        <input className="admin-input" value={renaming.title} onChange={(e) => setRenaming({ ...renaming, title: e.target.value })} autoFocus />
                      </div>
                      <div style={{ flex: "1 1 200px" }}>
                        <label className="font-body text-[11px] block mb-1" style={{ color: "hsl(var(--muted-foreground))" }}>Address</label>
                        <input className="admin-input" value={renaming.slug} onChange={(e) => setRenaming({ ...renaming, slug: e.target.value.split("/").map(slugify).join("/") })} />
                      </div>
                      <button type="button" className="admin-btn primary" onClick={renamePage}>Save</button>
                      <button type="button" className="admin-btn" onClick={() => setRenaming(null)}>Cancel</button>
                    </div>
                    {live && <p className="admin-sub" style={{ marginTop: 6 }}>Changing the address of a live page adds a redirect from the old one.</p>}
                  </td>
                </tr>
              );
            }
            return (
              <tr key={page.id}>
                <td className="n" style={inFolder ? { paddingLeft: 36 } : undefined}>{page.title}</td>
                <td className="m addr"><code>{cmsPagePath(page.slug)}</code></td>
                <td className="r">{blocks(page)}</td>
                <td><span className={`admin-st ${st.cls}`}>{st.label}</span></td>
                <td className="m">{when(page.updated_at || page.created_at)}</td>
                <td className="act">
                  <button
                    type="button"
                    className="admin-link"
                    onClick={() => onEditPage?.({ id: page.id, slug: page.slug, title: page.title })}
                  >
                    Edit
                  </button>
                  <ActionMenu
                    label={`Actions for ${page.title}`}
                    items={[
                      { key: "edit", label: "Edit", onSelect: () => onEditPage?.({ id: page.id, slug: page.slug, title: page.title }) },
                      { key: "view", label: live ? "View live" : "Preview", onSelect: () => (live ? window.open(cmsPagePath(page.slug), "_blank", "noopener,noreferrer") : previewPage(page)) },
                      { key: "dup", label: "Duplicate", onSelect: () => duplicatePage(page.id) },
                      MENU_DIVIDER,
                      { key: "pub", label: live ? "Take offline" : "Publish", onSelect: () => togglePublish(page) },
                      { key: "rename", label: "Rename / change address", onSelect: () => setRenaming({ id: page.id, title: page.title, slug: page.slug }) },
                      { key: "move", label: "Move to folder", onSelect: () => { setNewFolder(null); setMoving(page.id); } },
                      MENU_DIVIDER,
                      { key: "del", label: "Delete", danger: true, onSelect: () => deletePage(page.id) },
                    ]}
                  />
                </td>
              </tr>
            );
            };

  const searching = pageFilters.state.searchInput.trim().length > 0;
  const grouped = groupPages(filteredPages, folders);

  /** A folder: a header row you can open and close, then its pages. */
  const renderFolder = (g: FolderGroup<CmsPage>) => {
    const open = !closed.has(g.id);
    const Chevron = open ? ChevronDown : ChevronRight;
    const renamingThis = renamingFolder?.id === g.id;
    return (
      <tbody key={g.id} className="admin-folder">
        <tr className="admin-folder-head">
          <td colSpan={5} className="n">
            {renamingThis ? (
              <span className="flex items-center gap-2">
                <input
                  className="admin-input"
                  style={{ maxWidth: 260 }}
                  value={renamingFolder.name}
                  onChange={(e) => setRenamingFolder({ id: g.id, name: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && renamingFolder.name.trim()) {
                      void saveFolders({ ...folders, folders: folders.folders.map((f) => (f.id === g.id ? { ...f, name: renamingFolder.name.trim() } : f)) }, "Folder renamed");
                      setRenamingFolder(null);
                    }
                    if (e.key === "Escape") setRenamingFolder(null);
                  }}
                  aria-label="Folder name"
                  autoFocus
                />
                <button type="button" className="admin-btn primary" disabled={!renamingFolder.name.trim()} onClick={() => {
                  void saveFolders({ ...folders, folders: folders.folders.map((f) => (f.id === g.id ? { ...f, name: renamingFolder.name.trim() } : f)) }, "Folder renamed");
                  setRenamingFolder(null);
                }}>Save</button>
                <button type="button" className="admin-btn" onClick={() => setRenamingFolder(null)}>Cancel</button>
              </span>
            ) : (
              <button type="button" className="admin-folder-toggle" aria-expanded={open} onClick={() => toggleFolder(g.id)}>
                <Chevron size={14} aria-hidden />
                <Folder size={14} aria-hidden />
                <span>{g.name}</span>
                <span className="admin-sub">{g.pages.length} page{g.pages.length === 1 ? "" : "s"}{g.auto ? " · filed by address" : ""}</span>
              </button>
            )}
          </td>
          <td className="act">
            {!g.auto && !renamingThis && (
              <ActionMenu
                label={`Actions for folder ${g.name}`}
                items={[
                  { key: "rename", label: "Rename folder", onSelect: () => setRenamingFolder({ id: g.id, name: g.name }) },
                  { key: "del", label: "Remove folder (pages stay)", danger: true, onSelect: () => saveFolders(removeFolder(folders, g.id), "Folder removed. Its pages are back in the main list.") },
                ]}
              />
            )}
          </td>
        </tr>
        {open && g.pages.map((p) => renderPage(p, true))}
        {open && g.pages.length === 0 && (
          <tr><td colSpan={6} className="admin-sub" style={{ paddingLeft: 36 }}>Empty. Use "Move to folder" on a page to file it here.</td></tr>
        )}
      </tbody>
    );
  };

  return (
    <div className="admin-page space-y-4">
      <div className="admin-page-head">
        <h2 className="admin-h2">Pages</h2>
        <div className="admin-grow" />
        {pages.length > 1 && (
          <input
            className="admin-search"
            placeholder="Filter pages"
            value={pageFilters.state.searchInput}
            onChange={(e) => pageFilters.state.setSearchInput(e.target.value)}
            aria-label="Filter pages"
          />
        )}
        <button type="button" onClick={() => { setMoving(null); setNewFolder(newFolder === null ? "" : null); }} className="admin-btn">
          <FolderPlus size={13} aria-hidden /> New folder
        </button>
        <button type="button" onClick={() => setShowCreate(!showCreate)} className="admin-btn primary">New page</button>
      </div>

      {newFolder !== null && moving === null && (
        <div className="admin-panel flex items-end gap-2 flex-wrap" style={{ padding: 12 }}>
          <div style={{ flex: "1 1 240px" }}>
            <label className="font-body text-[11px] block mb-1" style={{ color: "hsl(var(--muted-foreground))" }}>Folder name</label>
            <input className="admin-input" value={newFolder} placeholder="e.g. Landing pages" onChange={(e) => setNewFolder(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") void addFolder(newFolder); }} autoFocus />
          </div>
          <button type="button" className="admin-btn primary" disabled={!newFolder.trim()} onClick={() => addFolder(newFolder)}>Add folder</button>
          <button type="button" className="admin-btn" onClick={() => setNewFolder(null)}>Cancel</button>
          <p className="admin-sub w-full">Folders only tidy this list. They never change a page's address or anything visitors see.</p>
        </div>
      )}

      {showCreate && (
        <div className="admin-panel" style={{ padding: 12 }}>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-body text-[11px] block mb-1" style={{ color: "hsl(var(--muted-foreground))" }}>Title</label>
              <input
                value={newTitle}
                onChange={(e) => { setNewTitle(e.target.value); if (!newSlug) setNewSlug(slugify(e.target.value)); }}
                placeholder="About Us"
                className="admin-input"
              />
            </div>
            <div>
              <label className="font-body text-[11px] block mb-1" style={{ color: "hsl(var(--muted-foreground))" }}>Address</label>
              <input value={newSlug} onChange={(e) => setNewSlug(slugify(e.target.value))} placeholder="about-us" className="admin-input" />
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <SpinnerButton onClick={createPage} isLoading={isCreatingPage} className="admin-btn primary">Create</SpinnerButton>
            <button type="button" onClick={() => { setShowCreate(false); setNewTitle(""); setNewSlug(""); }} className="admin-btn">Cancel</button>
          </div>
        </div>
      )}

      <table className="admin-table">
        <thead>
          <tr><th>Page</th><th>Address</th><th className="r">Blocks</th><th>Status</th><th>Updated</th><th className="act"></th></tr>
        </thead>
        <tbody>
          {/* Home is a page like any other; it just lives in a different table. */}
          <tr>
            <td className="n">Home<span className="admin-tag">home</span></td>
            <td className="m addr"><code>/</code></td>
            <td className="r">—</td>
            <td><span className={`admin-st ${homeChanges ? "changes" : "live"}`}>{homeChanges ? "Unpublished changes" : "Live"}</span></td>
            <td className="m">—</td>
            <td className="act">
              <button type="button" className="admin-link" onClick={() => onEditPage?.(null)}>Edit</button>
              <ActionMenu
                label="Actions for Home"
                items={[
                  { key: "edit", label: "Edit", onSelect: () => onEditPage?.(null) },
                  { key: "view", label: "View live", onSelect: () => window.open("/", "_blank") },
                ]}
              />
            </td>
          </tr>
          {/* The Work index is built from the work items; its own words are edited here. */}
          <tr>
            <td className="n">Work<span className="admin-tag">portfolio</span></td>
            <td className="m addr"><code>/work</code></td>
            <td className="r">{workContent.rows_above.length + workContent.rows_below.length || "—"}</td>
            <td><span className="admin-st live">Live</span></td>
            <td className="m">—</td>
            <td className="act">
              <button type="button" className="admin-link" onClick={() => setEditingWork(true)}>Edit</button>
              <ActionMenu
                label="Actions for Work"
                items={[
                  { key: "edit", label: "Edit", onSelect: () => setEditingWork(true) },
                  { key: "view", label: "View live", onSelect: () => window.open("/work/", "_blank", "noopener,noreferrer") },
                ]}
              />
            </td>
          </tr>
          {/* Guides have their own screen, with a fill-in form for each guide. */}
          {guideCount > 0 && (
            <tr>
              <td className="n">Guides<span className="admin-tag">{guideCount} guides</span></td>
              <td className="m addr"><code>/guides/</code></td>
              <td className="r">—</td>
              <td className="m" colSpan={2}>Edited under Guides in the menu</td>
              <td className="act"><Link className="admin-link" to="/admin/guides">Open Guides</Link></td>
            </tr>
          )}
        </tbody>
        {searching
          ? <tbody>{filteredPages.map((p) => renderPage(p, false))}</tbody>
          : (
            <>
              {grouped.groups.map((g) => renderFolder(g))}
              <tbody>{grouped.loose.map((p) => renderPage(p, false))}</tbody>
            </>
          )}
      </table>
      {pages.length > 0 && filteredPages.length === 0 && (
        <p className="admin-sub">No pages match your filter.</p>
      )}
      {pages.length === 0 && (
        <p className="admin-sub">No pages besides Home yet. Create one above.</p>
      )}

      {/* System pages: not built from blocks, so they keep their own small editors. */}
      <details className="admin-details">
        <summary>System pages: blog index, 404, error fallback</summary>
        <table className="admin-table" style={{ marginTop: 6 }}>
          <tbody>
            <tr>
              <td className="n">Blog index</td>
              <td className="m addr"><code>/blog</code></td>
              <td className="m">Header, search description, rows above and below the post list</td>
              <td className="act">
                <button type="button" className="admin-link" onClick={() => setEditingBlog(true)}>Edit</button>
                <a href="/blog" target="_blank" rel="noreferrer" className="admin-btn ghost icon" title="View live"><Eye size={13} /></a>
              </td>
            </tr>
            <tr>
              <td className="n">Not found (404)</td>
              <td className="m addr">any unknown address</td>
              <td className="m">Headline, subhead, button</td>
              <td className="act"><button type="button" className="admin-link" onClick={() => setEditingError("404")}>Edit</button></td>
            </tr>
            <tr>
              <td className="n">Something went wrong</td>
              <td className="m addr">error fallback</td>
              <td className="m">Headline, body, button labels</td>
              <td className="act"><button type="button" className="admin-link" onClick={() => setEditingError("boundary")}>Edit</button></td>
            </tr>
          </tbody>
        </table>
      </details>
    </div>
  );
};

export default PagesManager;
