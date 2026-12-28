import { useEffect, useId, useRef, useState } from "react";
import { DEFAULT_REACH_LABEL, DEFAULT_REACH_TOPICS } from "./contactDefaults";
import { sanitizeHtml } from "@/services/sanitize";
import type { PageRow } from "@/types/rows";
import type { Alignment, VAlign } from "./PageRows";
import { useScrollReveal, revealStyle } from "@/hooks/useScrollReveal";
import { RowEyebrow, RowTitle, RowSubtitle, RowBody, RowSection } from "./typography";
import RowCoverCard from "@/features/site/RowCoverCard";
import { trackConversion } from "@/services/conversions";
import BookingNote from "@/features/site/BookingNote";

const stripP = (html: string) => html.replace(/^<p>/, "").replace(/<\/p>$/, "");

export const DEFAULT_BOOKING_URL = "https://calendar.app.google/rCZX6w2RUWKpsKfRA";
export const DEFAULT_CALENDAR_EMBED_URL =
  "https://calendar.google.com/calendar/appointments/schedules/AcZssZ0wK351aXmB3bMjJ8upin66l0GI2RHg45H4F_nxaiP5PTRPulrUrYYKwV-bOdpQ8oT2v2egoz9L?gv=true";

/** Only Google Calendar pages may be embedded. */
const safeEmbed = (url?: string) => {
  const u = (url || "").trim();
  return u.startsWith("https://calendar.google.com/") ? u : DEFAULT_CALENDAR_EMBED_URL;
};
const safeLink = (url?: string) => {
  const u = (url || "").trim();
  return /^https:\/\//.test(u) ? u : DEFAULT_BOOKING_URL;
};

