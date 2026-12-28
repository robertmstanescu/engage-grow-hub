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
    expect(classifyReferrer("")).toEqual({ channel: "Direct", label: "Direct or unknown" });
    expect(classifyReferrer("https://www.example.org/post")).toEqual({ channel: "Referral", label: "example.org" });
    expect(classifyReferrer("https://search.brave.com/", "Brave")).toEqual({ channel: "Search", label: "Brave" });
    expect(referrerHost("not a url")).toBe("not a url");
  });

  it("counts page openings, and lets the label of our own link win", () => {
    const row = (referrer: string | null, attribution: unknown = null) => ({ referrer, search_engine: null, attribution });
    const out = summariseSources([
      row("https://www.linkedin.com/"),
      row("android-app://com.linkedin.android"),
      row(null, { utm_source: "linkedin" }),
      row("https://www.google.com/"),
      row(null, { utm_source: "toString" }),
      row(null),
    ]);
    expect(out.map((c) => [c.channel, c.hits])).toEqual([["Social", 3], ["Direct", 2], ["Search", 1]]);
    expect(out[0].sources).toEqual([{ label: "LinkedIn", hits: 3 }]);
  });
});
