import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { fetchPublicSiteContentValue } from "@/services/publicSiteContent";
import { fetchBrandIdentity } from "@/hooks/useBrandSettings";
import { buildPageTitle } from "../../scripts/lib/seoTitle.mjs";
import { onConsentChange, readChoice } from "@/lib/consent";

/**
 * Resolve the canonical origin for outbound links / meta tags. We
 * prefer the brand-settings value an admin has configured; if absent
 * we fall back to the current `window.location.origin` so links still
 * work in any environment (preview, custom domain, lovable.app).
 */
const resolveCanonicalOrigin = (configured: string | undefined): string => {
  const trimmed = (configured || "").trim().replace(/\/+$/, "");
  if (trimmed) return trimmed;
  if (typeof window !== "undefined") return window.location.origin;
  return "";
};

const ensureTrailingSlash = (path: string) =>
  path.endsWith("/") ? path : `${path}/`;

/* Titles come from the ONE builder the prerender also uses (search plan
   US04): brand once at the end, 60 characters at most, search title then
   page title. */
interface PageMetaProps {
  title?: string;
  description?: string;
  ogImage?: string;
  suffix?: string;
  /** Open Graph object type. Use "article" for blog posts. */
  ogType?: "website" | "article";
  /**
   * Override the canonical URL's path — pass this whenever the SAME
   * content is reachable at more than one URL (e.g. CmsPage mounts at
   * /services/:slug, /p/:slug, AND bare /:slug), so every route that
   * matches a given piece of content points its canonical tag at ONE
   * preferred URL instead of self-canonicalizing to whatever route
   * happened to match. Defaults to `location.pathname` when omitted.
   */
  canonicalPath?: string;
  /**
   * When set, emits a schema.org `Service` JSON-LD block for this page
   * (e.g. a /services/:slug page). Deliberately only carries fields we
   * actually know are true — no fabricated address, phone or price —
   * so as not to ship structured data Google's Rich Results validator
   * (or a user comparing it to the real business) would flag as wrong.
   */
  serviceSchema?: { name: string; description?: string };
  /**
   * Question/answer pairs pulled from this page's FAQ row(s), for a
   * `FAQPage` JSON-LD block — free eligibility for Google's expandable
   * FAQ rich result. Pass `undefined`/empty when the page has no FAQ row.
   */
  faqSchema?: { question: string; answer: string }[];
  /**
   * The page's position in the site hierarchy, root first, for a
   * `BreadcrumbList` JSON-LD block — e.g.
   * `[{ name: "Home", path: "/" }, { name: "Services", path: "/services/" }, { name: "Fractional HRBP" }]`.
   * Omit `path` on the last (current) entry.
   */
  breadcrumbs?: { name: string; path?: string }[];
}

/**
 * Sitewide social-preview image. Lives in `public/` so it resolves at the
 * site root; we make it absolute below because crawlers reject relative
 * og:image URLs. Used whenever a page has no image of its own.
 */
const DEFAULT_OG_IMAGE_PATH = "/og-image.jpg";

/* ─────────────────────────────────────────────────────────────────────
   GLOBAL HEAD INJECTOR
   ─────────────────────────────────────────────────────────────────────
   Loads the `global_seo_tags` row from site_content ONCE per session and
   programmatically appends the official tracking snippets to <head>.
   We tag every injected element with `data-mc-injected` so the cleanup
   path (and HMR) doesn't accumulate duplicates.
   ───────────────────────────────────────────────────────────────────── */

interface GlobalTags {
  social_prefix?: string;
  tracking?: { ga4?: string; meta_pixel?: string; linkedin_partner?: string };
  organization?: { legal_name?: string; type?: string; social_links?: string[]; service_areas?: string[] };
  json_ld_organization?: string;
  custom_head_scripts?: string;
}

let globalTagsCache: GlobalTags | null = null;
let globalTagsPromise: Promise<GlobalTags> | null = null;
let analyticsTagsInjected = false;
let adTagsInjected = false;

