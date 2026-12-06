/**
 * FeaturedBand — the self-scrolling band of wide glass slides shared by
 * /work ("top three", owner, 25 Nov 2026) and /blog/ (the latest three
 * posts, owner, 6 Dec 2026: "the hero post for the blog should also be
 * sliding the same as we have for work").
 *
 * One slide at a time on a strip that glides sideways. It moves on by
 * itself every few seconds and stops while a visitor points at it or tabs
 * into it, when the tab is hidden, or for good once they press Pause or
 * pick a slide (WCAG 2.2.2). With "reduce motion" switched on it never
 * moves by itself. Slides that are not showing are `inert`, so Tab and
 * screen readers only meet the one on screen. The caller draws each
 * slide's inside; this file owns timing, controls and accessibility.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/** Time each slide stays up before the band moves on by itself. */
export const FEATURED_INTERVAL_MS = 6500;

export interface FeaturedSlide {
  /** Stable React key (a slug). */
  key: string;
  /** Read out as "2 of 3: <title>" and on the dot buttons. */
  title: string;
  /** The slide's inside: picture and text, see `.work-featured-*` in index.css. */
  content: ReactNode;
}

interface Props {
  slides: FeaturedSlide[];
  /** Small label above the band, and the carousel's accessible name. */
  label?: string;
  /** Fallback accessible name when there is no visible label. */
  ariaLabel: string;
  /** Name of the dot group, e.g. "Choose a piece". */
  dotsLabel: string;
  /** Classes on the outer section (the /work page adds its gutter). */
  sectionClassName?: string;
  /** Classes on the inner column (the /work page centres a 1280px column). */
  columnClassName?: string;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const FeaturedBand = ({ slides, label, ariaLabel, dotsLabel, sectionClassName = "", columnClassName = "" }: Props) => {
  const total = slides.length;
  const [current, setCurrent] = useState(0);
  // `stopped`: the visitor pressed Pause or picked a slide; it stays still until Play.
  const [stopped, setStopped] = useState(() => prefersReducedMotion());
  // `held`: pointer over it, focus inside it or the tab hidden; it moves on again after.
  const [held, setHeld] = useState(false);
  const [hidden, setHidden] = useState(false);
  const rootRef = useRef<HTMLElement>(null);

  const running = total > 1 && !stopped && !held && !hidden;

  useEffect(() => {
    if (current >= total) setCurrent(0);
  }, [current, total]);

  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(() => setCurrent((i) => (i + 1) % total), FEATURED_INTERVAL_MS);
    return () => window.clearTimeout(id);
  }, [running, current, total]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const go = useCallback(
    (i: number) => {
      setStopped(true);
      setCurrent(((i % total) + total) % total);
    },
    [total],
  );

  if (total === 0) return null;

  return (
    <section
      ref={rootRef}
      className={`work-featured-section ${sectionClassName}`.trim()}
      aria-roledescription="carousel"
      aria-label={label || ariaLabel}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) setHeld(false);
      }}
      onKeyDown={(e) => {
        if (total < 2) return;
        if (e.key === "ArrowRight") go(current + 1);
        else if (e.key === "ArrowLeft") go(current - 1);
      }}
    >
      <div className={columnClassName} style={{ ["--featured-ms" as string]: `${FEATURED_INTERVAL_MS}ms` }}>
        {label && <p className="work-eyebrow work-featured-label">{label}</p>}
        <div className="work-featured mc-card-glass">
          {/* Polite announcements only while it is still, so it never talks over a visitor. */}
          <div className="work-featured-track" aria-live={running ? "off" : "polite"} style={{ ["--featured-index" as string]: current }}>
            {slides.map((slide, i) => (
              <div
                key={slide.key}
                className="work-featured-slide"
                data-active={i === current ? "true" : "false"}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${total}: ${slide.title}`}
                // React 18 types lack `inert`; an empty string switches it on.
                {...({ inert: i === current ? undefined : "" } as Record<string, unknown>)}
              >
                {slide.content}
              </div>
            ))}
          </div>
        </div>
        {total > 1 && (
          <div className="work-featured-controls">
            <div className="work-featured-dots" role="group" aria-label={dotsLabel}>
              {slides.map((slide, i) => (
                <button
                  key={slide.key}
                  type="button"
                  className="work-featured-dot"
                  aria-label={`Show ${i + 1} of ${total}: ${slide.title}`}
                  aria-current={i === current ? "true" : undefined}
                  data-running={i === current && running ? "true" : "false"}
                  onClick={() => go(i)}
                >
                  <span aria-hidden className="work-featured-dot-fill" />
                </button>
              ))}
            </div>
            <button
              type="button"
              className="work-featured-pause"
              aria-label={stopped ? "Play the slides" : "Pause the slides"}
              onClick={() => setStopped((s) => !s)}
            >
              <span aria-hidden>{stopped ? "▶" : "❚❚"}</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default FeaturedBand;
