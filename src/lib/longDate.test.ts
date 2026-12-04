import { describe, expect, it } from "vitest";
import { longDate } from "./shortDate";
import { isBookingLabel } from "@/features/site/bookingNoteText";

describe("longDate", () => {
  it("prints a bare day as that calendar day", () => {
    expect(longDate("2026-12-04")).toBe("4 December 2026");
    expect(longDate("2026-01-31")).toBe("31 January 2026");
  });
  it("gives nothing for empty or broken values", () => {
    expect(longDate("")).toBe("");
    expect(longDate(null)).toBe("");
    expect(longDate("2026-13-01")).toBe("");
    expect(longDate("soon")).toBe("");
  });
});

describe("isBookingLabel", () => {
  it("knows the free call button in any case", () => {
    expect(isBookingLabel("Book a free call")).toBe(true);
    expect(isBookingLabel("BOOK A CALL")).toBe(true);
  });
  it("leaves other buttons alone", () => {
    expect(isBookingLabel("See the six services")).toBe(false);
    expect(isBookingLabel(undefined)).toBe(false);
  });
});

describe("longDate in the prerender", () => {
  it("words a date the same way as the live page", async () => {
    const { longDate: prerenderLongDate } = await import("../../scripts/lib/readableHtml.mjs");
    for (const v of ["2026-12-04", "2027-01-01", "2026-02-28", "", "2026-13-01", "soon"]) {
      expect(prerenderLongDate(v)).toBe(longDate(v));
    }
  });
});
