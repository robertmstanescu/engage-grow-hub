/** How Insights adds up the reads (owner, 30 Dec 2026). */
import { describe, expect, it } from "vitest";
import { summariseVisits, type ReadRow } from "@/services/visits";

const read = (over: Partial<ReadRow>): ReadRow => ({
  id: crypto.randomUUID(), visit_id: "v1", visitor_id: null, ip_hash: null, path: "/", referrer: null,
  search_engine: null, attribution: null, country: "SE", device: "Desktop", browser: "Chrome", language: "sv",
  consent: "none", is_returning: false, duration_seconds: 10, scroll_depth: 50, engaged: true, ...over,
});

describe("visit summary", () => {
  it("counts one LinkedIn visit with three page reads", () => {
    const tags = { utm_source: "linkedin", utm_medium: "social", utm_campaign: "january-guide" };
    const s = summariseVisits([read({ attribution: tags }), read({ path: "/a/" }), read({ path: "/b/" })]);
    expect([s.visits, s.pageReads]).toEqual([1, 3]);
    expect(s.channels).toMatchObject([{ channel: "Social", visits: 1, reads: 3 }]);
    expect(s.campaigns).toMatchObject([{ source: "linkedin", campaign: "january-guide", visits: 1, reads: 3 }]);
    expect(s.languages).toEqual([{ name: "sv", count: 1 }]);
  });

  it("counts returning people only among those who accepted", () => {
    const s = summariseVisits([
      read({ visit_id: "v1", visitor_id: "anna", consent: "accepted" }),
      read({ visit_id: "v2", visitor_id: "anna", consent: "accepted", is_returning: true }),
      read({ visit_id: "v3", consent: "necessary" }),
    ]);
    expect([s.visits, s.recognisedPeople, s.returningPeople]).toEqual([3, 1, 1]);
    expect(s.cookieAnswers).toEqual([{ name: "Accepted all", count: 2 }, { name: "Only necessary", count: 1 }]);
  });
});
