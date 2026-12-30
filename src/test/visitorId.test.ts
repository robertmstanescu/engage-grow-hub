/** Nothing identifying is stored before "Accept all" (owner, 30 Dec 2026). */
import { beforeEach, describe, expect, it } from "vitest";
import { saveChoices } from "@/lib/consent";
import { forgetOldTracking, getConsentState, readVisitorCookie, visitorIdFor } from "@/services/analytics";

describe("visitor cookie follows the cookie answer", () => {
  beforeEach(() => {
    localStorage.clear();
    visitorIdFor("necessary");
  });

  it("sends no id and sets no cookie before an answer", () => {
    expect(getConsentState()).toBe("none");
    expect(visitorIdFor(getConsentState())).toBeNull();
    expect(readVisitorCookie()).toBeNull();
  });

  it("keeps one id after Accept all and deletes it on withdrawal", () => {
    saveChoices({ analytics: "granted" });
    const id = visitorIdFor(getConsentState());
    expect(id).toBeTruthy();
    expect(visitorIdFor(getConsentState())).toBe(id);
    saveChoices({ analytics: "denied" });
    expect(visitorIdFor(getConsentState())).toBeNull();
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
