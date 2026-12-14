import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { sanitizeHtml } from "./sanitize";
import { currentFace } from "@/lib/typefaces";

/** Headings are Funnel Display (owner, 10 Nov 2026); handwriting is Literata (owner, 14 Dec 2026). */
describe("typefaces", () => {
  it("saved text that names the old face is read as the new one", () => {
    const saved = `<span style="font-family: 'Architects Daughter', cursive">Now you get why people leave.</span>`;
    const out = sanitizeHtml(saved);
    expect(out).toContain("Literata");
    expect(out).not.toContain("Architects Daughter");
    expect(out).not.toContain("cursive");
    expect(out).toContain("Now you get why people leave.");
  });

  it("saved text and brand settings that name the old heading face get the new one", () => {
    expect(sanitizeHtml(`<span style="font-family: &quot;Bricolage Grotesque&quot;, sans-serif">Hi</span>`)).toContain("Funnel Display");
    expect(currentFace("'Bricolage Grotesque', sans-serif")).toBe("'Funnel Display', sans-serif");
    expect(currentFace("'Inter', sans-serif")).toBe("'Inter', sans-serif");
    expect(currentFace(undefined as unknown as string)).toBeUndefined();
    const html = readFileSync(resolve(process.cwd(), "index.html"), "utf8");
    expect(html).toContain("family=Funnel+Display");
    expect(html).not.toContain("Bricolage");
  });

  it("the page loads the new face and the helper class uses it", () => {
    const html = readFileSync(resolve(process.cwd(), "index.html"), "utf8");
    expect(html).not.toContain("Playwrite");
    expect(html).not.toContain("Architects+Daughter");
    const css = readFileSync(resolve(process.cwd(), "src/index.css"), "utf8");
    expect(css).toMatch(/\.font-hand \{ font-family: var\(--font-hand\)/);
    expect(css).toMatch(/--font-hand: "Literata"/);
  });

  it("saved text and settings in Playwrite Cuba are read as Literata", () => {
    expect(currentFace("'Playwrite CU', cursive")).toBe("'Literata', Georgia, serif");
    expect(sanitizeHtml(`<span style="font-family: 'Playwrite CU', cursive">Hi</span>`)).not.toContain("Playwrite");
  });

  it("no component sets the retired script face inline", async () => {
    const { globSync } = await import("node:fs");
    const files = (globSync as unknown as (p: string) => string[])("src/**/*.tsx");
    const hits = files.filter((f) => readFileSync(f, "utf8").includes("Playwrite CU"));
    expect(hits).toEqual([]);
  });
});
