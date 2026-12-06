/**
 * WorkFeatured — the self-scrolling "top three" band under the /work
 * header (owner, 25 Nov 2026: "a hero widget too with like the best top
 * 3 … that like scrolls by itself").
 *
 * One wide glass card at a time, on a strip that glides sideways to the
 * next one: the 16:9 picture on one side, the type
 * chip, service, title, summary and result on the other. It moves on by
 * itself every few seconds and stops while a visitor points at it or
 * tabs into it, when the tab is hidden, or for good once they press
 * Pause or pick a slide (WCAG 2.2.2). With "reduce motion" switched on
 * it never moves by itself. Slides that are not showing are `inert`, so
 * Tab and screen readers only meet the one on screen.
 *
 * Data rules match the cards: only published items reach it (the page
 * passes them in), a number tied to an unapproved proof point is hidden,
 * links go through `safeHref`, and a missing or broken picture leaves
 * the text side on its own.
 */
import { useState } from "react";
import FeaturedBand from "@/features/site/featured/FeaturedBand";
import { Link } from "react-router-dom";
import { safeHref } from "@/services/safeHref";
import { transformImageUrl } from "@/services/mediaOptimization";
import { pillarColorFromKey } from "@/lib/constants/pillarColors";
import WorkTypeChip from "@/features/site/work/WorkTypeChip";
import { pillarName } from "@/features/site/work/workLabels";
import type { WorkCardItem } from "@/features/site/WorkCard";

/** Timing lives in the shared band; re-exported for older imports. */
export { FEATURED_INTERVAL_MS } from "@/features/site/featured/FeaturedBand";

interface Props {
  items: WorkCardItem[];
  label?: string;
  /** Proof point ids that are approved (numbers tied to others stay hidden). */
  approved: Set<string>;
}

const hrefFor = (item: WorkCardItem) => {
  const outside = item.link_out ? safeHref(item.link_out, "") : "";
  return { outside, href: outside || (item.has_case_study && item.slug ? `/work/${item.slug}/` : "") };
};

const Slide = ({ item, approved, index }: { item: WorkCardItem; approved: Set<string>; index: number }) => {
  const [coverFailed, setCoverFailed] = useState(false);
  const cover = !coverFailed && typeof item.cover_image === "string" && /^(https?:\/\/|\/)/i.test(safeHref(item.cover_image)) ? safeHref(item.cover_image) : "";
  const showMetric = Boolean(item.metric) && (!item.proof_point_id || approved.has(item.proof_point_id));
  const { outside, href } = hrefFor(item);
  const pillar = pillarName(item.pillar);
  const color = pillarColorFromKey(item.pillar);
  const linkLabel = outside ? "See the work" : "Read the case";

  return (
    <>
      {cover ? (
        <img
          src={transformImageUrl(cover, { width: 1200, aspectRatio: 16 / 9, quality: 75 })}
          alt={item.cover_image_alt || ""}
          // Every slide loads up front (low priority after the first), so a
          // picture is ready before the strip glides it into view.
          loading="eager"
          {...({ fetchpriority: index === 0 ? "high" : "low" } as Record<string, unknown>)}
          decoding="async"
          onError={() => setCoverFailed(true)}
          className="work-featured-cover"
        />
      ) : (
        <span aria-hidden className="work-featured-cover work-featured-cover-empty" />
      )}
      <div className="work-featured-text">
        <span className="work-card-meta">
          <WorkTypeChip type={item.type} />
          {pillar && (
            <span className="work-card-pillar">
              {color && <span aria-hidden className="work-dot" style={{ background: color }} />}
              {pillar}
            </span>
          )}
        </span>
        <h2 className="work-featured-title">{item.title}</h2>
        {item.summary && <p className="work-featured-summary">{item.summary}</p>}
        {(showMetric || item.metric_label) && (
          <p className="work-featured-result">
            {showMetric && <span className="work-featured-metric">{item.metric}</span>}
            {item.metric_label && <span>{item.metric_label}</span>}
          </p>
        )}
        {href &&
          (outside ? (
            <a href={href} target="_blank" rel="noopener noreferrer" className="btn-ink work-featured-link">
              {linkLabel} <span aria-hidden>→</span>
            </a>
          ) : (
            <Link to={href} className="btn-ink work-featured-link">
              {linkLabel} <span aria-hidden>→</span>
            </Link>
          ))}
      </div>
    </>
  );
};

const WorkFeatured = ({ items, label, approved }: Props) => (
  <FeaturedBand
    label={label}
    ariaLabel="Featured work"
    dotsLabel="Choose a piece"
    sectionClassName="work-gutter"
    columnClassName="work-column"
    slides={items.map((item, i) => ({
      key: item.slug,
      title: item.title,
      content: <Slide item={item} approved={approved} index={i} />,
    }))}
  />
);

export default WorkFeatured;