const ContactRow = ({ row, align = "left", vAlign = "middle" }: { row: PageRow; align?: Alignment; vAlign?: VAlign }) => {
  const c = row.content;
  const titleLines: string[] = (c.title_lines || []).map((l: unknown) =>
    typeof l === "string" ? l.startsWith("<") ? l : `<p>${l}</p>` : `<p>${l}</p>`
  );
  const buttonText = c.booking_button_text || "Book a free call";
  const bookingUrl = safeLink(c.booking_url);
  const embedUrl = safeEmbed(c.calendar_embed_url);
  const showCalendar = c.show_calendar !== false;

  const containerPos = align === "center" ? "mx-auto"
    : align === "right" ? "mx-auto"
    : "mx-auto";
  const contentAlign = showCalendar ? "text-left" : align === "center" ? "text-center"
    : align === "right" ? "text-right"
    : "text-left";

  // Google may save cookies as soon as its calendar loads, so nothing from
  // Google loads before the visitor asks for it.
  const [calendarOpen, setCalendarOpen] = useState(false);
  const noticeId = useId();
  const calendarRef = useRef<HTMLDivElement>(null);
  // The button goes when the calendar comes, so the focus moves along.
  useEffect(() => { if (calendarOpen) calendarRef.current?.focus(); }, [calendarOpen]);

  const { ref, isVisible } = useScrollReveal();
  const coverImage = c.cover_image?.trim() || undefined;

  // Every embedded calendar sits full width below left-aligned copy.
  // Legacy saved placement is ignored for calendars; phones keep their
  // existing centred copy treatment through `.contact-copy`.
  const stacked = showCalendar || c.layout === "stacked";
  // What to get in touch about, beside the introduction. The owner's own list
  // wins; an empty block shows the starter list so the row never loses it.
  const reachLabel = typeof c.reach_label === "string" && c.reach_label.trim() ? c.reach_label.trim() : DEFAULT_REACH_LABEL;
  const ownTopics = Array.isArray(c.reach_topics) ? c.reach_topics.filter((t: unknown): t is string => typeof t === "string" && t.trim().length > 0) : [];
  const reachTopics = c.show_reach === false ? [] : ownTopics.length > 0 ? ownTopics : DEFAULT_REACH_TOPICS;
  const reachContent = reachTopics.length > 0 ? (
    <div className="contact-reach">
      <p className="contact-reach-label">{reachLabel}</p>
      <ul>
        {reachTopics.map((topic: string, i: number) => (
          <li key={i}>{topic}</li>
        ))}
      </ul>
    </div>
  ) : null;
  const innerContent = (
    <div className={stacked ? "flex flex-col" : "flex flex-wrap items-start"} style={{ gap: stacked ? 36 : 56 }}>
      <div className={showCalendar ? "contact-intro" : "contents"}>
      <div className={`min-w-0 contact-copy ${contentAlign}`} style={{ ...(stacked ? { maxWidth: 820, ...(!showCalendar && align === "center" ? { marginInline: "auto" } : !showCalendar && align === "right" ? { marginLeft: "auto" } : {}) } : { flex: "1 1 440px" }), ...revealStyle(isVisible, 0) }}>
        {c.eyebrow && (
          <RowEyebrow color={c.color_eyebrow || ""}>{c.eyebrow}</RowEyebrow>
        )}
        {titleLines.length > 0 && (
          <RowTitle icon={c.icon} className="contact-title">
            {titleLines.map((line, i) => (
              <span key={i} style={{ display: "block" }}>
                <span dangerouslySetInnerHTML={{ __html: sanitizeHtml(stripP(line)) }} />
              </span>
            ))}
          </RowTitle>
        )}
        {c.subtitle && (
          <RowSubtitle handwritten={!!c.subtitle_handwritten} color={c.subtitle_color || ""}>{c.subtitle}</RowSubtitle>
        )}
        {c.body && <RowBody html={sanitizeHtml(c.body)} />}
        {c.note && (
          <p className="mt-rhythm-base text-card-body italic row-fg-muted measure">{c.note}</p>
        )}
        {/* The tilted stamp under the copy (artboard Main: "LID OFF"). */}
        {typeof c.stamp === "string" && c.stamp.trim() && <span className="contact-stamp">{c.stamp}</span>}
        {!showCalendar && reachContent}
      </div>
      {showCalendar && reachContent}
      </div>

      <div
        className="surface-card min-w-0 p-3 md:p-6"
        style={{ ...(stacked ? { width: "100%" } : { flex: "1 1 420px" }), ...revealStyle(isVisible, 1) }}>
        {showCalendar && calendarOpen && (
          /* Google's booking page has no inner scroll here, so the frame
             must be as tall as Google's own layout: the month above the
             times when the box is narrow, side by side when it is wide.
             `.contact-cal` measures the box itself (container query), so
             the calendar is never cut at the bottom. */
          <div ref={calendarRef} tabIndex={-1} className="contact-cal overflow-hidden rounded-2xl bg-card">
            <iframe
              src={embedUrl}
              title="Book a time with The Magic Coffin"
              loading="lazy"
              scrolling="no"
              className="contact-cal-frame block w-full"
              style={{ border: 0, background: "hsl(var(--card))" }}
            />
          </div>
        )}
        <div className={`flex flex-wrap items-center gap-3 ${calendarOpen ? "mt-5" : ""} justify-start`}>
          {showCalendar && !calendarOpen && (
            <button type="button" onClick={() => setCalendarOpen(true)} aria-describedby={noticeId} className="btn-ghost-ink">
              Show the calendar
            </button>
          )}
          <a
            href={bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackConversion("cta_click", "booking")}
            className="btn-ink"
          >
            {buttonText}
          </a>
        </div>
        {showCalendar && !calendarOpen && (
          <p id={noticeId} className="mt-3 font-body text-left" style={{ fontSize: "var(--fs-small)", lineHeight: 1.5, color: "hsl(var(--hero-label))" }}>
            The calendar comes from Google, which may save cookies in your browser.
          </p>
        )}
        {/* The shared line under every "Book a free call" (owner, 4 Dec 2026). */}
        <BookingNote className="mt-3 text-left" />
      </div>
    </div>
  );

  return (
    <RowSection row={row} vAlign={vAlign} className="section-light" grain={false}>
      {coverImage ? (
        <div className="relative z-10 w-full max-w-[1280px] mx-auto">
          <RowCoverCard row={row}>
            <div ref={ref} className={contentAlign}>{innerContent}</div>
          </RowCoverCard>
        </div>
      ) : (
        <div ref={ref} className={`relative z-10 max-w-[1280px] row-container contact-room ${containerPos} ${contentAlign}`}>
          {innerContent}
        </div>
      )}
    </RowSection>
  );
};

export default ContactRow;
