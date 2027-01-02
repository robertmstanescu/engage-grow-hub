/** Invitation emails only go to approved addresses. */
import { describe, expect, it } from "vitest";
import { isApprovedRecipient } from "../../../supabase/functions/invite-admin/recipients";

const allowed = (email: string, extra = "") => isApprovedRecipient(email, "themagiccoffin.com", extra);

describe("invitation recipients", () => {
  it("allows the site's own domain and approved entries, nothing else", () => {
    expect(allowed("ana@themagiccoffin.com")).toBe(true);
    expect(allowed("ana@gmail.com")).toBe(false);
    expect(allowed("ana@themagiccoffin.com.evil.test")).toBe(false);
    expect(allowed("ana@gmail.com", "Ana@Gmail.com, @partner.se")).toBe(true);
    expect(allowed("bo@partner.se", "ana@gmail.com, @partner.se")).toBe(true);
    expect(allowed("bo@gmail.com", "ana@gmail.com")).toBe(false);
  });
});
