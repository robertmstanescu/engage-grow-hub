/**
 * The booking block that closes a Work page and its free guide, titled
 * with the problem the page is about ("Struggling with ...?").
 *
 * Which guide belongs to which Work piece is data, not code (owner,
 * 18 Dec 2026): the guide's hero names the piece in `work_slug`, set in
 * Admin, Guides. See `lib/guides/guideLink.ts`.
 */
/** The booking block's second title line (the site's own CTA line). */
export const STRUGGLE_ACCENT = "Lift the lid first.";

/** The booking block's body on Work and guide pages. */
export const STRUGGLE_BODY =
  "Book a free 30-minute call and bring this problem with you. You'll leave knowing what to fix first.";

/**
 * The booking block that closes a Work page and its guide: the site's
 * Contact row (calendar and button), titled with the problem the page is
 * about. `strip_title: "Contact"` gives it the `#contact` anchor, so the
 * menu's Contact link and every "#contact" button land on it.
 */
export const struggleContactRow = (id: string, struggle: string) => ({
  id,
  type: "contact",
  strip_title: "Contact",
  bg_color: "",
  layout: { spaceTop: "full", spaceBottom: "full", alignment: "left" },
  content: {
    title_lines: [`<p>${escapeText(struggle)}</p>`, `<p><span class="mc-accent">${escapeText(STRUGGLE_ACCENT)}</span></p>`],
    body: `<p>${escapeText(STRUGGLE_BODY)}</p>`,
    stamp: "Lid off",
    booking_button_text: "Book a free call",
    show_calendar: true,
  },
});

function escapeText(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
