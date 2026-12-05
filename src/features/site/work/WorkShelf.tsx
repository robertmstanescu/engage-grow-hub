/**
 * One service's row of Work cards on /work (owner, 5 Dec 2026).
 *
 * A heading with the service's dot and count, a "See all" button that
 * switches the page filter to this service (full grid), and the cards in
 * a horizontal scroll-snap track. The next card always peeks in at the
 * edge and two arrow buttons scroll by one card, so it is visible that
 * there is more (a hidden thing needs a signifier). The arrows are
 * hidden when everything already fits. Touch, trackpad and keyboard
 * (Tab moves through the card links) scroll it natively.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import WorkCard, { type WorkCardItem } from "@/features/site/WorkCard";
import { WORK_CARD_SLOTS } from "@/features/site/work/workCardSlots";
import { pillarColorFromKey } from "@/lib/constants/pillarColors";

type Props = {
  pillar: string;
  name: string;
  items: WorkCardItem[];
  approved: Set<string>;
  onSeeAll: () => void;
};

const WorkShelf = ({ pillar, name, items, approved, onSeeAll }: Props) => {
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
  }, [measure, items.length]);

  const step = (dir: 1 | -1) => {
    const el = track.current;
    const card = el?.querySelector("li");
    if (!el || !card) return;
    el.scrollBy({ left: dir * (card.getBoundingClientRect().width + 24), behavior: "smooth" });
  };

  const headingId = `shelf-${pillar}`;
  const fits = edges.start && edges.end;

  return (
    <section className="work-shelf" aria-labelledby={headingId}>
      <div className="work-shelf-head">
        <h2 id={headingId} className="work-shelf-title">
          <span aria-hidden className="work-dot" style={{ background: pillarColorFromKey(pillar) }} />
          {name}
          <span className="work-shelf-count">{items.length}</span>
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
        {items.map((item) => (
          <li key={item.slug} className="align-card" style={WORK_CARD_SLOTS}>
            <WorkCard item={item} proofApproved={item.proof_point_id ? approved.has(item.proof_point_id) : undefined} />
          </li>
        ))}
      </ul>
    </section>
  );
};

export default WorkShelf;
