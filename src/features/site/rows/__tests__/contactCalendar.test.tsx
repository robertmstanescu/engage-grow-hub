import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { PageRow } from "@/types/rows";

vi.mock("@/features/site/BookingNote", () => ({ default: () => null }));

import ContactRow from "../ContactRow";

beforeAll(() => {
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
});

const row = (content: Record<string, unknown> = {}) =>
  ({ id: "contact", type: "contact", strip_title: "Contact", content: { title_lines: ["Talk to us"], ...content } }) as unknown as PageRow;
const show = (content?: Record<string, unknown>) =>
  render(<MemoryRouter><ContactRow row={row(content)} /></MemoryRouter>);

describe("booking calendar", () => {
  it("loads nothing from Google before the visitor asks for the calendar", () => {
    const { container } = show();
    expect(container.querySelector("iframe")).toBeNull();
    const button = screen.getByRole("button", { name: "Show the calendar" });
    expect(button).toHaveAccessibleDescription("The calendar comes from Google, which may save cookies in your browser.");
    expect(screen.getByRole("link", { name: "Book a free call" })).toBeInTheDocument();

    fireEvent.click(button);
    const frame = container.querySelector("iframe");
    expect(frame?.src).toMatch(/^https:\/\/calendar\.google\.com\//);
    expect(document.activeElement).toBe(frame?.parentElement);
    expect(screen.queryByRole("button", { name: "Show the calendar" })).toBeNull();
    expect(screen.getByRole("link", { name: "Book a free call" })).toBeInTheDocument();
  });

  it("offers only the booking button when the block hides the calendar", () => {
    show({ show_calendar: false });
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByText(/comes from Google/)).toBeNull();
  });
});
