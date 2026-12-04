/**
 * shortDate — "09 Sep 2026", the date form on every artboard.
 *
 * Written by hand because `toLocaleDateString("en-GB", { month: "short" })`
 * gives "Sept" in some browsers and "Sep" in others, and reads the
 * visitor's time zone. A value that is not a date gives an empty string.
 */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const shortDate = (iso: string | null | undefined): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const LONG_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/**
 * longDate — "4 December 2026", for a date written into the copy (the
 * "Last checked" line under a service page's FAQ). A bare YYYY-MM-DD is
 * read as that calendar day, never shifted by the visitor's time zone.
 * Anything else that is not a date gives an empty string.
 */
export const longDate = (value: string | null | undefined): string => {
  const raw = (value || "").trim();
  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (ymd) {
    const [y, m, d] = [Number(ymd[1]), Number(ymd[2]), Number(ymd[3])];
    if (m < 1 || m > 12 || d < 1 || d > 31) return "";
    return `${d} ${LONG_MONTHS[m - 1]} ${y}`;
  }
  if (!raw) return "";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getDate()} ${LONG_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
};
