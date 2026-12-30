/**
 * ─────────────────────────────────────────────────────────────────────────
 * SeoMaster.tsx — Centralized SEO control surface
 * ─────────────────────────────────────────────────────────────────────────
 *
 * WHAT THIS IS (for the junior engineer)
 * ──────────────────────────────────────
 * One screen that gives admins god-mode visibility over every SEO-critical
 * field on the site, plus a single place to edit the global metadata that
 * applies to ALL pages (custom <head> scripts, JSON-LD organization schema,
 * social-share prefix).
 *
 * It splits into TWO sub-views, toggled by a tab strip:
 *
 *   1. PAGE CHECKS (was "Headings audit")
 *      ─────────────────────
 *      `seo/PageChecks.tsx`. One line per page with a score and what is
 *      still open; "Fix" opens each check with why it matters, what to
 *      do and the box to fix it (search title, description, plain answer,
 *      AI summary), plus a live Google preview and the page's heading
 *      outline. The rules and their words live in `seoHeadings.ts`.
 *
 *   2. GLOBAL METADATA (Atypical Tags)
 *      ─────────────────────────────────
 *      Three free-text fields persisted to a single row in the
 *      `site_content` table under the new section_key
 *      `global_seo_tags`. Field shape:
 *
 *        {
 *          custom_head_scripts: string,    // raw HTML/JS pasted into <head>
 *          json_ld_organization: string,   // JSON-LD blob (validated as JSON)
 *          social_prefix: string,          // og:title / twitter:title prefix
 *        }
 *
 *      We use the standard publishSection helper so the values land in
 *      both `content` and `draft_content` immediately (no draft/publish
 *      cycle needed for global meta — the cost of getting it wrong is
 *      tiny and admins want the change to take effect right away).
 *
 *      Wiring these values into actual <head> tags is the responsibility
 *      of `usePageMeta` / index.html — this file only persists them.
 *
 * WHY ONE COMPONENT INSTEAD OF TWO ROUTES?
 * ────────────────────────────────────────
 * The dashboard's "CONFIGURE" group is meant to host single-tab admin
 * tools. Splitting headings audit and global tags into two sidebar items
 * would dilute discoverability — both are "SEO settings" in the user's
 * mental model. The internal tab strip below keeps them grouped while
 * preserving distinct UI surfaces.
 * ─────────────────────────────────────────────────────────────────────────
 */

import { useEffect, useState } from "react";
import { Loader2, Search, Globe, Code2, ChevronDown, ChevronRight, Plus, Trash2, BarChart3, Building2, AlertCircle } from "lucide-react";
import { invalidateSiteContent } from "@/hooks/useSiteContent";
import { fetchSection, publishSection } from "@/services/siteContent";
import { runDbAction } from "@/services/db-helpers";
import SearchPerformance from "./SearchPerformance";
import PageChecks from "./seo/PageChecks";

/* ═════════════════════════════════════════════════════════════════════
   TYPES
   ═════════════════════════════════════════════════════════════════════ */

type TabKey = "headings" | "global" | "search";

/**
 * Global SEO tags shape.
 *
 * Templated fields (NEW)
 * ──────────────────────
 *   tracking.ga4              — Google Analytics 4 measurement ID (G-XXXXX)
 *   tracking.meta_pixel       — Meta (Facebook) Pixel ID (numeric)
 *   tracking.linkedin_partner — LinkedIn Insight Tag Partner ID
 *   organization.legal_name   — Legal entity name (used in JSON-LD)
 *   organization.type         — Schema.org Organization subtype
 *   organization.social_links — Array of profile URLs (sameAs in JSON-LD)
 *   organization.service_areas — Cities/regions you serve (areaServed in
 *                                each service page's Service JSON-LD)
 *
 * Free-text legacy fields (preserved)
 * ───────────────────────────────────
 *   custom_head_scripts       — Raw <head> escape hatch (advanced users only)
 *   json_ld_organization      — Raw JSON-LD override (rare; usually auto-built)
 *   social_prefix             — og:title / twitter:title prefix
 */
