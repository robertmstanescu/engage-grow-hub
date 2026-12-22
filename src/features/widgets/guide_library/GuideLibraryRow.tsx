/**
 * GuideLibraryRow — the free guides, filtered by service.
 *
 * Same shape as /work and /blog/ (owner, 5 Dec 2026): one glass toolbar
 * with a service dropdown and a count; with no service picked, one
 * scrollable row per service in the site's service order (the shared
 * `Shelf`); with one picked, a plain card grid. The guides come from
 * `cms_pages` when the row renders, so a newly published guide appears
 * without touching this row.
 *
 * With nothing to show the row paints nothing publicly but a note in the
 * builder (a row that renders nothing could never be opened).
 */
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { PageRow } from "@/types/rows";
import { parseContent } from "@/lib/parseContent";
import { supabase } from "@/integrations/supabase/client";
import { RowEyebrow, RowTitle, RowSection } from "@/features/site/rows/typography";
import { useBuilder } from "@/features/admin/builder/BuilderContext";
import Shelf from "@/features/site/shelf/Shelf";
import { PILLAR_NAMES } from "@/features/site/work/workLabels";
import { pillarColorFromKey } from "@/lib/constants/pillarColors";
import { guideLibrarySchema } from "./schema";
import { newestGuides, sortGuides, toGuideCard, type GuideCardData, type GuideOrder } from "./guideRecords";
import FeaturedBand from "@/features/site/featured/FeaturedBand";

const PILLAR_ORDER = Object.keys(PILLAR_NAMES);

const GuideCard = ({ guide }: { guide: GuideCardData }) => (
  // Picture, label line, title, card line: four rows shared with the
  // neighbouring cards, so titles start level whatever their length.
  <li className="group min-w-0 align-card" style={{ ["--slots" as string]: 4 }}>
    <Link
      to={guide.path}
      className="align-card-inner glass rounded-3xl overflow-hidden flex flex-col h-full min-w-0 transition-all duration-300 hover:-translate-y-0.5 hover:glow-accent [overflow-wrap:anywhere]"
    >
      {guide.cover ? (
        <img src={guide.cover} alt="" loading="lazy" decoding="async" className="block w-full h-[200px] object-cover" />
      ) : (
        <span className="align-empty" aria-hidden />
      )}
      <span className="px-6 pt-6 pb-3 flex flex-nowrap items-center gap-2 min-w-0 self-start font-body text-[13px] font-semibold" style={{ color: "hsl(var(--body))" }}>
        {guide.pillar && <span aria-hidden className="work-dot" style={{ background: pillarColorFromKey(guide.pillar) }} />}
        <span className="truncate">Free guide{guide.pillar && PILLAR_NAMES[guide.pillar] ? ` · ${PILLAR_NAMES[guide.pillar]}` : ""}</span>
      </span>
      <span
        className="block px-6 pb-3 font-display font-bold leading-[1.22] group-hover:opacity-80"
        style={{ color: "hsl(var(--heading))", fontSize: "var(--fs-grid-card-title)" }}
      >
        {guide.title}
      </span>
      <span className="block px-6 pb-6 font-body text-[15px] leading-[1.6] flex-grow" style={{ color: "hsl(var(--body))" }}>
        {guide.card}
      </span>
    </Link>
  </li>
);

/** How many of the newest guides the sliding band at the top shows. */
const NEWEST_IN_BAND = 3;

/** One slide of the band: the /work band's classes, a guide's words. */
const GuideSlide = ({ guide, index }: { guide: GuideCardData; index: number }) => (
  <>
    {guide.cover ? (
      <img
        src={guide.cover}
        alt=""
        // Every slide loads up front (low priority after the first), so a
        // picture is ready before the strip glides it into view.
        loading="eager"
        {...({ fetchpriority: index === 0 ? "high" : "low" } as Record<string, unknown>)}
        decoding="async"
        className="work-featured-cover"
      />
    ) : (
      <span aria-hidden className="work-featured-cover work-featured-cover-empty" />
    )}
    <div className="work-featured-text">
      <span className="work-card-meta">
        <span className="work-card-pillar">
          {guide.pillar && <span aria-hidden className="work-dot" style={{ background: pillarColorFromKey(guide.pillar) }} />}
          Free guide{guide.pillar && PILLAR_NAMES[guide.pillar] ? ` · ${PILLAR_NAMES[guide.pillar]}` : ""}
        </span>
      </span>
      <h2 className="work-featured-title">{guide.title}</h2>
      {guide.card && <p className="work-featured-summary">{guide.card}</p>}
      <Link to={guide.path} className="btn-ink work-featured-link">
        Read the guide <span aria-hidden>→</span>
      </Link>
    </div>
  </>
);

