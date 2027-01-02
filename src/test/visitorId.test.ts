/** Nothing identifying is stored before "Accept all" (owner, 30 Dec 2026). */
import { beforeEach, describe, expect, it } from "vitest";
import { saveChoices } from "@/lib/consent";
import { forgetOldTracking, getConsentState, keepVisitorToken, readVisitorCookie, visitorTokenFor } from "@/services/analytics";

const SIGNED = `11111111-2222-4333-8444-555555555555.${"a".repeat(64)}`;

describe("visitor cookie follows the cookie answer", () => {
  beforeEach(() => {
    localStorage.clear();
    visitorTokenFor("necessary");
  });

  it("sends no id and sets no cookie before an answer", () => {
    expect(getConsentState()).toBe("none");
    expect(visitorTokenFor(getConsentState())).toBeNull();
    keepVisitorToken(SIGNED);
    expect(readVisitorCookie()).toBeNull();
  });

  it("keeps the server's id after Accept all and deletes it on withdrawal", () => {
    saveChoices({ analytics: "granted" });
    expect(visitorTokenFor(getConsentState())).toBe("");
    keepVisitorToken(SIGNED);
    expect(visitorTokenFor(getConsentState())).toBe(SIGNED);
    saveChoices({ analytics: "denied" });
    expect(visitorTokenFor(getConsentState())).toBeNull();
    expect(readVisitorCookie()).toBeNull();
  });

  it("removes the ids saved before 30 Dec 2026", () => {
    localStorage.setItem("mh_visitor_id", "old");
    localStorage.setItem("tmc_attribution", "{}");
    forgetOldTracking();
    expect(localStorage.getItem("mh_visitor_id")).toBeNull();
    expect(localStorage.getItem("tmc_attribution")).toBeNull();
  });
});
