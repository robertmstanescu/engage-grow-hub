import { PILLAR_COLORS } from "@/lib/constants/pillarColors";
import { splitBadgePrice } from "./heroBadgeText";
import { useEffect, useRef } from "react";
import { safeHref } from "@/services/safeHref";
import { useIsMobile } from "@/hooks/use-mobile";
import { sanitizeHtml } from "@/services/sanitize";
import EditableText from "@/features/admin/EditableText";
import {
  buildImageSrcSet,
  buildPosterUrl,
  isSupabaseStorageUrl,
  transformImageUrl,
  HERO_SRCSET_WIDTHS,
} from "@/services/mediaOptimization";
import { resolveAspectRatio, focalObjectPosition } from "@/lib/imageShape";
import { useInsideRowSurface } from "@/features/site/rows/RowSurfaceContext";
import { hasText } from "@/features/site/rows/textRowContent";
import { applyUnderlineWord, resolveAccentColor } from "@/lib/titleAccent";

/** The row-fluid padding token (tailwind.config.ts, RowSection basePad). */
const HERO_ROW_PADDING = "clamp(72px, 8vw, 128px)";
/**
 * The one hero height every page shares. ~774px at a 900px-tall window:
 * what the About page measured when it was picked as the reference.
 */
const HERO_STANDARD_HEIGHT = "clamp(600px, 86vh, 800px)";


interface HeroContent {
  /** The plain answer: what this is, for whom, how it works. Shown as small print in the footer, not in the hero. */
  answer?: string;
  label: string;
  /** Admin-picked eyebrow (label) colour. Falls back to the theme token. */
  color_label?: string;
  tagline?: string;
  tagline_color?: string;
  /** Admin-picked tagline colour (editor field name). */
  color_tagline?: string;
  /** Horizontal alignment of the whole hero text stack. Default centre. */
  align?: "left" | "center" | "right";
  title_lines?: any[];
  subtitle?: string;
  subtitle_color?: string;
  /** Opt-in handwritten (var(--font-hand), Literata) styling for the subtitle. */
  subtitle_handwritten?: boolean;
  /** Show the tagline as a handwritten note under the buttons instead of spaced capitals under the title. */
  tagline_handwritten?: boolean;
  body: string;
  bg_type?: "none" | "image" | "video";
  bg_url?: string;
  /** Optional dedicated poster image for video backgrounds. */
  bg_poster_url?: string;
  bg_image_alt?: string;
  title_line1?: string;
  title_accent?: string;
  title_line2?: string;
  /** A word in the title to underline with the hand-drawn gold stroke. */
  underline_word?: string;
  /**
   * Optional small foreground photo card next to the text — separate
   * from `bg_type`/`bg_url` (the full-bleed background). Alt text is
   * enforced at publish time, not at render time, so an image shows as
   * soon as it's picked.
   */
  visual_image_url?: string;
  visual_image_alt?: string;
  /** Shared shape preset + focal point — see src/lib/imageShape.ts. */
  visual_image_ratio?: string;
  visual_image_focal_x?: number;
  visual_image_focal_y?: number;
  /** "centred" (default card beside the text) | "half_bleed" (photo bleeds off the right edge). */
  visual_layout?: string;
  /** Headline size: "" (default) | "display" (index pages) | "compact" (service pages). */
  title_size?: string;
  /** "large" sets the intro a size up (Services index). */
  body_size?: string;
  /** "chips" prints the tagline's parts as pills under the buttons. */
  tagline_style?: string;
  /** A round dot in the label's colour before it (service pages). */
  label_dot?: boolean;
  /** Second, quieter link next to the primary button. */
  secondary_cta_label?: string;
  secondary_cta_url?: string;
  /** Glass badge overlaid on the hero photo. */
  visual_badge_label?: string;
  visual_badge_title?: string;
  visual_badge_text?: string;
}

// No hardcoded copy — DB is the single source of truth. The hero is
// gated on `isLoading` below, so this empty fallback is only ever used
// as a typed safety net and never paints user-visible content.
const fallback: HeroContent = {
  label: "",
  body: "",
  title_lines: [],
};

const stripP = (html: string) => html.replace(/^<p>/, "").replace(/<\/p>$/, "");

/**
 * useFitTitleLines — keeps EVERY hero title line on one line, at ONE
 * shared font size.
 *
 * History / why it looks like this:
 * The previous implementation measured and shrank each line
 * INDIVIDUALLY, and measured by appending a clone inside the live <h1>
 * that a ResizeObserver was watching. That produced two bugs the owner
 * saw: (1) lines rendered at different sizes, (2) measure → shrink →
 * observer fires → measure … a visible flicker loop.
 *
 * Now:
 * • Measurement happens in a probe attached to document.body, OUTSIDE
 *   the observed <h1>, so measuring can never retrigger the observer.
 * • The widest line decides ONE scale factor for the whole heading, set
 *   as --hero-fit-scale, so all lines share a size.
 * • We observe the WIDTH of the <h1>'s parent container and the window,
 *   never the <h1>'s own height — plus a hysteresis threshold, so tiny
 *   sub-pixel differences can't oscillate.
 */
