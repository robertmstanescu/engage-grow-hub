/**
 * analyticsGuards — who and where we do NOT count.
 *
 * Two guards, both decided in the browser before a beacon leaves:
 *
 *  1. Host: only the production site records traffic. Previews inside
 *     Lovable run on lovableproject.com / lovable.app, the dev server on
 *     localhost; those pages used to beacon like real visits and showed
 *     up as "traffic from Lovable".
 *  2. "Exclude this device": a flag in localStorage, set from Insights.
 *     No address needed; it works logged out and on any path. (Same idea
 *     as Plausible's `plausible_ignore`.)
 */

export const PRODUCTION_HOSTS = ["themagiccoffin.com", "www.themagiccoffin.com"];
export const IGNORE_KEY = "tmc_ignore";

/** True when this hostname belongs to the live site. */
export const isTrackableHost = (hostname: string, allowed: string[] = PRODUCTION_HOSTS): boolean =>
  allowed.includes(hostname.toLowerCase());

/** Hosts we recognise as our own previews, checked again on the server. */
export const isPreviewHost = (host: string): boolean =>
  /(^|\.)lovable\.(dev|app)$|(^|\.)lovableproject\.com$|^localhost(:\d+)?$|^127\.0\.0\.1(:\d+)?$/i.test(host.toLowerCase());

export const isDeviceExcluded = (): boolean => {
  try { return window.localStorage.getItem(IGNORE_KEY) === "1"; } catch { return false; }
};

export const setDeviceExcluded = (excluded: boolean): void => {
  try {
    if (excluded) window.localStorage.setItem(IGNORE_KEY, "1");
    else window.localStorage.removeItem(IGNORE_KEY);
  } catch { /* storage blocked: nothing to remember */ }
};
