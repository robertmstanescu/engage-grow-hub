/**
 * ─────────────────────────────────────────────────────────────────────────
 * QuoteBandRow.tsx — `type: "quote_band"`
 * ─────────────────────────────────────────────────────────────────────────
 * ONE testimonial, set large on a deep plum band with the client name and
 * role underneath. Deliberately not a carousel: a single, confident quote
 * reads as proof; a slider reads as filler. Use TestimonialRow when you
 * genuinely have several to rotate.
 *
 * DATA CONTRACT
 * {
 *   "eyebrow": "",                     // optional
 *   "quote": "<p>They saved our quarter.</p>",
 *   "name": "Ada Lovelace",
 *   "role": "Head of People · Engine Co.",
 *   "avatar": "…", "avatar_alt": "…",  // optional
 *   "name_url": "https://…" or "/work/…" // optional: the name links here
 * }
 * ───────────────────────────────────────────────────────────────────────── */

import type { PageRow } from "@/types/rows";
import { DEFAULT_ROW_LAYOUT } from "@/lib/constants/rowDefaults";
import { sanitizeHtml } from "@/services/sanitize";
import { safeHref } from "@/services/safeHref";
import { resolveImageAlt } from "@/services/imageAlt";
import { transformImageUrl } from "@/services/mediaOptimization";
import { useScrollReveal, revealStyle } from "@/hooks/useScrollReveal";
import { RowEyebrow, RowSection } from "./typography";
import RowNote from "./typography/RowNote";
import type { Alignment, VAlign } from "./PageRows";
import RowCoverCard from "@/features/site/RowCoverCard";

const QuoteBandRow = ({
  row,
  align = "left",
}: {
  row: PageRow;
  rowIndex?: number;
  align?: Alignment;
  vAlign?: VAlign;
}) => {
  const c = row.content || {};
  const l = { ...DEFAULT_ROW_LAYOUT, ...row.layout };
  const maxW = l.fullWidth ? "max-w-none" : "max-w-[1080px]";
  const contentAlign = align === "center" ? "text-center" : align === "right" ? "text-right" : "text-left";
  const containerPos = align === "center" ? "mx-auto" : align === "right" ? "ml-auto" : "mr-auto";
  const { ref, isVisible } = useScrollReveal();

  if (!c.quote) return null;
  const coverImage = c.cover_image?.trim() || undefined;
  /* The name can link to the person's own profile (proof that the
     quote is real), opened in a new tab, or to a page on this site (the
     case study behind the quote, Home 4 Dec 2026), opened in place.
     Only a safe http(s) link or a site path is kept. */
  const safeName = safeHref(c.name_url, "");
  const nameIsSitePath = /^\/(?!\/)/.test(safeName);
  const nameHref = /^https?:\/\//i.test(safeName) || nameIsSitePath ? safeName : "";

  const innerContent = (
    <>
        {c.eyebrow && (
          <RowEyebrow color={c.color_eyebrow || ""} style={revealStyle(isVisible, -0.5)}>
            {c.eyebrow}
          </RowEyebrow>
        )}
        <blockquote style={revealStyle(isVisible, 0)}>
          <div
            className="rich-text font-quote font-medium leading-[1.25] [&_p]:my-0"
            style={{ fontSize: "var(--fs-quote)" }}
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(c.quote) }}
          />
          <footer
            className={`mt-8 flex items-center gap-3 ${align === "center" ? "justify-center" : align === "right" ? "justify-end" : ""}`}
          >
            {c.avatar && (
              <img
                src={transformImageUrl(c.avatar, { width: 88, aspectRatio: 1 })}
                alt={resolveImageAlt(c.avatar_alt, c.name || "Client portrait")}
                loading="lazy"
                className="w-11 h-11 rounded-full object-cover border border-current/20"
              />
            )}
            <div className="text-left">
              {c.name && (
                <div className="font-display text-sm font-semibold">
                  {nameHref ? (
                    nameIsSitePath ? (
                      <a href={nameHref} className="hover:opacity-80">
                        {c.name}
                      </a>
                    ) : (
                      <a href={nameHref} target="_blank" rel="noopener noreferrer" className="hover:opacity-80">
                        {c.name}
                      </a>
                    )
                  ) : (
                    c.name
                  )}
                </div>
              )}
              {c.role && <div className="font-body text-xs opacity-70">{c.role}</div>}
            </div>
          </footer>
        </blockquote>

        {c.note && <RowNote color={c.color_note}>{c.note}</RowNote>}
    </>
  );

  return (
    <RowSection row={row} fullHeight={false}>
      {coverImage ? (
        <div className={`${maxW} w-full mx-auto`}>
          <RowCoverCard row={row}>
            <div ref={ref as any} className={contentAlign}>{innerContent}</div>
          </RowCoverCard>
        </div>
      ) : (
        <div ref={ref as any} className={`${maxW} ${containerPos} ${contentAlign} row-container`}>
          {innerContent}
        </div>
      )}
    </RowSection>
  );
};

export default QuoteBandRow;