const useFitTitleLines = (lineCount: number, leftAligned: boolean) => {
  const h1Ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const h1 = h1Ref.current;
    if (!h1) return;
    let raf = 0;
    let applied = 1;
    /* Last WIDTH we actually fitted against. A ResizeObserver reports
       height changes too, and rescaling the heading changes its height —
       so without this guard every fit re-triggers the observer and the
       hero visibly flickers (worse once a foreground image is added,
       because the image load kicks off the first cycle). */
    let lastAvail = -1;

    const fit = (force = false) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        /* Measure the CONSTRAINING box (the parent), not the <h1>:
           with white-space:nowrap the heading itself can overflow, and a
           width that grows with the content is exactly what made the
           scale oscillate. */
        const avail = Math.min(
          h1.clientWidth || Infinity,
          h1.parentElement?.clientWidth || Infinity,
        );
        if (!Number.isFinite(avail)) return;
        if (!force && Math.abs(avail - lastAvail) < 1) return;
        lastAvail = avail;
        if (!avail) return;

        const cs = getComputedStyle(h1);
        /* Natural (unscaled) font size = the fluid --fs-hero-title. Read
           it from the CSS variable so the current scale can't feed back
           into the measurement. */
        /* Computed fontSize is `--fs-hero-title * applied scale` in px,
           so dividing by the scale we set recovers the natural fluid
           size without re-reading the raw clamp() token (custom
           properties come back unresolved). */
        const natural = parseFloat(cs.fontSize) / (applied || 1);

        const probe = document.createElement("div");
        probe.style.cssText =
          "position:absolute;left:-99999px;top:0;visibility:hidden;pointer-events:none;white-space:nowrap;";
        probe.style.fontFamily = cs.fontFamily;
        probe.style.fontWeight = cs.fontWeight;
        probe.style.fontStyle = cs.fontStyle;
        probe.style.letterSpacing = cs.letterSpacing;
        probe.style.fontSize = `${natural}px`;

        h1.querySelectorAll<HTMLElement>("span.block").forEach((line) => {
          const clone = line.cloneNode(true) as HTMLElement;
          /* Clones inherit the LIVE line's inline styles — including the
             wrap state and max-width a previous fit pass applied. If those
             leak into the probe, the next pass measures the WRAPPED width,
             concludes everything fits, and resets the scale to 1 (the
             wide-screen overflow / flicker report). Strip every style the
             fit itself may have written, so the probe always measures the
             natural single-line width. */
          clone.style.display = "inline-block";
          clone.style.fontSize = "";
          clone.style.whiteSpace = "nowrap";
          clone.style.maxWidth = "none";
          clone.style.marginInline = "0";
          probe.appendChild(clone);
        });
        document.body.appendChild(probe);
        const widths: number[] = [];
        probe.querySelectorAll<HTMLElement>(":scope > *").forEach((el) => {
          /* inline-block + nowrap: offsetWidth is the true natural width
             (block-level scrollWidth would be capped to the probe's own
             shrink-to-fit width, making every line report the widest
             line's width). */
          widths.push(el.offsetWidth);
        });
        document.body.removeChild(probe);

        if (!widths.length || !widths.some((w) => w > 0)) return;

        /* PAD keeps a visible breathing gap on both sides at whatever
           size we land on (the old 4px guard only covered sub-pixel
           rounding, so lines kissed the edges). */
        const PAD = avail < 640 ? 12 : 32;
        const usable = Math.max(0, avail - PAD);

        /* Legibility floor — how small the whole heading may go in order
           to keep a line whole. A line that cannot fit even at the floor
           (a long opening sentence) is excluded from the calculation and
           wraps on its own; every other line stays unbroken and ALL
           lines share the single resulting size. */
        /* 0.35 everywhere: at the clamp's 132px ceiling that's still a
           ~46px headline — plenty legible, and it keeps long sentences
           whole next to a foreground visual on very wide screens instead
           of wrapping them unnecessarily. */
        const FLOOR = 0.35;
        const ratios = widths.map((w) => (w > 0 ? usable / w : Infinity));
        const feasible = ratios.filter((r) => Number.isFinite(r) && r >= FLOOR);
        let scale = feasible.length ? Math.min(1, Math.min(...feasible)) : FLOOR;
        /* floor, never round up — rounding up re-introduces a 1-2px
           overflow that clips the last glyph. */
        scale = Math.max(FLOOR, Math.floor(scale * 100) / 100);

        if (Math.abs(scale - applied) > 0.009) {
          applied = scale;
          h1.style.setProperty("--hero-fit-scale", String(scale));
        }
        /* Wrapping is decided PER LINE: only a line that cannot fit at
           the floor is allowed to break. Previously a single over-long
           line switched the whole heading to wrapping, which let short
           key lines ("We bring the coffin.") break too. */
        h1.style.whiteSpace = "normal";
        /* Matches the container classes below: a left-aligned hero must
           hug the left edge when a long line wraps. */
        const leftAlign = leftAligned;
        h1.querySelectorAll<HTMLElement>("span.block").forEach((line, i) => {
          const r = ratios[i];
          const wraps = Number.isFinite(r) && r < FLOOR;
          line.style.whiteSpace = wraps ? "normal" : "nowrap";
          /* A line that must wrap would otherwise fill the whole box and
             kiss the edges before breaking. Cap its width at ~60% of its
             natural (scaled) width so it breaks near the middle into two
             balanced lines with breathing room on both sides. */
          if (wraps) {
            const scaledW = widths[i] * scale;
            line.style.maxWidth = `${Math.min(usable, Math.ceil(scaledW * 0.6))}px`;
            /* Wide screens with a foreground visual left-align the text
               column (see the container classes below) — a wrapped line
               must hug the left edge there instead of centering. */
            line.style.marginInline = leftAlign ? "0 auto" : "auto";
          } else {
            line.style.maxWidth = "";
            line.style.marginInline = "";
          }
        });


      });
    };

    const onFit = () => fit(false);
    const forceFit = () => fit(true);

    forceFit();
    /* Observe the PARENT's width (what actually constrains the title),
       never the <h1>'s own box — the <h1>'s height changes when we
       rescale, which is what created the old feedback loop. */
    const ro = new ResizeObserver(onFit);
    if (h1.parentElement) ro.observe(h1.parentElement);
    window.addEventListener("resize", onFit);
    /* Re-fit once webfonts finish loading — metrics change when the
       display font swaps in. */
    (document as any).fonts?.ready?.then(forceFit);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", onFit);
    };
  }, [lineCount, leftAligned]);

  return h1Ref;
};


