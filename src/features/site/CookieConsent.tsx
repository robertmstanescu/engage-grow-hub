/**
 * CookieConsent — the wide bottom banner and the Cookie settings panel
 * (owner, 30 Dec 2026). "Only necessary" and "Accept all" are the same size,
 * both solid, in two brand colours; nothing is switched on by ignoring it.
 * Everything starts on the page title's left edge (`.consent-inner`). The answer lives in
 * `lib/consent.ts`, which also tells Google Consent Mode, so Lovable's
 * analytics follows it. The footer's "Cookie Settings" reopens the panel
 * through the `tmc:open-consent` event.
 */
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { needsAnswer, onConsentChange, readChoice, saveChoices, type Choice } from "@/lib/consent";

type View = "closed" | "banner" | "settings";

const PRIVACY_URL = "/p/privacy-policy/";

/** Keep in step with what `services/analytics.ts` and `lib/consent.ts` store. */
const STORED = [
  { name: "Your choice", purpose: "Remembers your answer so we don't ask on every visit.", lifespan: "6 months if you refuse, 12 if you accept" },
  { name: "tmc_visitor_id", purpose: "Only if you accept: recognises this browser when you come back.", lifespan: "12 months" },
];

const buttonClass =
  "lg-tag min-h-11 flex-1 basis-0 sm:flex-none sm:w-60 whitespace-nowrap px-2 sm:px-6 py-2.5 rounded-full font-display text-micro uppercase tracking-[0.06em] sm:tracking-[0.12em] font-bold transition-opacity hover:opacity-90";
/* "Accept all" wears the deep violet so the eye goes there first; "Only
   necessary" is the same shape in gold (owner, 30 Dec 2026). */
const acceptStyle = { backgroundColor: "hsl(var(--primary))", color: "hsl(var(--primary-foreground))" };
const necessaryStyle = { backgroundColor: "hsl(var(--accent))", color: "hsl(var(--accent-foreground))" };

const privacyLink = (
  <a href={PRIVACY_URL} className="underline underline-offset-2">Privacy policy</a>
);