interface GlobalSeoTags {
  custom_head_scripts: string;
  json_ld_organization: string;
  social_prefix: string;
  tracking: {
    ga4: string;
    meta_pixel: string;
    linkedin_partner: string;
  };
  organization: {
    legal_name: string;
    type: string;
    social_links: string[];
    service_areas: string[];
  };
}

const EMPTY_GLOBAL: GlobalSeoTags = {
  custom_head_scripts: "",
  json_ld_organization: "",
  social_prefix: "",
  tracking: { ga4: "", meta_pixel: "", linkedin_partner: "" },
  organization: { legal_name: "", type: "Organization", social_links: [], service_areas: [] },
};

/** Schema.org Organization subtypes — covers most business shapes. */
const ORG_TYPES = [
  "Organization",
  "Corporation",
  "LocalBusiness",
  "EducationalOrganization",
  "GovernmentOrganization",
  "NGO",
  "NewsMediaOrganization",
  "PerformingGroup",
  "SportsOrganization",
] as const;

const GLOBAL_SEO_KEY = "global_seo_tags";

/* ═════════════════════════════════════════════════════════════════════
   COMPONENT
   ═════════════════════════════════════════════════════════════════════ */

/** `?view=search` opens the Search performance view (Settings → Search engines links here). */
const initialTab = (): TabKey => {
  try {
    const v = new URLSearchParams(window.location.search).get("view");
    return v === "search" || v === "global" ? v : "headings";
  } catch { return "headings"; }
};

const SeoMaster = () => {
  const [tab, setTab] = useState<TabKey>(initialTab);

  return (
    <div className="space-y-6">
      {/* Plain words first (owner, 18 Dec 2026): what this screen is for and where to start. */}
      <header className="space-y-1">
        <h1 className="font-display text-2xl font-bold text-foreground">SEO checks</h1>
        <p className="font-body text-sm text-muted-foreground">
          How each page shows up in Google and AI answers. Start with <strong>Page checks</strong>: every page gets a short list of checks, and each one you have not passed tells you what to do, with the box to fix it.
        </p>
      </header>

      {/* ── Tab strip ─────────────────────────────────────────────── */}
      <div className="flex gap-1 border-b border-border">
        <TabButton active={tab === "headings"} onClick={() => setTab("headings")} icon={Search}>
          Page checks
        </TabButton>
        <TabButton active={tab === "global"} onClick={() => setTab("global")} icon={Globe}>
          Site-wide settings
        </TabButton>
        <TabButton active={tab === "search"} onClick={() => setTab("search")} icon={BarChart3}>
          Search performance
        </TabButton>
      </div>

      {tab === "headings" ? <PageChecks /> : tab === "global" ? <GlobalMetadata /> : <SearchPerformance />}
    </div>
  );
};

/* ═════════════════════════════════════════════════════════════════════
   TAB BUTTON
   ═════════════════════════════════════════════════════════════════════ */

