/**
 * ShowcaseCard (owner, 4 Dec 2026): the picture is the card, and only
 * the honesty chip and the title sit on it. No summary, no number.
 */
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ShowcaseCard from "./ShowcaseCard";
import type { WorkCardItem } from "@/features/site/WorkCard";

const item = (over: Partial<WorkCardItem> = {}): WorkCardItem => ({
  slug: "town-halls", type: "case", pillar: "ic", title: "Town Halls people turned up for",
  summary: "How Robert built monthly Town Halls.", metric: "~60%", metric_label: "live attendance",
  proof_point_id: null, card_style: "photo", pull_line: "", cover_image: "/work/town-halls/cover.webp",
  cover_image_alt: "A meeting room", link_out: "", has_case_study: true, ...over,
});

const draw = (i: WorkCardItem, large = false) =>
  render(<MemoryRouter><ShowcaseCard item={i} large={large} /></MemoryRouter>).container;

describe("ShowcaseCard", () => {
  it("is one link to the case study with the chip and title only", () => {
    const c = draw(item(), true);
    const link = c.querySelector("a.showcase-card.showcase-card-large");
    expect(link?.getAttribute("href")).toBe("/work/town-halls/");
    expect(c.querySelector(".work-chip")).toBeTruthy();
    expect(c.querySelector(".showcase-card-title")?.textContent).toBe("Town Halls people turned up for");
    expect(c.textContent).not.toContain("How Robert built");
    expect(c.textContent).not.toContain("~60%");
    expect(c.querySelector("img")?.getAttribute("alt")).toBe("A meeting room");
  });

  it("opens an outside link safely in a new tab", () => {
    const a = draw(item({ link_out: "https://example.com/campaign", has_case_study: false })).querySelector("a");
    expect(a?.getAttribute("target")).toBe("_blank");
    expect(a?.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("is not a link without a case study or outside link, and never a script link", () => {
    expect(draw(item({ has_case_study: false })).querySelector("a")).toBeNull();
    const href = draw(item({ link_out: "javascript:alert(1)", has_case_study: false })).querySelector("a")?.getAttribute("href") ?? "";
    expect(href).not.toContain("javascript:");
  });

  it("falls back to the plain card without a usable cover", () => {
    const c = draw(item({ cover_image: "javascript:x" }));
    expect(c.querySelector("img")).toBeNull();
    expect(c.querySelector(".showcase-card-plain")).toBeTruthy();
  });
});
