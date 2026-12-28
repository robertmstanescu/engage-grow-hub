import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAdminStatus } from "@/hooks/useAdminStatus";
import { isDeviceExcluded, isTrackableHost } from "@/services/analyticsGuards";
import { COUNT_AFTER_MS, forgetOldVisitorId, isAutomated, onceInFront, readSourceLabel } from "@/services/pageCount";

/** Hosts allowed to record traffic; VITE_ANALYTICS_HOSTS overrides for a staging domain. */
const ALLOWED_HOSTS = (import.meta.env.VITE_ANALYTICS_HOSTS as string | undefined)?.split(",").map((h) => h.trim()).filter(Boolean);

/**
 * useAnalyticsBeacon — counts each page opening, whatever the visitor chose.
 * ──────────────────────────────────────────────────────────────────────────
 * One message per page, sent after the page has been in front of the
 * reader for one second. It holds the page address without its query and
 * the label of our own link, if one brought the reader here. Nothing else:
 * no ID, no referrer, nothing about the browser or the device. Do not add
 * a field here; anything more needs the visitor's yes first.
 *
 * Never counted: the admin, a logged-in admin's own visits to public pages
 * (`useAdminStatus` reads the session already in this browser), hosts other
 * than the live site, a device flagged "Exclude this device" and a browser
 * that says a machine runs it.
 *
 * Failure is silent: a missed count must never disturb the page.
 */
export function useAnalyticsBeacon(): void {
  const { pathname, search } = useLocation();
  const { isAdmin, loading: adminStatusLoading } = useAdminStatus();
  // The page counted last, so a re-run of the effect never counts it twice.
  const lastCountedRef = useRef<string | null>(null);

  useEffect(() => { forgetOldVisitorId(); }, []);

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    // Wait for the session check, so an admin's first page is left out too.
    if (adminStatusLoading || isAdmin) return;
    if (!isTrackableHost(window.location.hostname, ALLOWED_HOSTS)) return;
    if (isDeviceExcluded() || isAutomated()) return;
    if (lastCountedRef.current === pathname) return;

    return onceInFront(COUNT_AFTER_MS, () => {
      lastCountedRef.current = pathname;
      const source = readSourceLabel(search);
      const body = source ? { pagePath: pathname, source } : { pagePath: pathname };
      try {
        void Promise.resolve(supabase.functions.invoke("track-visitor", { body })).catch(() => {});
      } catch {
        // A synchronous throw is extremely rare; also silent.
      }
    });
  }, [pathname, search, isAdmin, adminStatusLoading]);
}
