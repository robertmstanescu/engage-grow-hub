import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { PageRow } from "@/types/rows";
import GuideLibraryRow from "./GuideLibraryRow";

const pending = vi.hoisted(() => ({ resolve: (_value: { data: unknown[] }) => {} }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ select: () => ({ like: () => ({ eq: () => ({
    order: () => new Promise((resolve) => { pending.resolve = resolve; }),
  }) }) }) }) },
}));
vi.mock("@/features/site/rows/typography", () => ({
  RowSection: ({ children }: { children: React.ReactNode }) => <section>{children}</section>,
  RowEyebrow: () => null,
  RowTitle: () => null,
}));

const row = { id: "library", type: "guide_library", content: {} } as PageRow;

describe("guide library loading", () => {
  it("keeps a loading section in the document until guides arrive, then shows the library", async () => {
    render(<MemoryRouter><GuideLibraryRow row={row} /></MemoryRouter>);
    expect(screen.getByRole("status", { name: "Loading guides" })).toBeInTheDocument();
    await act(async () => pending.resolve({ data: [{ slug: "guides/example", title: "Example guide", hero: { pillar: "ic", card: "Steps to try" } }] }));
    expect(screen.queryByRole("status", { name: "Loading guides" })).not.toBeInTheDocument();
    expect(screen.getByRole("search", { name: "Filter the guides" })).toBeInTheDocument();
  });

  it("removes the temporary loading space when no guide is published", async () => {
    const { container } = render(<MemoryRouter><GuideLibraryRow row={row} /></MemoryRouter>);
    await act(async () => pending.resolve({ data: [] }));
    expect(container).toBeEmptyDOMElement();
  });
});