const TabButton = ({
  active,
  onClick,
  icon: Icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof Search;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={[
      "flex items-center gap-2 px-4 py-2 font-body text-sm border-b-2 -mb-px transition-colors",
      active
        ? "border-secondary text-foreground"
        : "border-transparent text-muted-foreground hover:text-foreground",
    ].join(" ")}
  >
    <Icon size={14} />
    {children}
  </button>
);

/* ═════════════════════════════════════════════════════════════════════
   GLOBAL METADATA VIEW
   ─────────────────────────────────────────────────────────────────────
   Loads / saves the `global_seo_tags` row in site_content. We use
   `publishSection` (not `saveDraft`) because global meta has no notion
   of "draft vs. live" — admins expect the change to take effect now.
   ═════════════════════════════════════════════════════════════════════ */

const GlobalMetadata = () => {
  const [data, setData] = useState<GlobalSeoTags>(EMPTY_GLOBAL);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [jsonError, setJsonError] = useState<string | null>(null);

  // Initial load — deep-merge to ensure nested defaults exist even if the
  // saved row predates the templated schema.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: row } = await fetchSection<Partial<GlobalSeoTags>>(GLOBAL_SEO_KEY);
      if (cancelled) return;
      if (row?.content) {
        const c = row.content as Partial<GlobalSeoTags>;
        setData({
          ...EMPTY_GLOBAL,
          ...c,
          tracking: { ...EMPTY_GLOBAL.tracking, ...(c.tracking || {}) },
          organization: {
            ...EMPTY_GLOBAL.organization,
            ...(c.organization || {}),
            social_links: Array.isArray(c.organization?.social_links) ? c.organization!.social_links : [],
            service_areas: Array.isArray(c.organization?.service_areas) ? c.organization!.service_areas : [],
          },
        });
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /**
   * Validate JSON-LD before saving. We don't block the save (admins
   * sometimes paste partial schemas while iterating) but we DO surface
   * the parser error so they can spot typos.
   */
  const validateJsonLd = (value: string): string | null => {
    if (!value.trim()) return null;
    try {
      JSON.parse(value);
      return null;
    } catch (err: any) {
      return `Invalid JSON: ${err.message}`;
    }
  };

  const handleSave = async () => {
    setJsonError(validateJsonLd(data.json_ld_organization));
    await runDbAction({
      action: () => publishSection(GLOBAL_SEO_KEY, data),
      setLoading: setSaving,
      successMessage: "Global SEO tags saved",
      errorMessage: "Failed to save global SEO tags",
    });
    invalidateSiteContent(GLOBAL_SEO_KEY);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 size={18} className="animate-spin mr-2" />
        <span className="font-body text-sm">Loading global metadata…</span>
      </div>
    );
  }

  // Defensive accessors: if a stale state shape (e.g., from HMR or
  // legacy DB row) ever leaves `tracking` / `organization` undefined,
  // the renderer below would crash on `data.tracking.ga4`. Pull through
  // `EMPTY_GLOBAL` defaults so the UI always has something to bind to.
  const tracking = data.tracking ?? EMPTY_GLOBAL.tracking;
  const organization = {
    ...EMPTY_GLOBAL.organization,
    ...(data.organization ?? {}),
    social_links: Array.isArray(data.organization?.social_links)
      ? data.organization!.social_links
      : [],
    service_areas: Array.isArray(data.organization?.service_areas)
      ? data.organization!.service_areas
      : [],
  };

  const setTracking = (k: keyof GlobalSeoTags["tracking"], v: string) =>
    setData({ ...data, tracking: { ...tracking, [k]: v } });

  const setOrg = <K extends keyof GlobalSeoTags["organization"]>(
    k: K,
    v: GlobalSeoTags["organization"][K],
  ) => setData({ ...data, organization: { ...organization, [k]: v } });

  const updateSocialLink = (i: number, value: string) => {
    const next = [...organization.social_links];
    next[i] = value;
    setOrg("social_links", next);
  };
  const addSocialLink = () => setOrg("social_links", [...organization.social_links, ""]);
  const removeSocialLink = (i: number) =>
    setOrg("social_links", organization.social_links.filter((_, j) => j !== i));

  const updateServiceArea = (i: number, value: string) => {
    const next = [...organization.service_areas];
    next[i] = value;
    setOrg("service_areas", next);
  };
  const addServiceArea = () => setOrg("service_areas", [...organization.service_areas, ""]);
  const removeServiceArea = (i: number) =>
    setOrg("service_areas", organization.service_areas.filter((_, j) => j !== i));

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="bg-muted/20 border border-border rounded-lg p-4 space-y-1">
        <div className="font-body text-xs text-muted-foreground flex items-center gap-2">
          <Code2 size={12} />
          Stored at <code className="px-1 py-0.5 rounded bg-background text-foreground">site_content.{GLOBAL_SEO_KEY}</code>
        </div>
        <p className="font-body text-xs text-muted-foreground">
          These values are global — they apply to every public page. Saving here writes to both <code>content</code> and{" "}
          <code>draft_content</code> so the change is live immediately.
        </p>
      </div>

      {/* ── TRACKING IDs ──────────────────────────────────────────────
          Replace the old "paste raw scripts" UX with three labelled
          inputs. The wiring code (in usePageMeta / index.html) reads
          these IDs and constructs the official snippet — no user-pasted
          markup means no XSS risk and no malformed tags. */}
      <section className="space-y-3 border border-border rounded-lg p-4 bg-card">
        <header className="flex items-center gap-2">
          <BarChart3 size={14} className="text-secondary" />
          <h3 className="font-display text-sm uppercase tracking-wider text-foreground">Tracking IDs</h3>
          <span
            className="font-body text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-secondary/15 text-secondary border border-secondary/30"
            title="These IDs are auto-injected into the live site <head> via usePageMeta."
          >
            Live
          </span>
        </header>
        <p className="font-body text-[11px] text-muted-foreground">
          Enter only the ID — we generate the official snippet for each platform automatically.
        </p>
        <Field label="Google Analytics 4 (Measurement ID)" hint="Format: G-XXXXXXXXXX">
          <input
            type="text"
            value={tracking.ga4}
            onChange={(e) => setTracking("ga4", e.target.value.trim())}
            placeholder="G-XXXXXXXXXX"
            spellCheck={false}
            className="w-full px-3 py-2 rounded-lg font-body text-sm bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-secondary"
          />
        </Field>
        <Field label="Meta Pixel ID" hint="Stays off: the cookie banner does not ask for advertising consent.">
          <input
            type="text"
            value={tracking.meta_pixel}
            onChange={(e) => setTracking("meta_pixel", e.target.value.trim())}
            placeholder="1234567890"
            spellCheck={false}
            className="w-full px-3 py-2 rounded-lg font-body text-sm bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-secondary"
          />
        </Field>
        <Field label="LinkedIn Partner ID" hint="Stays off: the cookie banner does not ask for advertising consent.">
          <input
            type="text"
            value={tracking.linkedin_partner}
            onChange={(e) => setTracking("linkedin_partner", e.target.value.trim())}
            placeholder="1234567"
            spellCheck={false}
            className="w-full px-3 py-2 rounded-lg font-body text-sm bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-secondary"
          />
        </Field>
      </section>

      {/* ── BRAND IDENTITY (JSON-LD source) ──────────────────────────
          Templated fields drive the Organization JSON-LD blob that
          renders into <head>. Admins fill structured fields; the public
          renderer (or a build step) assembles the schema.org payload. */}
      <section className="space-y-3 border border-border rounded-lg p-4 bg-card">
        <header className="flex items-center gap-2">
          <Building2 size={14} className="text-secondary" />
          <h3 className="font-display text-sm uppercase tracking-wider text-foreground">Brand Identity Schema</h3>
        </header>
        <p className="font-body text-[11px] text-muted-foreground">
          Used to build a schema.org Organization JSON-LD tag — helps Google's Knowledge Graph and AI assistants understand who you are.
        </p>
        <Field label="Legal Name" hint="The official registered business name.">
          <input
            type="text"
            value={organization.legal_name}
            onChange={(e) => setOrg("legal_name", e.target.value)}
            placeholder="The Magic Coffin Ltd."
            className="w-full px-3 py-2 rounded-lg font-body text-sm bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-secondary"
          />
        </Field>
        <Field label="Organization Type" hint="Schema.org subtype that best describes your entity.">
          <select
            value={organization.type}
            onChange={(e) => setOrg("type", e.target.value)}
            className="w-full px-3 py-2 rounded-lg font-body text-sm bg-background border border-border text-foreground focus:outline-none focus:border-secondary"
          >
            {ORG_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </Field>
        <Field
          label="Social Profile Links"
          hint="Each URL becomes a sameAs entry in the JSON-LD schema. LinkedIn, Twitter/X, Instagram, YouTube, etc."
        >
          <div className="space-y-2">
            {organization.social_links.length === 0 && (
              <p className="font-body text-[11px] italic text-muted-foreground">No social profiles yet.</p>
            )}
            {organization.social_links.map((url, i) => (
              <div key={i} className="flex gap-2">
                <input
                  type="url"
                  value={url}
                  onChange={(e) => updateSocialLink(i, e.target.value)}
                  placeholder="https://linkedin.com/company/…"
                  className="flex-1 px-3 py-2 rounded-lg font-body text-sm bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-secondary"
                />
                <button
                  type="button"
                  onClick={() => removeSocialLink(i)}
                  className="p-2 rounded-lg border border-border text-destructive hover:bg-destructive/10"
                  aria-label="Remove link"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addSocialLink}
              className="inline-flex items-center gap-1.5 font-body text-[11px] uppercase tracking-wider px-3 py-1.5 rounded-md border border-secondary/40 text-secondary hover:bg-secondary/10"
            >
              <Plus size={12} /> Add Link
            </button>
          </div>
        </Field>
        <Field
          label="Service Areas"
          hint={'Where you serve clients — "Worldwide" and/or specific countries or regions (e.g. "United States", "Western Europe", "Australia"). Added as areaServed on every /services/ page\'s Service schema. Avoid piling on every place you have ever worked with — a handful of true, meaningful entries reads better to Google than a long list.'}
        >
          <div className="space-y-2">
            {organization.service_areas.length === 0 && (
              <p className="font-body text-[11px] italic text-muted-foreground">No service areas yet — schema will omit areaServed.</p>
            )}
            {organization.service_areas.map((city, i) => (
              <div key={i} className="flex gap-2">
                <input
                  type="text"
                  value={city}
                  onChange={(e) => updateServiceArea(i, e.target.value)}
                  placeholder="Worldwide"
                  className="flex-1 px-3 py-2 rounded-lg font-body text-sm bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-secondary"
                />
                <button
                  type="button"
                  onClick={() => removeServiceArea(i)}
                  className="p-2 rounded-lg border border-border text-destructive hover:bg-destructive/10"
                  aria-label="Remove service area"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addServiceArea}
              className="inline-flex items-center gap-1.5 font-body text-[11px] uppercase tracking-wider px-3 py-1.5 rounded-md border border-secondary/40 text-secondary hover:bg-secondary/10"
            >
              <Plus size={12} /> Add City
            </button>
          </div>
        </Field>
      </section>

      {/* ── SOCIAL SHARING ───────────────────────────────────────── */}
      <section className="space-y-3 border border-border rounded-lg p-4 bg-card">
        <header className="flex items-center gap-2">
          <Globe size={14} className="text-secondary" />
          <h3 className="font-display text-sm uppercase tracking-wider text-foreground">Social Sharing</h3>
        </header>
        <Field
          label="Global Social Sharing Prefix"
          hint="Prepended to og:title and twitter:title for every shared link. Example: 'The Magic Coffin · '"
        >
          <input
            type="text"
            value={data.social_prefix}
            onChange={(e) => setData({ ...data, social_prefix: e.target.value })}
            maxLength={60}
            placeholder="The Magic Coffin · "
            className="w-full px-3 py-2 rounded-lg font-body text-sm bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-secondary"
          />
          <div className="font-body text-[10px] text-muted-foreground mt-1">{data.social_prefix.length}/60</div>
        </Field>
      </section>

      {/* ── ESCAPE HATCH (collapsed by default) ──────────────────────
          The original raw <head> + JSON-LD textareas live behind a
          disclosure. Most admins should never need to open this. */}
      <AdvancedRawScripts
        data={data}
        setData={setData}
        jsonError={jsonError}
        setJsonError={setJsonError}
        validateJsonLd={validateJsonLd}
      />

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2 rounded-lg font-body text-sm bg-secondary text-secondary-foreground hover:opacity-90 disabled:opacity-50 transition-opacity flex items-center gap-2"
        >
          {saving && <Loader2 size={14} className="animate-spin" />}
          Save Global Metadata
        </button>
      </div>
    </div>
  );
};

/* ═════════════════════════════════════════════════════════════════════
   ADVANCED ESCAPE HATCH
   ─────────────────────────────────────────────────────────────────────
   Power-user disclosure. Hidden by default so the templated UX stays
   uncluttered. Opens to reveal the raw textareas the previous version
   showed unconditionally — useful when an admin needs a script the
   templates don't cover yet, or wants to override the auto-generated
   JSON-LD entirely.
   ═════════════════════════════════════════════════════════════════════ */

const AdvancedRawScripts = ({
  data,
  setData,
  jsonError,
  setJsonError,
  validateJsonLd,
}: {
  data: GlobalSeoTags;
  setData: (next: GlobalSeoTags) => void;
  jsonError: string | null;
  setJsonError: (v: string | null) => void;
  validateJsonLd: (v: string) => string | null;
}) => {
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronDown : ChevronRight;

  return (
    <section className="border border-dashed border-border rounded-lg bg-muted/10">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-muted/30 transition-colors rounded-lg"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2">
          <Chevron size={14} className="text-muted-foreground" />
          <Code2 size={14} className="text-muted-foreground" />
          <span className="font-display text-sm uppercase tracking-wider text-foreground">Advanced: Raw Head Scripts</span>
        </span>
        <span className="font-body text-[10px] uppercase tracking-wider text-muted-foreground">
          Power users only
        </span>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-4">
          <p className="font-body text-[11px] text-muted-foreground">
            Use these escape hatches only when the templated fields above can't express what you need. Pasted markup is rendered verbatim into <code>&lt;head&gt;</code>.
          </p>

          <Field
            label="Custom Scripts (Head)"
            hint="Raw HTML/JS injected into <head> on every page. For verification meta tags or scripts the templates don't cover."
          >
            <textarea
              value={data.custom_head_scripts}
              onChange={(e) => setData({ ...data, custom_head_scripts: e.target.value })}
              rows={6}
              spellCheck={false}
              placeholder={`<meta name="google-site-verification" content="..." />\n<script>...</script>`}
              className="w-full px-3 py-2 rounded-lg font-mono text-xs bg-card border border-border text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-secondary resize-y"
            />
          </Field>

          <Field
            label="JSON-LD Schema (Override)"
            hint="Optional. Overrides the auto-generated Organization schema built from Brand Identity above. Validated as JSON on save."
            error={jsonError}
          >
            <textarea
              value={data.json_ld_organization}
              onChange={(e) => {
                setData({ ...data, json_ld_organization: e.target.value });
                setJsonError(null);
              }}
              onBlur={() => setJsonError(validateJsonLd(data.json_ld_organization))}
              rows={10}
              spellCheck={false}
              placeholder={`{\n  "@context": "https://schema.org",\n  "@type": "Organization",\n  "name": "The Magic Coffin"\n}`}
              className="w-full px-3 py-2 rounded-lg font-mono text-xs bg-card border border-border text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-secondary resize-y"
            />
          </Field>
        </div>
      )}
    </section>
  );
};

/* ═════════════════════════════════════════════════════════════════════
   FIELD WRAPPER
   ═════════════════════════════════════════════════════════════════════ */

const Field = ({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
}) => (
  <div className="space-y-1.5">
    <label className="font-body text-xs uppercase tracking-wider font-medium text-foreground block">
      {label}
    </label>
    {children}
    {error ? (
      <div className="font-body text-xs text-destructive flex items-center gap-1">
        <AlertCircle size={11} /> {error}
      </div>
    ) : hint ? (
      <p className="font-body text-[11px] text-muted-foreground leading-relaxed">{hint}</p>
    ) : null}
  </div>
);

export default SeoMaster;
