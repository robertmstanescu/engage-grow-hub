import { test, expect, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { PILLAR_COLORS } from "../../src/lib/constants/pillarColors";

/**
 * Visual baseline for every row on every public page.
 *
 * WHY: the cleanup phases delete dependencies and rewire editors. This
 * is the proof they did not move a pixel on the public site. Each row
 * is screenshotted individually (located by `data-row-type`, the stable
 * attribute RowSection puts on every row) so a diff names the exact row
 * and page, plus one full-page shot per route for layout drift between
 * rows.
 *
 * Baseline lives in tests/visual/__snapshots__. Refresh it deliberately
 * with `npm run test:visual:update` after an intentional design change.
 */

const ROUTES = [
  "/",
  "/services/",
  ...Object.keys(PILLAR_COLORS).map((slug) => `/services/${slug}/`),
  "/p/about-us/",
  "/blog",
];

const HIDE_CHROME = fileURLToPath(new URL("./hide-chrome.css", import.meta.url));

const fileSafe = (route: string) =>
  route === "/"
    ? "home"
    : route
        .replace(/^\/|\/$/g, "")
        .replace(/\//g, "_")
        .toLowerCase()
        .replace(/[^a-z0-9_]+/g, "-")
        .replace(/^-+|-+$/g, "");

test.beforeEach(async ({ page }) => {
  // Decide the cookie question up front so the consent dialog never
  // overlaps a row, and so the run sets no tracking cookie.
  await page.addInitScript(() => {
    window.localStorage.setItem("cookie_consent_analytics", JSON.stringify({ choice: "denied", at: Date.now() }));
  });
});

/**
 * Rows reveal on scroll (IntersectionObserver + opacity transition), and
 * images are lazy. Walk the page once so everything has been in view,
 * then wait for every image to finish loading and fonts to be ready.
 */
const settle = async (page: Page) => {
  await page.waitForLoadState("networkidle");
  // The public pages used to scroll inside a viewport-height
  // `.snap-container` (the window scrolls since 14 Dec 2026; the rule
  // below stays as a guard). Playwright's full-page and
  // taller-than-viewport element captures scroll the *window*, so with
  // the inner container in place the full-page shot is one viewport tall
  // and tall rows are captured from two different scroll offsets and
  // never stabilise. Let the document scroll normally for the shot, and
  // turn off smooth scrolling so scrollIntoView lands instantly.
  await page.addStyleTag({
    content: `
      html, body, * { scroll-behavior: auto !important; }
      .snap-container { height: auto !important; overflow: visible !important; }
      .snap-section { scroll-snap-align: none !important; }
    `,
  });
  await page.evaluate(async () => {
    const step = window.innerHeight / 2;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
  await page.evaluate(async () => {
    // A lazy picture far to the side in a shelf (blog, work, guides) never
    // enters the viewport while the page scrolls down, so it never starts
    // loading and the wait below would hang (the /blog shot timed out once
    // its shelves held more posts than fit, 6 Dec 2026). Ask for every
    // picture now; this changes what is loaded, not what is compared.
    document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => {
      img.loading = "eager";
    });
    await Promise.all(
      Array.from(document.images)
        .filter((img) => !img.complete)
        .map(
          (img) =>
            new Promise<void>((resolve) => {
              img.addEventListener("load", () => resolve(), { once: true });
              img.addEventListener("error", () => resolve(), { once: true });
            }),
        ),
    );
    await (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts?.ready;
  });
  // index.html loads the Google Fonts stylesheet asynchronously (preload,
  // then rel=stylesheet on load). `document.fonts.ready` can resolve
  // before that sheet arrives, when no web face is declared yet, so a row
  // in the handwritten face was sometimes shot in a fallback face, which
  // wraps differently (the Home note row came out 194px or 236px tall
  // from one load to the next). Wait for the sheet, then load the three
  // faces the site uses, then let fonts settle again.
  await page.waitForFunction(
    () => Array.from(document.styleSheets).some((s) => (s.href || "").includes("fonts.googleapis.com")),
    null,
    { timeout: 20_000 },
  );
  await page.evaluate(async () => {
    const fonts = (document as Document & { fonts: FontFaceSet }).fonts;
    await Promise.all(
      ["700 40px 'Funnel Display'", "400 16px 'Inter'", "600 16px 'Inter'", "400 20px 'Literata'", "500 32px 'Literata'"].map((f) =>
        fonts.load(f).catch(() => []),
      ),
    );
    await fonts.ready;
  });
  await page.waitForLoadState("networkidle");
};

for (const route of ROUTES) {
  test(`rows on ${route}`, async ({ page }) => {
    await page.goto(route);
    await settle(page);

    // One <section> per row, whatever its shape:
    // - a single-widget row is painted by the widget itself: its section
    //   carries data-row-id (the widget id) and data-row-type;
    // - a multi-widget row (or one with a row cover picture) is painted
    //   ONCE by RowRenderer: the outer section carries data-row-id and
    //   data-row-title, and the widgets inside render as plain divs;
    // - the homepage hero is not a CMS row at all: data-section="hero".
    // Matching only data-row-type used to skip the second and third kinds,
    // so the About page's hero band and cover row were never captured.
    // A hero widget inside a multi-widget row still renders its own
    // data-section="hero" section; that one is nested in the row's
    // section and already inside its shot, so it is excluded.
    const rows = page.locator(
      'section[data-row-id], section[data-section="hero"]:not([data-row-id] *)',
    );
    const count = await rows.count();

    for (let i = 0; i < count; i++) {
      const row = rows.nth(i);
      const name =
        (await row.getAttribute("data-row-type")) ||
        fileSafe((await row.getAttribute("data-row-title")) || "") ||
        (await row.getAttribute("data-section")) ||
        "row";
      await row.scrollIntoViewIfNeeded();
      // Liquid glass (backdrop blur over the WebGL page mesh) and the map's
      // lighting filter make each frame slow in software-rendered Chromium,
      // most of all on the first row of a page, which is shot while the
      // mesh and the rest of the page are still being rasterised. The
      // default 5s ran out while Playwright was still waiting for two
      // matching frames ("waiting for element to be stable"), so give a
      // row the same patience as the full-page shot below. The comparison
      // itself (maxDiffPixelRatio in the config) is unchanged.
      await expect(row).toHaveScreenshot(
        `${fileSafe(route)}--${String(i).padStart(2, "0")}-${name}.png`,
        { stylePath: HIDE_CHROME, timeout: 30_000 },
      );
    }

    // Routes not built from CMS rows (e.g. /blog) get one full-page shot
    // instead. Row pages don't: each row's shot already includes its own
    // padding, and a full-page PNG is ~2 MB per route in the repo.
    if (count === 0) {
      await page.evaluate(() => window.scrollTo(0, 0));
      // A full page of frosted-glass cards takes software-rendered Chromium
      // longer than the default 5s to paint twice and compare.
      await expect(page).toHaveScreenshot(`${fileSafe(route)}--full.png`, { fullPage: true, timeout: 30_000 });
    }
  });
}
