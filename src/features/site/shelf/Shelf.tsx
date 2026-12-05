/**
 * One scrollable row of cards with a heading (owner, 5 Dec 2026).
 *
 * Shared by /work (one row per service), /blog/ (one row per category)
 * and the guides library. A heading with a coloured dot and a count, a
 * "See all" button that switches the page's filter to this group, and
 * the cards in a horizontal scroll-snap track. The next card always
 * peeks in at the edge and two arrow buttons scroll by one card, so it
 * is visible that there is more (a hidden thing needs a signifier). The
 * arrows are hidden when everything already fits. Touch, trackpad and
 * keyboard (Tab moves through the card links) scroll it natively.
 *
 * Children are the `<li>` items; each should carry `align-card` and its
 * `--slots` so the cards in a row share their rows (CLAUDE.md).
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

type Props = {
  /** Unique within the page; used for the heading id. */
  id: string;
  name: string;
  /** Dot colour (any CSS colour); empty draws no dot. */
  color?: string;
  count: number;
  onSeeAll: () => void;
  children: ReactNode;
};

const Shelf = ({ id, name, color, count, onSeeAll, children }: Props) => {
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  // Which arrows make sense right now; re-checked on scroll and resize.
  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }, []);

  useEffect(() => {
    measure();
    const el = track.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, count]);

  const step = (dir: 1 | -1) => {
    const el = track.current;
    const card = el?.querySelector("li");
    if (!el || !card) return;
    el.scrollBy({ left: dir * (card.getBoundingClientRect().width + 24), behavior: "smooth" });
  };

  const headingId = `shelf-${id}`;
  const fits = edges.start && edges.end;

  return (
    <section className="work-shelf" aria-labelledby={headingId}>
      <div className="work-shelf-head">
        <h2 id={headingId} className="work-shelf-title">
          {color && <span aria-hidden className="work-dot" style={{ background: color }} />}
          {name}
          <span className="work-shelf-count">{count}</span>
        </h2>
        <div className="work-shelf-actions">
          {!fits && (
            <>
              <button type="button" className="work-shelf-arrow" aria-label={`Scroll ${name} back`} disabled={edges.start} onClick={() => step(-1)}>
                <svg aria-hidden viewBox="0 0 16 16" width="16" height="16"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
              <button type="button" className="work-shelf-arrow" aria-label={`Scroll ${name} on`} disabled={edges.end} onClick={() => step(1)}>
                <svg aria-hidden viewBox="0 0 16 16" width="16" height="16"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            </>
          )}
          <button type="button" className="work-clear" onClick={onSeeAll}>
            See all
          </button>
        </div>
      </div>
      <ul ref={track} className="work-shelf-track align-cards" onScroll={measure}>
        {children}
      </ul>
    </section>
  );
};

export default Shelf;
