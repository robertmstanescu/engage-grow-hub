import { useParams, useSearchParams } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/features/site/Navbar";
import Footer from "@/features/site/Footer";
import { RowsRenderer } from "@/features/site/rows/PageRows";
import { rowsProvideHeading, extractFaqItems } from "@/features/site/rows/PrimaryHeadingContext";
import type { BreadcrumbEntry } from "@/features/site/PageBreadcrumbs";
import { findWidgetsByType } from "@/lib/rowWidgets";
import { splitDocumentHeader } from "@/features/site/documentHeader";
import { splitIndexHeader } from "@/features/site/indexHeaderRow";
import IndexHeader from "@/features/site/IndexHeader";
import { sanitizeHtml } from "@/services/sanitize";
import { cmsPagePath, isGuideSlug } from "@/lib/cmsPagePath";
import { normalizeRowsToV3 } from "@/lib/migrations/rowMigrations";
import type { PageRow } from "@/types/rows";
import NotFound from "./NotFound";
import usePageMeta from "@/hooks/usePageMeta";
import { readLivePreviewState, subscribeLivePreview } from "@/services/livePreview";

/* ════════════════════════════════════════════════════════════════════
 * CmsPage — public renderer for `cms_pages` records.
 *
 * US 2.2 — All row rendering now flows through the shared
 * `RowsRenderer` component (which normalizes any v1/v2 payload to v3 at
 * its entry point). This removes the parallel V1-only switch that used
 * to live here, leaving exactly ONE rendering engine for the entire
 * site (homepage, CMS pages, blog posts).
 * ──────────────────────────────────────────────────────────────────── */

const SYSTEM_ROUTES = ["blog", "admin", "unsubscribe", "api", "auth", "login", "signup", "p"];

/**
 * Public URL path for a CMS page slug — mirrors `cmsPagePath()` in
 * scripts/prerender-seo.mjs exactly (namespaced `services/...` slugs
 * live at the site root, everything else canonically lives under
 * `/p/`). CmsPage itself is
 * mounted at THREE route patterns (/services/:slug, /p/:slug, bare
 * /:slug) that can all resolve to the same row for a flat slug like
 * "about-us" — without a shared canonical target, each would
 * self-canonicalize to whatever URL happened to match, i.e. three
 * "canonical" URLs for one piece of content. This is what every route
 * passes to usePageMeta's `canonicalPath` so they all agree on one.
 */

/**
 * `prefix` lets a nested route (e.g. `/services/:slug`) resolve against a
 * namespaced CMS slug such as `services/internal-communications`, while
 * the flat `/:slug` route keeps working unchanged.
 */