const GuideLibraryRow = ({ row }: { row: PageRow }) => {
  const c = parseContent(guideLibrarySchema, row.content);
  const { enabled: builderEnabled } = useBuilder();
  const [guides, setGuides] = useState<GuideCardData[]>([]);
  const [looked, setLooked] = useState(false);
  const [pillar, setPillar] = useState("");
  /* Visitors pick the order (owner, 16 Dec 2026): newest first by default,
     so a new guide leads its shelf, or A to Z. */
  const [order, setOrder] = useState<GuideOrder>("newest");

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("cms_pages")
      // Only the hero's content: the whole page_rows of every guide is
      // far more than a card needs.
      .select("slug, title, created_at, hero:page_rows->0->content, hero_v3:page_rows->0->columns->0->cells->0->widgets->0->data")
      .like("slug", "guides/%")
      .eq("status", "published")
      .order("title", { ascending: true })
      .then(({ data }) => {
        if (cancelled) return;
        const rows = Array.isArray(data) ? (data as unknown as Array<{ slug?: unknown; title?: unknown; hero?: unknown; hero_v3?: unknown; created_at?: unknown }>) : [];
        setGuides(rows.map(toGuideCard).filter((g): g is GuideCardData => Boolean(g)));
        setLooked(true);
      }, () => { if (!cancelled) setLooked(true); });
    return () => { cancelled = true; };
  }, []);

  const pillarsPresent = useMemo(() => PILLAR_ORDER.filter((p) => guides.some((g) => g.pillar === p)), [guides]);
  const sorted = useMemo(() => sortGuides(guides, order), [guides, order]);
  const visible = pillar ? sorted.filter((g) => g.pillar === pillar) : sorted;
  // Guides with an unknown service still show, after the six services.
  const loose = sorted.filter((g) => !PILLAR_ORDER.includes(g.pillar));

  // Keep the following rows below the first viewport while the library
  // loads. Returning null briefly exposed the booking section, then
  // pushed it off screen when the guide cards arrived.
  if (!looked) {
    return (
      <RowSection row={row}>
        <div className="max-w-[1280px] mx-auto row-container guide-library-loading" role="status" aria-label="Loading guides">
          <span className="sr-only">Loading guides…</span>
          <div aria-hidden className="glass guide-library-loading-card" />
        </div>
      </RowSection>
    );
  }

  if (guides.length === 0) {
    if (!builderEnabled) return null;
    return (
      <RowSection row={row}>
        <div className="max-w-[1280px] mx-auto row-container">
          <p className="font-body text-sm" style={{ color: "hsl(var(--foreground) / 0.6)" }}>
            No guide is published yet. This block stays hidden on the live page until one is.
          </p>
        </div>
      </RowSection>
    );
  }

  return (
    <RowSection row={row}>
      <div className="max-w-[1280px] mx-auto row-container">
        {c.eyebrow && <RowEyebrow color={c.color_eyebrow}>{c.eyebrow}</RowEyebrow>}
        {c.title && <RowTitle color={c.color_title}><span className="block">{c.title}</span></RowTitle>}

        {/* The newest three slide above the filter bar (owner, 6 Dec 2026). */}
        {!pillar && (
          <FeaturedBand
            label="Newest guides"
            ariaLabel="Newest guides"
            dotsLabel="Choose a guide"
            slides={newestGuides(guides, NEWEST_IN_BAND).map((g, i) => ({
              key: g.slug,
              title: g.title,
              content: <GuideSlide guide={g} index={i} />,
            }))}
          />
        )}

        <div className="work-filter mc-card-glass guide-filter" role="search" aria-label="Filter the guides">
          <label className="work-select">
            <span className="work-select-name">Service</span>
            {pillar && <span aria-hidden className="work-dot" style={{ background: pillarColorFromKey(pillar) }} />}
            <select value={pillar} onChange={(e) => setPillar(e.target.value)}>
              <option value="">All services ({guides.length})</option>
              {pillarsPresent.map((p) => (
                <option key={p} value={p}>
                  {PILLAR_NAMES[p]} ({guides.filter((g) => g.pillar === p).length})
                </option>
              ))}
            </select>
            <svg aria-hidden viewBox="0 0 16 16" width="16" height="16" className="work-select-chevron">
              <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </label>
          <label className="work-select">
            <span className="work-select-name">Sort</span>
            <select value={order} onChange={(e) => setOrder(e.target.value as GuideOrder)}>
              <option value="newest">Newest first</option>
              <option value="az">A to Z</option>
            </select>
            <svg aria-hidden viewBox="0 0 16 16" width="16" height="16" className="work-select-chevron">
              <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </label>
          <p aria-live="polite" className="work-count">
            Showing {visible.length} {visible.length === 1 ? "guide" : "guides"}
            {pillar && (
              <>
                {" · "}
                <button type="button" className="work-clear" onClick={() => setPillar("")}>
                  Show all
                </button>
              </>
            )}
          </p>
        </div>

        <div className="pt-10">
          {!pillar ? (
            <div className="work-shelves">
              {pillarsPresent.map((p) => {
                const shelf = sorted.filter((g) => g.pillar === p);
                return (
                  <Shelf
                    key={p}
                    id={`guides-${p}`}
                    name={PILLAR_NAMES[p]}
                    color={pillarColorFromKey(p)}
                    count={shelf.length}
                    onSeeAll={() => {
                      setPillar(p);
                      document.querySelector(".guide-filter")?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                  >
                    {shelf.map((g) => <GuideCard key={g.slug} guide={g} />)}
                  </Shelf>
                );
              })}
              {loose.length > 0 && (
                <ul className="work-grid align-cards">
                  {loose.map((g) => <GuideCard key={g.slug} guide={g} />)}
                </ul>
              )}
            </div>
          ) : (
            <ul className="work-grid align-cards">
              {visible.map((g) => <GuideCard key={g.slug} guide={g} />)}
            </ul>
          )}
        </div>
      </div>
    </RowSection>
  );
};

export default GuideLibraryRow;
