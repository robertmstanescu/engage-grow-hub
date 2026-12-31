/** Read from request headers and the network, not from the device. */
import { describe, expect, it } from "vitest";
import { browserOf, campaignTags, countryOf, deviceOf, isOwnSite, languageOf } from "../../supabase/functions/track-visitor/requestDetails";

describe("visit details", () => {
  it("names language, browser, device and country", () => {
    expect(languageOf("sv-SE,sv;q=0.9,en;q=0.8")).toBe("sv");
    expect(languageOf(null)).toBeNull();
    const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0 Mobile/15E148 Safari/604.1";
    expect([browserOf(iphone), deviceOf(iphone)]).toEqual(["Chrome", "Mobile"]);
    expect(countryOf(null, "SE")).toEqual({ country: "SE", source: "network" });
    expect(countryOf(null, "XX")).toEqual({ country: null, source: null });
  });

  it("keeps campaign labels only, and ignores our own site as a source", () => {
    expect(campaignTags({ utm_source: "linkedin", gclid: "abc", fbclid: "def" })).toEqual({ utm_source: "linkedin" });
    expect(isOwnSite("https://www.themagiccoffin.com/blog/")).toBe(true);
    expect(isOwnSite("https://www.linkedin.com/")).toBe(false);
  });
});