const CmsPage = ({ prefix = "" }: { prefix?: string }) => {
  const params = useParams<{ slug: string }>();
  const slug = params.slug ? `${prefix}${params.slug}` : undefined;
  const [searchParams] = useSearchParams();
  const isPreview = searchParams.get("preview") === "draft";
  const [page, setPage] = useState<any>(null);
  const [livePreviewPage, setLivePreviewPage] = useState<{ rows: PageRow[]; meta_title?: string; meta_description?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const isServicePage = Boolean(slug && (slug === "services" || slug.startsWith("services/")) && slug !== "services");

  const rows: PageRow[] = livePreviewPage?.rows || (isPreview && page?.draft_page_rows ? page.draft_page_rows : (page?.page_rows || []));
  const faqItems = extractFaqItems(normalizeRowsToV3(rows) as any);
  /* The hero's plain answer doubles as the search description and the
     Service schema description when the page has none of its own. */
  const heroAnswer = ((findWidgetsByType(normalizeRowsToV3(rows) as never, "hero")[0]?.data as { answer?: string } | undefined)?.answer || "").trim() || undefined;
  const pageTitle: string = page?.title || livePreviewPage?.meta_title || "";

  const breadcrumbTrail: BreadcrumbEntry[] = !pageTitle
    ? []
    : isServicePage
      ? [{ name: "Home", path: "/" }, { name: "Services", path: "/services/" }, { name: pageTitle }]
      : isGuideSlug(slug)
        ? [{ name: "Home", path: "/" }, { name: "Guides", path: "/guides/" }, { name: pageTitle }]
        : slug === "services"
          ? [{ name: "Home", path: "/" }, { name: "Services" }]
          : [{ name: "Home", path: "/" }, { name: pageTitle }];

  usePageMeta({
    title: livePreviewPage?.meta_title || page?.meta_title || page?.title || undefined,
    description: livePreviewPage?.meta_description || page?.meta_description || heroAnswer,
    canonicalPath: slug ? cmsPagePath(slug) : undefined,
    serviceSchema:
      isServicePage && page?.title
        ? { name: page.title, description: heroAnswer || page?.meta_description || undefined }
        : undefined,
    faqSchema: faqItems.length > 0 ? faqItems : undefined,
    breadcrumbs: breadcrumbTrail.length > 0 ? breadcrumbTrail : undefined,
  });

  useEffect(() => {
    if (!slug || !isPreview) { setLivePreviewPage(null); return; }

    const syncPreview = (state = readLivePreviewState()) => {
      const draft = state.cmsPages[slug];
      setLivePreviewPage(draft ? { rows: draft.rows || [], meta_title: draft.meta_title, meta_description: draft.meta_description } : null);
    };

    syncPreview();
    return subscribeLivePreview(syncPreview);
  }, [slug, isPreview]);

  useEffect(() => {
    if (!slug || SYSTEM_ROUTES.includes(slug)) { setNotFound(true); setLoading(false); return; }
    const load = async () => {
      // `draft_page_rows` is only readable by signed-in admins (anon column
      // access is revoked), so we only ask for it in preview mode.
      const columns = [
        "id", "slug", "title", "template_type", "page_rows", "status",
        "meta_title", "meta_description", "og_image", "ai_summary",
        "created_at", "updated_at",
      ].concat(isPreview ? ["draft_page_rows"] : []).join(", ");
      const { data, error } = await supabase.from("cms_pages").select(columns).eq("slug", slug).maybeSingle();
      if (!data || error) setNotFound(true); else setPage(data);
      setLoading(false);
    };
    load();
  }, [slug, isPreview]);


  if (loading) {
    return (
      <div className="min-h-screen page-shell flex items-center justify-center" style={{ backgroundColor: "hsl(var(--background))" }}>
        <div className="animate-pulse font-body text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>Loading…</div>
      </div>
    );
  }

  if (notFound) return <NotFound />;

  return (
    <CmsPageBody rows={rows}
      heroAnswer={heroAnswer} isPreview={isPreview} pageTitle={pageTitle} breadcrumbTrail={breadcrumbTrail} />
  );
};

const CmsPageBody = ({
  rows,
  isPreview,
  pageTitle,
  breadcrumbTrail, heroAnswer }: {
  rows: PageRow[];
  isPreview: boolean;
  pageTitle: string;
  breadcrumbTrail: BreadcrumbEntry[];
  /** Blog categories that belong to this page; a few posts show before the footer when set. */
  heroAnswer?: string;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  /* Content-only pages (a privacy policy is the classic case) carry no
     titled widget, so nothing can be promoted to <h1>. Print the page
     title as a visually-hidden heading so the document is never
     headless for crawlers and screen readers. */
  const v3Rows = normalizeRowsToV3(rows);
  const needsFallbackHeading =
    Boolean(pageTitle) && !rowsProvideHeading(v3Rows as any);
  /* Document pages (a privacy policy is the classic case) carry no hero:
     give them the redesign's document treatment — the rows sit in one
     glass card on an 820px column. */
  const isDocumentPage =
    rows.length > 0 && findWidgetsByType(v3Rows as never, "hero").length === 0;
  /* Inside the document card the rows themselves go Plain — the glass
     card is the only surface (render-time only; stored rows untouched). */
  /* The document's heading prints above the card (design: Privacy), the
     article inside it. Render-time only; see documentHeader.ts. */
  const split = isDocumentPage
    ? splitDocumentHeader(v3Rows as unknown as PageRow[])
    : { header: null, rows };
  /* An index page (Guides, Blog & guides) can open with the plain Blog
     header instead of the full hero: see indexHeaderRow.ts. */
  const indexSplit = isDocumentPage ? { header: null, rows } : splitIndexHeader(rows);
  const indexHeader = indexSplit.header;
  const docHeader = split.header;
  const documentRows = isDocumentPage
    ? split.rows.map((r) => ({
        ...r,
        bg_color: "",
        layout: { ...(r.layout || {}), surfaceRadius: "none", glass: false, coverImage: "", coverImageAlt: "" },
      }))
    : indexSplit.rows;
  return (
    <div ref={containerRef} className="snap-container page-shell">
      <Navbar />
      {isPreview && (
        <div className="sticky top-0 z-50 px-4 py-2 text-center font-body text-xs uppercase tracking-wider"
          style={{ backgroundColor: "hsl(46 75% 60%)", color: "hsl(260 20% 10%)" }}>
          Draft Preview — This page is not published yet
        </div>
      )}
      {indexHeader && <IndexHeader label={indexHeader.label} title={indexHeader.title} lede={indexHeader.lede} />}
      {needsFallbackHeading && !docHeader && !indexHeader && <h1 className="sr-only">{pageTitle}</h1>}
      <div className={isDocumentPage ? "document-page" : undefined}>
        {docHeader && (
          <header className="document-header">
            {docHeader.eyebrow && <p className="document-eyebrow">{docHeader.eyebrow}</p>}
            <h1 className="document-title">
              {docHeader.titleLines.map((line, i) => (
                <span key={i}>
                  {i > 0 && <br />}
                  <span dangerouslySetInnerHTML={{ __html: sanitizeHtml(line.replace(/^<p>/, "").replace(/<\/p>$/, "")) }} />
                </span>
              ))}
            </h1>
            {docHeader.subtitle && <p className="document-date">{docHeader.subtitle}</p>}
          </header>
        )}
        <div className={isDocumentPage ? "document-card glass" : undefined}>
        {rows.length === 0 ? (
          <>
            <div className="py-32 text-center font-body text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
              This page has no content yet. Add rows in the admin panel.
            </div>
            <Footer breadcrumbTrail={breadcrumbTrail} pageAnswer={heroAnswer} />
          </>
        ) : (
          <RowsRenderer
            rows={documentRows}
            promoteHeading={!indexHeader}
            footerSlot={isDocumentPage ? undefined : (
              <>
                <Footer breadcrumbTrail={breadcrumbTrail} pageAnswer={heroAnswer} />
              </>
            )}
          />
        )}
        </div>
      </div>
      {isDocumentPage && rows.length > 0 && (
        <Footer breadcrumbTrail={breadcrumbTrail} pageAnswer={heroAnswer} />
      )}
    </div>
  );
};

export default CmsPage;
