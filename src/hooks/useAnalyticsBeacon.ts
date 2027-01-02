import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { onConsentChange } from "@/lib/consent";
import { detectSearchEngine, forgetOldTracking, getConsentState, keepVisitorToken, visitorTokenFor } from "@/services/analytics";
import { LANDING_TAGS, networkCountry } from "@/services/landingTags";
import { useAdminStatus } from "@/hooks/useAdminStatus";
import { collectSignals, isDeviceExcluded, isTrackableHost } from "@/services/analyticsGuards";
import { startEngagement } from "@/services/engagement";
import { applyViewReceipt, flushTrackedView, type TrackedView } from "@/services/trackedEngagement";

const TRACK_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/track-visitor`;
/** Hosts allowed to record traffic; VITE_ANALYTICS_HOSTS overrides for a staging domain. */
const ALLOWED_HOSTS = (import.meta.env.VITE_ANALYTICS_HOSTS as string | undefined)?.split(",").map((h) => h.trim()).filter(Boolean);

/**
 * useAnalyticsBeacon — one beacon per page view.
 *
 * What is sent: the page, where the visit came from (referrer and campaign
 * labels on the landing link), the cookie answer and, only after "Accept
 * all", the signed visitor id the server issued. The server turns this into one visit per person
 * per 24 hours. Answering the cookie banner sends the same page again so
 * the answer covers the whole visit; the server does not count it twice.
 *
 * Only the live site counts; logged-in admins and excluded devices never do.
 * Failure is silent: analytics must never affect the page.
 */
export function useAnalyticsBeacon(): void {
  const { pathname } = useLocation();
  const { isAdmin, loading: adminStatusLoading } = useAdminStatus();
  const lastSentRef = useRef<{ path: string; consent: string } | null>(null);
  // The view being measured right now: its id and its engagement clock.
  const viewRef = useRef<TrackedView | null>(null);
  // Beacons leave in order, so a first visit is given one visitor id only.
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const [consent, setConsent] = useState(getConsentState);

  useEffect(() => onConsentChange(() => setConsent(getConsentState())), []);

  useEffect(() => {
    forgetOldTracking();
    // Renews the visitor cookie after acceptance and deletes it otherwise.
    visitorTokenFor(consent);

    if (pathname.startsWith("/admin")) return;
    if (adminStatusLoading || isAdmin) return;
    if (typeof window !== "undefined" && !isTrackableHost(window.location.hostname, ALLOWED_HOSTS)) return;
    if (isDeviceExcluded()) return;

    const last = lastSentRef.current;
    if (last?.path === pathname && last.consent === consent) return;
    // Only the answer changed: tell the server, keep measuring this view.
    const samePage = last?.path === pathname;
    lastSentRef.current = { path: pathname, consent };

    let view: TrackedView | null = null;
    if (!samePage) {
      flushTrackedView(TRACK_URL, viewRef.current);
      view = { id: null, token: null, tracker: startEngagement(), pending: false };
      viewRef.current = view;
    }

    const referrer = document.referrer || "";
    const send = async () => {
      const country = await networkCountry();
      const visitorToken = visitorTokenFor(consent);
      const request = supabase.functions
        .invoke("track-visitor", {
          body: {
            pagePath: pathname,
            host: window.location.host,
            referrer,
            searchEngine: detectSearchEngine(referrer),
            consent,
            visitorToken,
            attribution: LANDING_TAGS,
            country,
            signals: collectSignals(),
          },
        })
        .then(
          (result) => {
            keepVisitorToken(result?.data?.visitorToken);
            if (view) applyViewReceipt(TRACK_URL, view, result?.data);
          },
          () => {},
        );
      // Only a request for a new id holds the next beacon back.
      if (visitorToken === "") await request;
    };
    queueRef.current = queueRef.current.then(send).catch(() => {});
  }, [pathname, isAdmin, adminStatusLoading, consent]);

  // Engagement leaves with the page: when the tab goes hidden and on
  // pagehide (tab close, navigation away). Totals are cumulative, so
  // sending twice is harmless; the server keeps the greatest values.
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") flushTrackedView(TRACK_URL, viewRef.current); };
    const onPageHide = () => flushTrackedView(TRACK_URL, viewRef.current);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, []);
}