/**
 * HeroView — PURE, presentational hero.
 *
 * WHY this split (US 15.1):
 * The admin canvas needs to render the live hero against the in-memory
 * DRAFT content (not the database-published content). By extracting a
 * pure component that accepts `content` as a prop, the admin can render
 * `<HeroView content={draftHero} />` for true WYSIWYG, while the public
 * site continues to use the data-fetching wrapper below — unchanged DOM,
 * unchanged styling, unchanged animations.
 *
 * RULE (per US 15.1 Dev Notes): this component must be COMPLETELY
 * IGNORANT of the admin panel. It only takes `content` and renders HTML.
 */
export const HeroView = ({
  content: c,
  isLoading = false,
  /* CMS hero ROWS reuse this exact view, but they are not the
     site_content "hero" section, so inline editing must be off there
     (otherwise a blur would write into the homepage hero). */
  editable = true,
  /** Extra style merged onto the <section> (e.g. a row's own colour). */
  sectionStyle,
  /** Optional node rendered above the eyebrow (CMS hero rows use an icon). */
  leading,
  /** Optional node rendered under the body (CMS hero rows use a CTA). */
  trailing,
  /** Optional small print under the buttons (the shared booking note). */
  buttonNote,
}: {
  content: HeroContent;
  isLoading?: boolean;
  editable?: boolean;
  sectionStyle?: React.CSSProperties;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  buttonNote?: React.ReactNode;
}) => {
  const isMobile = useIsMobile();
  /* A hero that shares a row with other widgets is wrapped by that row's
   * RowSection, which supplies the standard row padding above and
   * below (the About page). A hero that is a row on its own paints
   * itself, so it adds the same padding here — every page's hero then
   * has identical dimensions. The token matches tailwind's `row-fluid`
   * and RowSection's basePad. */
  const insideRowSurface = useInsideRowSurface();
  const standardRowPadding = insideRowSurface ? null : { paddingBlock: HERO_ROW_PADDING };
  /* One standard hero height on every page, content centred inside it
   * (the section is a flex column with justify-center). Derived from
   * the content, heroes came out anywhere between 585 and 846px tall
   * depending on how long the subtitle was. Inside a row surface the
   * wrapper adds the row padding, so the inner target is reduced by it
   * to land on the same total. Style ▸ Height still overrides. */
  const standardMinHeight = insideRowSurface
    ? `calc(${HERO_STANDARD_HEIGHT} - 2 * ${HERO_ROW_PADDING})`
    : HERO_STANDARD_HEIGHT;

  /* Inline-edit wrapper. On CMS hero rows we render the plain element so
     the markup, spacing and type scale stay byte-identical. */
  const Field = ({ fieldPath, as = "span", html, children, ...rest }: any) => {
    if (editable) {
      return (
        <EditableText sectionKey="hero" fieldPath={fieldPath} as={as} html={html} {...rest}>
          {children}
        </EditableText>
      );
    }
    const El = as as any;
    return <El {...rest}>{children}</El>;
  };

  /* The tagline (the handwritten note on Home) is edited in the same
     one-box editor as titles, so it may arrive as HTML: one `<p>` per
     line with colours or bold picked on a selection. It prints inline
     (it sits inside a <p>), so paragraphs become line breaks; plain
     text from older saves is escaped. Chips read the words only. */
  const taglineRaw = typeof c.tagline === "string" ? c.tagline : "";
  const taglineHtml = taglineRaw.trim().startsWith("<")
    ? taglineRaw.replace(/<p[^>]*>/gi, "").replace(/<\/p>\s*/gi, "<br>").replace(/(<br>\s*)+$/i, "")
    : taglineRaw.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const taglineText = taglineHtml.replace(/<br>/gi, " ").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();

  const titleLines: string[] = (c.title_lines || [])
    .map((line: any) => {
      if (typeof line === "string") return applyUnderlineWord(line, c.underline_word);
      /* Named accents (redesign §2.3): a line may name "brand", "gold" or
         a pillar instead of carrying inline rgb. Legacy `type: "accent"`
         lines keep the hero accent token. */
      const named = resolveAccentColor(line.accent);
      const colour = named || (line.type === "accent" ? "hsl(var(--hero-title-accent))" : undefined);
      return applyUnderlineWord(
        colour ? `<p><span style="color: ${colour}">${line.text}</span></p>` : `<p>${line.text}</p>`,
        c.underline_word,
      );
    })
    /* Drop blank / markup-only lines so an empty hero never emits an
       empty <h1> (worse for SEO than no heading at all). */
    .filter((line: string) => line.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim().length > 0);

  if (titleLines.length === 0 && (c.title_line1 || c.title_accent || c.title_line2)) {
    if (c.title_line1) titleLines.push(`<p>${c.title_line1}</p>`);
    if (c.title_accent) titleLines.push(`<p><span style="color: hsl(var(--hero-title-accent))">${c.title_accent}</span></p>`);
    if (c.title_line2) titleLines.push(`<p>${c.title_line2}</p>`);
  }

  const hasBg = c.bg_type && c.bg_type !== "none" && c.bg_url;
  // Independent of hasBg/bg_type — a small foreground photo card next to
  // the text, not a full-bleed background. When absent, the layout below
  // renders exactly as it always has (single centred column, no grid).
  /* Alt text is enforced by the publish gate, so the picture renders as
     soon as an admin picks one. */
  const hasVisual = Boolean(c.visual_image_url);
  const visualAspect = resolveAspectRatio(c.visual_image_ratio, 3 / 4) ?? 3 / 4;
  /* Half-bleed (redesign §2.3, Main artboard): the photo leaves the
     content container and bleeds off the right edge with a 28px left
     radius; the text column keeps the page gutter. Stacks on phones. */
  const halfBleed = c.visual_layout === "half_bleed" && hasVisual;
  /* A hero with no picture behind or beside it, inside a row, is only as
     tall as its words, so the gap under it matches every other gap. */
  const hugs = insideRowSurface && !hasBg && !halfBleed;
  const blockPadding = hugs ? "hero-hug pt-8 lg:pt-2" : "py-20";
  const chipSplit = Boolean(taglineText) && !c.tagline_handwritten && c.tagline_style === "chips";

  /* Admin alignment (Style ▸ Hero alignment). A hero with a foreground
     visual defaults to left, matching the side-by-side layout. */
  const align: "left" | "center" | "right" = c.align || (hasVisual ? "left" : "center");
  const alignClass =
    align === "left" ? "items-start text-left"
    : align === "right" ? "items-end text-right"
    : "items-center text-center";
  const marginClass = align === "center" ? "mx-auto" : align === "right" ? "ml-auto" : "mr-auto";

  /* Per-line shrink-to-fit so no title line ever wraps unintentionally
     (see useFitTitleLines above). */
  /* Titles wrap naturally at the design's size (redesign): the old
     shrink-to-fit pass scaled the homepage headline down to under half
     its drawn size, and the project rule is never to shrink copy with
     script. `--hero-fit-scale` therefore stays at its default of 1. */
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleSizeVar =
    c.title_size === "display" ? "var(--fs-hero-title-display)"
    : c.title_size === "compact" ? "var(--fs-hero-title-compact)"
    : "var(--fs-hero-title)";

  /**
   * Cold-load guard — `isLoading` is an explicit prop the caller
   * controls (defaults to false; a hero sourced from an async fetch
   * should pass its own loading state through).
   * On the very first visit (no cache yet) we render an empty hero
   * shell that preserves layout height (so the page doesn't jump when
   * content arrives) but paints zero text. As soon as react-query
   * resolves, this branch is skipped and the real hero animates in.
   * On every subsequent navigation the cache is warm, so this branch
   * never executes.
   */
  if (isLoading) {
    return (
      <section
        data-section="hero"
        data-snap-enabled="true"
        aria-busy="true"
        className="scope-hero snap-section grain relative"
        style={{ minHeight: "min(60vh, 560px)" }}
      />
    );
  }

  return (
    <section
      data-section="hero"
      data-snap-enabled="true"
      /* A hugging hero must not clip its button shadow. */
      className={`scope-hero snap-section grain relative flex flex-col justify-center${hugs ? "" : " overflow-hidden"}${halfBleed ? " hero-half-bleed" : ""}`}
      /* Hugs its content by default (the About page look). Style ▸ Height
         on a hero row still wins through `sectionStyle`: "Full screen"
         restores the viewport-filling opener. The inline 0 also beats the
         `.snap-section[data-snap-enabled]` min-height rule in index.css. */
      /* A picture hero takes its height from index.css (.hero-half-bleed). */
      style={{ ...(halfBleed ? null : { minHeight: hugs ? 0 : standardMinHeight }), ...standardRowPadding, ...sectionStyle }}
    >
      {/*
        LAYERING ORDER (bottom → top):
        1. Background image / video (z-[-1])
        2. Content (z-10) — text & CTAs always win
        Ambient blurred gradient blobs were removed for a crisp,
        structured layout (Lativ-style).
      */}


      {hasBg && c.bg_type === "image" && (
        <div className="absolute inset-0 z-[-1]">
          {/*
            Hero background image — this is almost always the LCP
            (Largest Contentful Paint) element on the homepage.
            • srcSet/sizes serve the smallest viable rendition for the
              visitor's viewport. A phone gets ~640px @ ~50KB; a 4K
              monitor gets 2400px @ ~250KB. The same admin upload
              powers every device without a manual export step.
            • Supabase Image Transformations (/render/image/public/)
              re-encode the original to WebP on the fly, then cache the
              result at the CDN edge. Non-Supabase URLs (e.g. third-
              party CDNs) fall back to the raw `src` unchanged.
            • fetchpriority="high" tells the browser to download it
              before non-critical resources, improving Core Web Vitals.
            • decoding="async" keeps decoding off the main thread.
            • No loading="lazy" — the hero is above the fold and we
              WANT it to load eagerly. Lazy here would hurt LCP.
          */}
          <img
            src={
              isSupabaseStorageUrl(c.bg_url)
                ? transformImageUrl(c.bg_url, { width: 1600, quality: 75 })
                : c.bg_url
            }
            srcSet={buildImageSrcSet(c.bg_url) || undefined}
            sizes={`(max-width: 640px) 100vw, (max-width: 1280px) 100vw, ${HERO_SRCSET_WIDTHS[HERO_SRCSET_WIDTHS.length - 1]}px`}
            alt={c.bg_image_alt || "Homepage hero background for The Magic Coffin fractional people and comms consultancy"}
            className="w-full h-full object-cover"
            fetchPriority="high"
            decoding="async"
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
          <div className="absolute inset-0" style={{ backgroundColor: "hsl(var(--background) / 0.72)" }} />
        </div>
      )}
      {hasBg && c.bg_type === "video" && (
        <div className="absolute inset-0 z-[-1]">
          {/*
            MOBILE GUARD — On phones/tablets we never download the MP4.
            Cellular networks + battery + small screens make autoplaying
            video a conversion-killer (and a data-plan tax). Instead we
            render the admin-supplied poster (or a synthesised one from
            the video URL if it lives on Supabase storage) as a static
            optimized image. Desktop visitors still get the full motion
            experience. The breakpoint comes from `useIsMobile` (1024px)
            so it lines up with the rest of the responsive system.
          */}
          {isMobile ? (
            (() => {
              const fallbackImg = c.bg_poster_url || (isSupabaseStorageUrl(c.bg_url) ? c.bg_url : undefined);
              if (!fallbackImg) {
                return <div className="absolute inset-0" style={{ backgroundColor: "hsl(var(--background))" }} />;
              }
              return (
                <img
                  src={
                    isSupabaseStorageUrl(fallbackImg)
                      ? transformImageUrl(fallbackImg, { width: 1024, quality: 70 })
                      : fallbackImg
                  }
                  srcSet={buildImageSrcSet(fallbackImg) || undefined}
                  sizes="100vw"
                  alt={c.bg_image_alt || "Homepage hero background for The Magic Coffin fractional people and comms consultancy"}
                  className="w-full h-full object-cover"
                  fetchPriority="high"
                  decoding="async"
                />
              );
            })()
          ) : (
            /*
              Hero background video (desktop only) — videos cannot be the
              LCP element, so we mandate a `poster` attribute. The poster
              paints instantly (a tiny WebP) while the MP4 streams in,
              avoiding a blank black hero on slow networks. We prefer the
              admin-supplied `bg_poster_url`; otherwise we synthesise a
              small WebP from the video URL itself only if it's a
              Supabase image (videos themselves can't be transcoded by
              the image-transform endpoint).
            */
            <video
              src={c.bg_url}
              poster={
                c.bg_poster_url
                  ? buildPosterUrl(c.bg_poster_url)
                  : undefined
              }
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0" style={{ backgroundColor: "hsl(var(--background) / 0.72)" }} />
        </div>
      )}

      <div
        className={
          halfBleed
            ? "hero-half-body relative z-10 w-full flex flex-col lg:flex-row lg:items-stretch"
            : hasVisual
            ? // A fixed (not fr-based) width for the visual, and `lg:` for
              // the breakpoint. The title uses a shrink-to-fit floor, so
              // the text side needs real room: a fixed ~340px visual keeps
              // the text column comfortably above that floor at every
              // width the two-column layout is active.
              `relative z-10 w-full max-w-[1280px] mx-auto row-container ${blockPadding} flex flex-col items-center lg:flex-row lg:items-center gap-10 lg:gap-16`
            : // No picture: the copy starts on the same left edge as every
              // section under it (centred copy keeps its own narrower box).
              `relative z-10 w-full max-w-[1280px] mx-auto row-container ${blockPadding} flex min-h-0 flex-1 flex-col justify-center ${c.align === "left" ? "items-start" : "items-center"}`
        }
      >
        {/*
          Structured hero block — a single vertical rhythm stack for the
          eyebrow, headline, tagline, subtitle and body. Spacing is crisp
          and consistent instead of vh-driven, keeping the layout clean at
          every breakpoint while the headline stays poster-sized.
        */}
        <div
          className={`flex w-full min-w-0 flex-col gap-7 ${alignClass} ${halfBleed ? "hero-half-copy justify-center lg:flex-[999_1_560px]" : hasVisual ? "lg:flex-1" : ""}`}
        >

          {leading}
          {c.label && (
            <p
              className="mc-rise font-body font-bold tracking-[0.32em] uppercase flex-shrink-0 flex items-center gap-3"
              style={{ "--rise-dur": "1s", "--rise-delay": "0.2s", color: c.color_label || "hsl(var(--hero-label))", fontSize: "var(--fs-hero-label)", lineHeight: 1.4 } as React.CSSProperties}>
              {/* The pillar dot before a service page's label (service artboards). */}
              {c.label_dot && <span aria-hidden className="flex-none rounded-full" style={{ width: 12, height: 12, background: "currentColor" }} />}
              <Field fieldPath="label" as="span">
                {c.label}
              </Field>
            </p>
          )}

          <h1
            ref={titleRef}
            className="font-display font-extrabold flex-shrink-0 w-full"
            style={{
              color: "hsl(var(--hero-title))",
              fontSize: titleSizeVar,
              lineHeight: 0.94,
              letterSpacing: "-0.025em",
            } as React.CSSProperties}>
            {titleLines.map((line, i) => (
              <span
                key={i}
                className="mc-rise block" style={{ "--rise-y": "30px", "--rise-dur": "0.7s", "--rise-delay": `${0.3 + i * 0.12}s` } as React.CSSProperties}>
                <span dangerouslySetInnerHTML={{ __html: sanitizeHtml(stripP(line)) }} />
              </span>
            ))}
          </h1>

          {/* `c.answer` (the plain answer) is deliberately NOT rendered
              here: the page passes it to the Footer as small print. */}

          {taglineText && !c.tagline_handwritten && c.tagline_style !== "chips" && (
            <p
              className="mc-rise font-body tracking-[0.28em] uppercase flex-shrink-0"
              style={{ "--rise-to": 0.4, "--rise-dur": "1s", "--rise-delay": "0.8s", color: c.tagline_color || c.color_tagline || "hsl(var(--hero-label))", fontSize: "var(--fs-hero-label)" } as React.CSSProperties}>
              <Field fieldPath="tagline" as="span" dangerouslySetInnerHTML={{ __html: sanitizeHtml(taglineHtml) }} />
            </p>
          )}

          {c.subtitle && (
            <div
              className="mc-rise flex-shrink-0" style={{ "--rise-y": "15px", "--rise-dur": "0.8s", "--rise-delay": "1s" } as React.CSSProperties}>
              <Field
                fieldPath="subtitle"
                as="p"
                className={`leading-tight max-w-[600px] ${marginClass}`}
                style={{
                  // Opt-in only: the script font is reserved for genuine
                  // handwritten annotations, not ordinary subtitle copy.
                  ...(c.subtitle_handwritten ? { fontFamily: "var(--font-hand)" } : {}),
                  color: c.subtitle_color || "hsl(var(--hero-body))",
                  fontSize: "var(--fs-hero-subtitle)",
                }}>
                {c.subtitle}
              </Field>
            </div>
          )}

          {/* With the tagline as chips (About), the text and button sit on
              the left and the chips fill the space beside them in two
              columns (owner, 10 Nov 2026). Otherwise both wrappers are
              `display: contents` and the stack is unchanged. */}
          <div className={chipSplit ? "hero-chip-split" : "contents"}>
          <div className={chipSplit ? "hero-chip-copy" : "contents"}>
          {/* The editor stores an empty body as "<p></p>", which is truthy;
              rendering it added a blank block plus the column gap under
              the title and pushed the hero off centre (About page). */}
          {hasText(c.body) && (
            <div
              className="mc-rise flex-shrink-0" style={{ "--rise-y": "20px", "--rise-dur": "0.8s", "--rise-delay": "1.1s" } as React.CSSProperties}>
              <Field
                fieldPath="body"
                html
                as="div"
                className={`rich-text font-body max-w-[580px] ${marginClass}`}
                style={{ color: "hsl(var(--hero-body))", fontSize: c.body_size === "large" ? "var(--fs-hero-body-large)" : "var(--fs-hero-body)", lineHeight: 1.7 }}
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(c.body) }}
              />
            </div>
          )}

          {(trailing || (c.secondary_cta_label && c.secondary_cta_url)) && (
            <div
              className="mc-rise flex-shrink-0 flex flex-wrap items-center gap-5" style={{ "--rise-y": "20px", "--rise-dur": "0.8s", "--rise-delay": "1.2s" } as React.CSSProperties}>
              {trailing}
              {c.secondary_cta_label && c.secondary_cta_url && (
                <a
                  href={safeHref(c.secondary_cta_url)}
                  target={c.secondary_cta_url.startsWith("http") ? "_blank" : undefined}
                  rel={c.secondary_cta_url.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="link-arrow-mc"
                >
                  {c.secondary_cta_label} <span aria-hidden>→</span>
                </a>
              )}
            </div>
          )}
          {trailing && buttonNote && (
            <div className="mc-rise flex-shrink-0 -mt-2" style={{ "--rise-dur": "0.8s", "--rise-delay": "1.25s" } as React.CSSProperties}>
              {buttonNote}
            </div>
          )}

          </div>
          {/* Tagline as chips (About artboard): each part between the dots
              is a pill; a part that names a service pillar carries that
              pillar's dot and links to that service's page. */}
          {taglineText && !c.tagline_handwritten && c.tagline_style === "chips" && (
            <ul className="mc-rise hero-chips flex-shrink-0 list-none p-0 m-0" style={{ "--rise-dur": "0.8s", "--rise-delay": "1.3s" } as React.CSSProperties}>
              {taglineText.split(/\s*[·•|]\s*/).map((part) => part.trim()).filter(Boolean).map((part, i) => {
                const key = part.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
                const isPillar = Boolean(PILLAR_COLORS[key]);
                const chipStyle: React.CSSProperties = { padding: "8px 14px", fontSize: 13, lineHeight: 1.4, color: "hsl(var(--foreground))", overflowWrap: "anywhere", textDecoration: "none" };
                const inner = (
                  <>
                    <span aria-hidden className="dot-3d flex-none rounded-full" style={{ width: 8, height: 8, backgroundColor: PILLAR_COLORS[key] || "hsl(var(--deep))" }} />
                    {part}
                  </>
                );
                return (
                  <li key={i} className="flex">
                    {isPillar ? (
                      <a href={safeHref(`/services/${key}/`)} className="lg-light hero-chip inline-flex items-center gap-2 rounded-full font-body" style={chipStyle}>{inner}</a>
                    ) : (
                      <span className="lg-light inline-flex items-center gap-2 rounded-full font-body" style={chipStyle}>{inner}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          </div>

          {/* Handwritten tagline (Main artboard): a slanted script note under the buttons. */}
          {taglineText && c.tagline_handwritten && (
            <p
              className="mc-rise flex-shrink-0"
              style={{
                "--rise-dur": "1s", "--rise-delay": "1.3s",
                fontFamily: "var(--font-hand)",
                color: c.tagline_color || c.color_tagline || "hsl(var(--link))",
                // Owner, 4 Dec 2026: the note was too big and wrapped to two
                // lines on a laptop. The shared handwritten token keeps it on
                // one line on a laptop (1440px and up); narrower screens wrap evenly.
                fontSize: "var(--fs-hand)",
                lineHeight: 1.4,
                textWrap: "balance",
                transform: "rotate(-2deg)",
                transformOrigin: "left center",
              } as React.CSSProperties}>
              <Field fieldPath="tagline" as="span" dangerouslySetInnerHTML={{ __html: sanitizeHtml(taglineHtml) }} />
            </p>
          )}
        </div>

        {halfBleed && (
          <div
            className="mc-rise relative w-full lg:flex-[1_1_420px] min-h-[clamp(420px,46vw,700px)] lg:min-h-0" style={{ "--rise-y": "20px", "--rise-dur": "0.8s", "--rise-delay": "0.65s" } as React.CSSProperties}>
            <img
              src={transformImageUrl(c.visual_image_url!, { width: 1200 })}
              srcSet={buildImageSrcSet(c.visual_image_url)}
              sizes="(min-width: 1024px) 45vw, 100vw"
              alt={c.visual_image_alt || ""}
              className="absolute inset-0 w-full h-full object-cover rounded-[28px_28px_0_0] lg:rounded-[28px_0_0_28px]"
              style={{ objectPosition: focalObjectPosition(c.visual_image_focal_x, c.visual_image_focal_y) }}
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
            {(c.visual_badge_title || c.visual_badge_text) && (
              <div
                className="absolute bottom-5 left-5 right-5 lg:bottom-10 lg:-left-7 lg:right-auto lg:max-w-[340px] flex flex-col gap-1"
                style={{
                  /* The badge hangs over the photo's left edge (service
                     artboards): near-opaque glass, 24px corners. */
                  background: "rgba(255, 255, 255, 0.9)",
                  backdropFilter: "blur(10px)",
                  WebkitBackdropFilter: "blur(10px)",
                  border: "1px solid hsl(var(--glass-border))",
                  borderRadius: 24,
                  boxShadow: "var(--shadow-card)",
                  padding: "18px 22px",
                }}
              >
                {c.visual_badge_label && (
                  <p className="font-body uppercase font-bold" style={{ fontSize: "var(--fs-chip)", letterSpacing: "0.22em", lineHeight: 1.4, color: "hsl(var(--gold-text))" }}>{c.visual_badge_label}</p>
                )}
                {c.visual_badge_title && (
                  <p className="font-display font-bold" style={{ fontSize: 20, lineHeight: 1.3, color: "hsl(var(--heading))" }}>{c.visual_badge_title}</p>
                )}
                {c.visual_badge_text && (() => {
                  /* "Name · From €900 + VAT": the price takes its own
                     line in the heading face, a third larger than the
                     14px text (owner, 25 Nov 2026). The separator stays
                     in the text for screen readers and search. */
                  const badge = splitBadgePrice(c.visual_badge_text);
                  return (
                    <p className="font-body leading-[1.5]" style={{ fontSize: 14, color: "hsl(var(--body))" }}>
                      {badge.lead}
                      {badge.price ? (
                        <>
                          <span className="sr-only"> · </span>
                          <span className="hero-badge-price block font-display font-bold" style={{ fontSize: 19, lineHeight: 1.3, color: "hsl(var(--heading))", marginTop: 2 }}>{badge.price}</span>
                        </>
                      ) : null}
                    </p>
                  );
                })()}
              </div>
            )}
          </div>
        )}
        {hasVisual && !halfBleed && (
          // Entrance timing sits between the title's own stagger (which
          // finishes around 0.3 + (lineCount-1)*0.12 + 0.7 ≈ 1.24s for a
          // 3-line title... but this card isn't part of that stagger chain,
          // it's a separate element — placed at 0.65s specifically so it
          // settles in the gap between the title lines starting (0.3s+)
          // and the tagline fading in (0.8s), same ease curve as every
          // other entrance in this component.
          <div
            className="mc-rise relative hidden lg:block w-full lg:w-[340px] lg:flex-shrink-0" style={{ "--rise-y": "20px", "--rise-dur": "0.8s", "--rise-delay": "0.65s" } as React.CSSProperties}>
            <div
              className="relative w-full overflow-hidden"
              style={{
                aspectRatio: String(visualAspect),
                borderRadius: "var(--radius)",
                boxShadow: "var(--shadow-soft)",
                border: "var(--outline-ink-border)",
              }}
            >
              <img
                src={transformImageUrl(c.visual_image_url!, { width: 800, aspectRatio: visualAspect })}
                srcSet={buildImageSrcSet(c.visual_image_url, undefined, 75, visualAspect)}
                sizes="(min-width: 768px) 40vw, 80vw"
                alt={c.visual_image_alt || ""}
                className="w-full h-full object-cover"
                style={{ objectPosition: focalObjectPosition(c.visual_image_focal_x, c.visual_image_focal_y) }}
                loading="eager"
                decoding="async"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
};


