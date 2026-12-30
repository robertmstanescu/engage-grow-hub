import { describe, expect, it } from "vitest";
import { classifyReferrer, referrerHost, summariseSources } from "../channels";

describe("channels", () => {
  it("names the source and picks the channel", () => {
    expect(classifyReferrer("https://www.linkedin.com/feed/")).toEqual({ channel: "Social", label: "LinkedIn" });
    expect(classifyReferrer("android-app://com.linkedin.android")).toEqual({ channel: "Social", label: "LinkedIn" });
    expect(classifyReferrer("https://l.instagram.com/")).toEqual({ channel: "Social", label: "Instagram" });
    expect(classifyReferrer("https://m.facebook.com/")).toEqual({ channel: "Social", label: "Facebook" });
    expect(classifyReferrer("https://www.google.com/")).toEqual({ channel: "Search", label: "Google" });
    expect(classifyReferrer("https://www.google.co.uk/")).toEqual({ channel: "Search", label: "Google" });
    expect(classifyReferrer("")).toEqual({ channel: "Direct", label: "Direct or typed" });
    expect(classifyReferrer("https://www.example.org/post")).toEqual({ channel: "Referral", label: "example.org" });
    expect(classifyReferrer("https://search.brave.com/", "Brave")).toEqual({ channel: "Search", label: "Brave" });
    expect(referrerHost("not a url")).toBe("not a url");
  });

  it("counts visits and their page reads, sorted by visits", () => {
    const out = summariseSources([
      { referrer: "https://www.linkedin.com/", search_engine: null, reads: 3 },
      { referrer: "android-app://com.linkedin.android", search_engine: null, reads: 1 },
      { referrer: "https://www.google.com/", search_engine: "Google", reads: 1 },
      { referrer: null, search_engine: null, reads: 2 },
    ]);
    expect(out.map((c) => [c.channel, c.visits, c.reads])).toEqual([["Social", 2, 4], ["Search", 1, 1], ["Direct", 1, 2]]);
    expect(out[0].sources).toEqual([{ label: "LinkedIn", visits: 2, reads: 4 }]);
  });

  it("uses the campaign label on the link, and never our own site", () => {
    expect(classifyReferrer(null, null, { utm_source: "linkedin", utm_medium: "social" })).toEqual({ channel: "Social", label: "LinkedIn" });
    expect(classifyReferrer("https://mail.google.com/", null, { utm_source: "newsletter" })).toEqual({ channel: "Referral", label: "newsletter" });
    expect(classifyReferrer("https://themagiccoffin.com/blog/")).toEqual({ channel: "Direct", label: "Direct or typed" });
  });
});
