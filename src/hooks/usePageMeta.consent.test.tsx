/**
 * US07: GA4 loads only after analytics is accepted; refusing loads nothing
 * and is remembered. Meta Pixel and LinkedIn need an advertising answer the
 * banner does not offer, so accepting analytics never loads them (owner,
 * 30 Dec 2026).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

vi.mock("@/services/publicSiteContent", () => ({
  fetchPublicSiteContentValue: vi.fn(async () => ({
    tracking: { ga4: "G-TEST", meta_pixel: "123", linkedin_partner: "456" },
  })),
}));
vi.mock("@/hooks/useBrandSettings", () => ({
  fetchBrandIdentity: vi.fn(async () => ({ brandName: "The Magic Coffin", canonicalOrigin: "https://example.com" })),
}));

const TRACKERS = ["mc-ga4-loader", "mc-ga4-init", "mc-meta-pixel", "mc-linkedin-init", "mc-linkedin-loader"];
const loaded = () => TRACKERS.filter((id) => document.getElementById(id));

const Page = ({ hook }: { hook: (p: { title: string }) => void }) => {
  hook({ title: "Home" });
  return null;
};

/** A fresh copy of the hook module, so its once-per-session flags start clean. */
const freshHook = async () => {
  vi.resetModules();
  return (await import("./usePageMeta")).default;
};
const freshConsent = () => import("@/lib/consent");
const GA4 = ["mc-ga4-loader", "mc-ga4-init"];

describe("tracking waits for consent (US07)", () => {
  beforeEach(() => {
    document.head.innerHTML = "<title>x</title>";
    localStorage.clear();
  });

  it("loads nothing before the visitor answers", async () => {
    const hook = await freshHook();
    render(<MemoryRouter><Page hook={hook} /></MemoryRouter>);
    await waitFor(() => expect(document.title).toBe("Home | The Magic Coffin"));
    expect(loaded()).toEqual([]);
  });

  it("loads nothing after Only necessary, also on the next visit", async () => {
    const { saveChoices } = await freshConsent();
    saveChoices({ analytics: "denied" });
    const hook = await freshHook();
    render(<MemoryRouter><Page hook={hook} /></MemoryRouter>);
    await waitFor(() => expect(document.title).toBe("Home | The Magic Coffin"));
    expect(loaded()).toEqual([]);
    const { readChoice } = await freshConsent();
    expect(readChoice("analytics")).toBe("denied");
  });

  it("loads GA4, and no advertising tag, the moment the visitor accepts", async () => {
    const hook = await freshHook();
    render(<MemoryRouter><Page hook={hook} /></MemoryRouter>);
    await waitFor(() => expect(document.title).toBe("Home | The Magic Coffin"));
    expect(loaded()).toEqual([]);
    const { saveChoices } = await freshConsent();
    await act(async () => {
      saveChoices({ analytics: "granted" });
    });
    expect(loaded()).toEqual(GA4);
  });

  it("loads it straight away for a visitor who accepted before", async () => {
    const { saveChoices } = await freshConsent();
    saveChoices({ analytics: "granted" });
    const hook = await freshHook();
    render(<MemoryRouter><Page hook={hook} /></MemoryRouter>);
    await waitFor(() => expect(loaded()).toEqual(GA4));
  });
});