const loadGlobalTags = (): Promise<GlobalTags> => {
  if (globalTagsCache) return Promise.resolve(globalTagsCache);
  if (globalTagsPromise) return globalTagsPromise;
  globalTagsPromise = (async () => {
    try {
      const content = await fetchPublicSiteContentValue<GlobalTags>("global_seo_tags");
      globalTagsCache = content || {};
      return globalTagsCache;
    } catch {
      globalTagsCache = {};
      return {};
    }
  })();
  return globalTagsPromise;
};

const injectScript = (id: string, attrs: Record<string, string>, body?: string) => {
  if (document.getElementById(id)) return;
  const s = document.createElement("script");
  s.id = id;
  s.setAttribute("data-mc-injected", "true");
  Object.entries(attrs).forEach(([k, v]) => s.setAttribute(k, v));
  if (body) s.text = body;
  document.head.appendChild(s);
};

/**
 * US07: GA4 loads only after analytics is accepted; the Meta Pixel and
 * LinkedIn tag only after advertising is, which the banner does not offer
 * today, so they stay off (owner, 30 Dec 2026). Accepting later, on any
 * page, loads GA4 at once.
 */
export const injectTrackers = (tags: GlobalTags) => {
  if (!analyticsTagsInjected && readChoice("analytics") === "granted") {
    analyticsTagsInjected = true;
    injectAnalyticsTags(tags);
  }
  if (!adTagsInjected && readChoice("advertising") === "granted") {
    adTagsInjected = true;
    injectAdTags(tags);
  }
};

const injectAnalyticsTags = (tags: GlobalTags) => {
  const ga4 = tags.tracking?.ga4?.trim();
  if (ga4) {
    injectScript("mc-ga4-loader", { async: "", src: `https://www.googletagmanager.com/gtag/js?id=${ga4}` });
    injectScript(
      "mc-ga4-init",
      {},
      `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4}');`,
    );
  }
};

const injectAdTags = (tags: GlobalTags) => {
  const pixel = tags.tracking?.meta_pixel?.trim();
  if (pixel) {
    injectScript(
      "mc-meta-pixel",
      {},
      `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixel}');fbq('track','PageView');`,
    );
  }

  const li = tags.tracking?.linkedin_partner?.trim();
  if (li) {
    injectScript(
      "mc-linkedin-init",
      {},
      `_linkedin_partner_id="${li}";window._linkedin_data_partner_ids=window._linkedin_data_partner_ids||[];window._linkedin_data_partner_ids.push(_linkedin_partner_id);`,
    );
    injectScript(
      "mc-linkedin-loader",
      {},
      `(function(l){if(!l){window.lintrk=function(a,b){window.lintrk.q.push([a,b])};window.lintrk.q=[]}var s=document.getElementsByTagName("script")[0];var b=document.createElement("script");b.type="text/javascript";b.async=true;b.src="https://snap.licdn.com/li.lms-analytics/insight.min.js";s.parentNode.insertBefore(b,s)})(window.lintrk);`,
    );
  }
};

let consentListening = false;
/** Load the trackers the moment the visitor accepts, without a reload. */
const listenForConsent = () => {
  if (consentListening || typeof window === "undefined") return;
  consentListening = true;
  onConsentChange(() => {
    if (globalTagsCache) injectTrackers(globalTagsCache);
  });
};

const injectGlobalScripts = (tags: GlobalTags, canonicalOrigin: string) => {
  injectTrackers(tags);
  listenForConsent();

  // JSON-LD Organization schema (auto-built from structured fields if no override)
  const org = tags.organization;
  let jsonLd = tags.json_ld_organization?.trim();
  if (!jsonLd && org?.legal_name) {
    jsonLd = JSON.stringify({
      "@context": "https://schema.org",
      "@type": org.type || "Organization",
      name: org.legal_name,
      url: canonicalOrigin,
      ...(Array.isArray(org.social_links) && org.social_links.filter(Boolean).length
        ? { sameAs: org.social_links.filter(Boolean) }
        : {}),
    });
  }
  // The server's entity graph already names the company (US05).
  const hasGraph = !!document.querySelector('script[type="application/ld+json"][data-prerender="graph"]');
  if (jsonLd && !hasGraph && !document.getElementById("mc-jsonld-org")) {
    const s = document.createElement("script");
    s.id = "mc-jsonld-org";
    s.type = "application/ld+json";
    s.setAttribute("data-mc-injected", "true");
    s.text = jsonLd;
    document.head.appendChild(s);
  }
};

