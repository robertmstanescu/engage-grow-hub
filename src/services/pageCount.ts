/**
 * pageCount — what the page may do to be counted, before any choice.
 *
 * The browser sends the page address and the label of our own link, once
 * the page has been in front of the reader for one second. It saves
 * nothing and says nothing about the person or the device.
 */

/**
 * Labels our own links may carry (`?utm_source=linkedin`). A free text
 * could hold a personal code, so only these pass. The server keeps the
 * same list in `supabase/functions/track-visitor/pageCount.ts`; add a
 * label in both places (a test compares them).
 */
export const SOURCE_LABELS: readonly string[] = ["linkedin"];

/** How long a page must be in front of the reader before it counts. */
export const COUNT_AFTER_MS = 1000;

/** The label in the address, or null when there is none we know. */
export const readSourceLabel = (search: string): string | null => {
  const label = (new URLSearchParams(search).get("utm_source") || "").trim().toLowerCase();
  return SOURCE_LABELS.includes(label) ? label : null;
};

/** True when the browser says that a machine runs it. Never sent or saved. */
export const isAutomated = (): boolean =>
  typeof navigator !== "undefined" && navigator.webdriver === true;

/** The ID the site saved on every visit until January 2027. Deleted wherever it is still found. */
const OLD_VISITOR_ID_KEY = "mh_visitor_id";
export const forgetOldVisitorId = (): void => {
  try { window.localStorage.removeItem(OLD_VISITOR_ID_KEY); } catch { /* storage blocked: nothing saved */ }
};

/**
 * Run `action` once the page has been visible for `ms` without a break.
 * Returns a function that calls it off, for when the reader moves on.
 */
export const onceInFront = (ms: number, action: () => void): (() => void) => {
  let timer: number | undefined;
  const stop = () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", check);
  };
  const check = () => {
    window.clearTimeout(timer);
    if (document.visibilityState !== "visible") return;
    timer = window.setTimeout(() => { stop(); action(); }, ms);
  };
  document.addEventListener("visibilitychange", check);
  check();
  return stop;
};