const globalPrivacyControl = () =>
  typeof navigator !== "undefined" && (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

const CookieConsent = () => {
  const [view, setView] = useState<View>("closed");
  const [analyticsOn, setAnalyticsOn] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timer: number | undefined;
    let alive = true;
    // Wait a moment so the banner does not compete with the first paint.
    void needsAnswer(["analytics"]).then((needed) => {
      if (alive && needed) timer = window.setTimeout(() => setView((v) => (v === "closed" ? "banner" : v)), 600);
    });
    const open = () => {
      setAnalyticsOn(readChoice("analytics") === "granted");
      setView("settings");
    };
    window.addEventListener("tmc:open-consent", open);
    // An answer given in another tab closes this banner too.
    const unsubscribe = onConsentChange(() => {
      window.clearTimeout(timer);
      if (readChoice("analytics") !== null) setView((v) => (v === "banner" ? "closed" : v));
    });
    return () => {
      alive = false;
      window.clearTimeout(timer);
      window.removeEventListener("tmc:open-consent", open);
      unsubscribe();
    };
  }, []);

  // Room under the page so the bar never covers the footer.
  useEffect(() => {
    const bar = barRef.current;
    if (view !== "banner" || !bar) return;
    // `--consent-height` lifts the admin's floating button above the bar.
    const root = document.documentElement;
    const pad = () => {
      document.body.style.paddingBottom = `${bar.offsetHeight}px`;
      root.style.setProperty("--consent-height", `${bar.offsetHeight}px`);
    };
    pad();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(pad);
    observer?.observe(bar);
    return () => {
      observer?.disconnect();
      document.body.style.paddingBottom = "";
      root.style.removeProperty("--consent-height");
    };
  }, [view]);

  const answer = (choice: Choice) => {
    saveChoices({ analytics: choice });
    setView("closed");
  };

  if (view === "closed") return null;

  if (view === "settings") {
    const blocked = globalPrivacyControl();
    return (
      <div
        role="dialog"
        aria-labelledby="cookie-settings-title"
        onKeyDown={(e) => { if (e.key === "Escape") setView("closed"); }}
        className="fixed z-[60] inset-x-3 bottom-3 mx-auto max-w-[520px] flex flex-col"
        style={{ maxHeight: "calc(100svh - 24px)" }}
      >
        <div data-solid="true" className="lg-light rounded-xl overflow-hidden flex flex-col min-h-0" style={{ color: "hsl(var(--foreground))" }}>
          <div className="flex items-center justify-between gap-3 px-5 py-3 flex-shrink-0" style={{ borderBottom: "1px solid hsl(var(--border))" }}>
            <h2 id="cookie-settings-title" className="font-display text-base font-bold" style={{ fontFamily: "var(--font-title)" }}>
              Cookie settings
            </h2>
            <button type="button" autoFocus onClick={() => setView("closed")} aria-label="Close" className="p-2 -mr-2 opacity-70 hover:opacity-100">
              <X size={18} />
            </button>
          </div>

          <div className="px-5 py-4 overflow-y-auto min-h-0 space-y-4 font-body text-mini leading-relaxed">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-bold">Necessary</p>
                <p style={{ color: "hsl(var(--muted-foreground))" }}>Keeps the site working and remembers your choice.</p>
              </div>
              <span className="flex-shrink-0 font-bold">Always on</span>
            </div>
            <div className="flex items-start justify-between gap-4">
              <label htmlFor="consent-analytics">
                <span className="block font-bold">Analytics, provided by this site and Lovable</span>
                <span className="block" style={{ color: "hsl(var(--muted-foreground))" }}>
                  Remembers this browser to see when people come back, and measures what gets clicked.
                </span>
              </label>
              <Switch id="consent-analytics" checked={!blocked && analyticsOn} disabled={blocked} onCheckedChange={setAnalyticsOn} />
            </div>
            <p style={{ color: "hsl(var(--muted-foreground))" }}>We count visits without identifying you.</p>
            {blocked ? <p>Your browser's privacy signal is on, so analytics stays off.</p> : null}

            <ul className="space-y-2">
              {STORED.map((item) => (
                <li key={item.name} className="rounded-lg p-3" style={{ backgroundColor: "hsl(var(--muted))" }}>
                  <p className="font-bold">{item.name}</p>
                  <p style={{ color: "hsl(var(--muted-foreground))" }}>{item.purpose} Kept {item.lifespan}.</p>
                </li>
              ))}
            </ul>
            <p>{privacyLink}</p>
          </div>

          <div className="px-5 py-3 flex justify-end flex-shrink-0" style={{ borderTop: "1px solid hsl(var(--border))" }}>
            <button type="button" className={buttonClass} style={acceptStyle} onClick={() => answer(!blocked && analyticsOn ? "granted" : "denied")}>
              Save choice
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={barRef} role="dialog" aria-labelledby="cookie-banner-title" className="fixed inset-x-0 bottom-0 z-[60]">
      <div
        data-solid="true"
        className="lg-light rounded-t-xl pt-4 sm:pt-5"
        style={{ color: "hsl(var(--foreground))", paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        <div className="consent-inner flex flex-col items-start gap-3">
          <div className="min-w-0">
            <h2 id="cookie-banner-title" className="font-display text-base font-bold leading-tight" style={{ fontFamily: "var(--font-title)" }}>
              Your visit, your choice
            </h2>
            <p className="font-body text-mini leading-relaxed mt-1 max-w-[96ch]">
              We count visits without identifying you. If you accept, we also remember this browser to see when people
              come back, and measure what gets clicked. This helps us improve the site. You can change your mind any time
              under Cookie settings at the bottom of any page. {privacyLink}
            </p>
          </div>
          <div className="flex w-full flex-wrap items-center gap-x-5 gap-y-1">
            <div className="flex w-full gap-3 sm:w-auto">
              <button type="button" className={buttonClass} style={necessaryStyle} onClick={() => answer("denied")}>
                Only necessary
              </button>
              <button type="button" className={buttonClass} style={acceptStyle} onClick={() => answer("granted")}>
                Accept all
              </button>
            </div>
            <button
              type="button"
              className="min-h-8 font-body text-mini underline underline-offset-2"
              onClick={() => { setAnalyticsOn(readChoice("analytics") === "granted"); setView("settings"); }}
            >
              Cookie settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CookieConsent;