/**
 * Decide what happens to the server's per-page JSON-LD (US03). When every
 * block was written for `path`, they stay and the caller adds nothing.
 * Otherwise (a later page, or an older build's unmarked blocks) they go.
 * The sitewide entity graph (`data-prerender="graph"`) always stays.
 */
export const keepPrerenderedLd = (path: string): boolean => {
  const blocks = Array.from(
    document.querySelectorAll<HTMLScriptElement>('script[type="application/ld+json"][data-prerender]'),
  ).filter((n) => n.getAttribute("data-prerender") !== "graph");
  if (!blocks.length) return false;
  if (blocks.every((n) => n.getAttribute("data-prerender") === "page" && n.getAttribute("data-path") === path)) return true;
  blocks.forEach((n) => n.remove());
  return false;
};

const SERVICE_JSONLD_ID = "mc-jsonld-service";
const FAQ_JSONLD_ID = "mc-jsonld-faq";
const BREADCRUMB_JSONLD_ID = "mc-jsonld-breadcrumb";

const usePageMeta = ({ title, description, ogImage, suffix, ogType = "website", canonicalPath, serviceSchema, faqSchema, breadcrumbs }: PageMetaProps) => {
  const location = useLocation();
  // Depend on content, not identity — callers pass a fresh array literal
  // on every render, which would otherwise re-run this effect (and
  // re-fetch brand identity) on every render regardless of whether the
  // FAQ content actually changed.
  const faqSchemaKey = faqSchema && faqSchema.length > 0 ? JSON.stringify(faqSchema) : undefined;
  const breadcrumbsKey = breadcrumbs && breadcrumbs.length > 0 ? JSON.stringify(breadcrumbs) : undefined;

  useEffect(() => {
    if (typeof document === "undefined") return;

    // US03: on the page the visitor opened, the server's structured data
    // stays exactly as it was served, so a crawler that runs the app sees
    // the same @ids and types as one that does not. After a move to another
    // page those blocks go and the app writes its own.
    const keepServerLd = keepPrerenderedLd(ensureTrailingSlash(canonicalPath ?? location.pathname));

    let cancelled = false;

    Promise.all([loadGlobalTags(), fetchBrandIdentity()]).then(([tags, identity]) => {
      if (cancelled) return;
      const canonicalOrigin = resolveCanonicalOrigin(identity.canonicalOrigin);
      injectGlobalScripts(tags, canonicalOrigin);

      const prefix = tags.social_prefix?.trim() || "";
      // `suffix` replaces the brand only when a page asks for it.
      const pageTitle = buildPageTitle({ searchTitle: title, brand: suffix?.trim() || identity.brandName });

      const socialTitle = prefix ? `${prefix}${pageTitle}` : pageTitle;
      document.title = pageTitle;

      const canonicalUrl = `${canonicalOrigin}${ensureTrailingSlash(canonicalPath ?? location.pathname)}`;

      const setMeta = (name: string, content: string, property?: boolean) => {
        if (!content) return;
        const attr = property ? "property" : "name";
        let el = document.querySelector(`meta[${attr}="${name}"]`);
        if (!el) { el = document.createElement("meta"); el.setAttribute(attr, name); document.head.appendChild(el); }
        el.setAttribute("content", content);
      };

      // Canonical link
      let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!canonical) {
        canonical = document.createElement("link");
        canonical.setAttribute("rel", "canonical");
        document.head.appendChild(canonical);
      }
      canonical.setAttribute("href", canonicalUrl);

      // Resolve the preview image: page-specific first, then the sitewide
      // fallback. Always absolute — relative og:image URLs are ignored by
      // Facebook, LinkedIn, Slack and X.
      const rawImage = ogImage || DEFAULT_OG_IMAGE_PATH;
      const socialImage = /^https?:\/\//i.test(rawImage)
        ? rawImage
        : `${canonicalOrigin}${rawImage.startsWith("/") ? "" : "/"}${rawImage}`;

      if (description) setMeta("description", description);
      setMeta("og:type", ogType, true);
      setMeta("og:title", socialTitle, true);
      if (description) setMeta("og:description", description, true);
      setMeta("og:image", socialImage, true);
      setMeta("og:url", canonicalUrl, true);
      setMeta("twitter:card", "summary_large_image");
      setMeta("twitter:title", socialTitle);
      if (description) setMeta("twitter:description", description);
      setMeta("twitter:image", socialImage);

      // The server's blocks already describe this page: add nothing beside them.
      if (keepServerLd) return;

      // Per-page Service schema (only while this page actually is one —
      // removed again the moment the route navigates away from it).
      let serviceScript = document.getElementById(SERVICE_JSONLD_ID) as HTMLScriptElement | null;
      if (serviceSchema?.name) {
        if (!serviceScript) {
          serviceScript = document.createElement("script");
          serviceScript.id = SERVICE_JSONLD_ID;
          serviceScript.type = "application/ld+json";
          document.head.appendChild(serviceScript);
        }
        const areas = (tags.organization?.service_areas || []).map((s) => s.trim()).filter(Boolean);
        serviceScript.text = JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Service",
          name: serviceSchema.name,
          ...(serviceSchema.description ? { description: serviceSchema.description } : {}),
          url: canonicalUrl,
          provider: { "@id": `${canonicalOrigin}/#organization` },
          ...(areas.length ? { areaServed: areas.map((name) => ({ "@type": "Place", name })) } : {}),
        });
      } else {
        serviceScript?.remove();
      }

      // Per-page FAQ schema — same create/update/remove pattern as
      // Service above, keyed off whether this page's rows include a
      // FAQ widget right now.
      let faqScript = document.getElementById(FAQ_JSONLD_ID) as HTMLScriptElement | null;
      if (faqSchema && faqSchema.length > 0) {
        if (!faqScript) {
          faqScript = document.createElement("script");
          faqScript.id = FAQ_JSONLD_ID;
          faqScript.type = "application/ld+json";
          document.head.appendChild(faqScript);
        }
        faqScript.text = JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqSchema.map(({ question, answer }) => ({
            "@type": "Question",
            name: question,
            acceptedAnswer: { "@type": "Answer", text: answer },
          })),
        });
      } else {
        faqScript?.remove();
      }

      // Per-page breadcrumb schema — same create/update/remove pattern.
      let breadcrumbScript = document.getElementById(BREADCRUMB_JSONLD_ID) as HTMLScriptElement | null;
      if (breadcrumbs && breadcrumbs.length > 1) {
        if (!breadcrumbScript) {
          breadcrumbScript = document.createElement("script");
          breadcrumbScript.id = BREADCRUMB_JSONLD_ID;
          breadcrumbScript.type = "application/ld+json";
          document.head.appendChild(breadcrumbScript);
        }
        breadcrumbScript.text = JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: breadcrumbs.map((crumb, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: crumb.name,
            ...(crumb.path ? { item: `${canonicalOrigin}${crumb.path}` } : {}),
          })),
        });
      } else {
        breadcrumbScript?.remove();
      }
    });

    return () => {
      cancelled = true;
    };
    // faqSchemaKey (declared above the effect) is the deliberate
    // content-based substitute for faqSchema itself — see its comment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, description, ogImage, suffix, ogType, canonicalPath, serviceSchema?.name, serviceSchema?.description, faqSchemaKey, breadcrumbsKey, location.pathname]);
};

export default usePageMeta;
