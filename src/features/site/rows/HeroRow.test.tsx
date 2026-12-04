/**
 * HeroRow's "In short" strip: it sits clear of the hero above it
 * (owner, 4 Dec 2026: 6px "is very close and I don't like it"), with
 * the same fluid room above as below, on every page that turns it on.
 */
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import HeroRow from "./HeroRow";
import type { PageRow } from "@/types/rows";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const CSS = readFileSync(join(process.cwd(), "src/index.css"), "utf8");

const row = (content: Record<string, unknown>): PageRow =>
  ({ id: "h1", type: "hero", strip_title: "Hero", bg_color: "", content, layout: {} }) as unknown as PageRow;

const draw = (content: Record<string, unknown>) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <HeroRow row={row(content)} />
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe("HeroRow In short strip", () => {
  it("leaves fluid room above the strip, matching the room below", () => {
    const { container } = draw({ title_lines: ["Hi"], answer: "A plain answer.", answer_strip: true });
    const wrapper = container.querySelector("[data-answer-strip]")?.parentElement as HTMLElement;
    expect(wrapper.classList.contains("answer-strip-wrap")).toBe(true);
    // jsdom drops clamp() from inline styles, so the rule lives in CSS.
    const rule = /\.answer-strip-wrap\s*\{([^}]*)\}/.exec(CSS)?.[1] ?? "";
    expect(rule).toContain("margin-top: clamp(24px, 3vw, 40px)");
    expect(rule).toContain("padding-bottom: clamp(24px, 3vw, 40px)");
  });

  it("draws no strip when it is off", () => {
    const { container } = draw({ title_lines: ["Hi"], answer: "A plain answer." });
    expect(container.querySelector("[data-answer-strip]")).toBeNull();
  });
});
