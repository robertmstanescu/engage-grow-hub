import { act, render } from "@testing-library/react";
import { StrictMode } from "react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SOURCE_LABELS } from "@/services/pageCount";
import { SOURCE_LABELS as SERVER_LABELS } from "../../supabase/functions/track-visitor/pageCount";

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn(async () => ({ data: null, error: null })) }));
const admin = { isAdmin: false, loading: false };
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));
vi.mock("@/hooks/useAdminStatus", () => ({ useAdminStatus: () => admin }));
vi.mock("@/services/analyticsGuards", () => ({ isTrackableHost: () => true, isDeviceExcluded: () => false }));

import { useAnalyticsBeacon } from "./useAnalyticsBeacon";

let go: (to: string) => void = () => {};
const Page = () => { useAnalyticsBeacon(); go = useNavigate(); return null; };
const open = (address: string) => render(<StrictMode><MemoryRouter initialEntries={[address]}><Page /></MemoryRouter></StrictMode>);
const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const show = (state: "visible" | "hidden") => act(() => {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
});
const setWebdriver = (value: boolean) => Object.defineProperty(navigator, "webdriver", { value, configurable: true });

describe("counting a page opening", () => {
  beforeEach(() => { vi.useFakeTimers(); invoke.mockClear(); localStorage.clear(); admin.isAdmin = false; setWebdriver(false); show("visible"); });
  afterEach(() => { vi.useRealTimers(); });

  it("sends the page and nothing else, once, after one second", () => {
    open("/blog/a-post/?email=anna@example.test&utm_source=anna");
    wait(999);
    expect(invoke).not.toHaveBeenCalled();
    wait(5000);
    expect(invoke.mock.calls).toEqual([["track-visitor", { body: { pagePath: "/blog/a-post/" } }]]);
  });

  it("adds the label of our own link", () => {
    open("/?utm_source=LinkedIn&utm_campaign=hr-cover");
    wait(1000);
    expect(invoke.mock.calls).toEqual([["track-visitor", { body: { pagePath: "/", source: "linkedin" } }]]);
  });

  it("waits until the page is in front of the reader", () => {
    show("hidden");
    open("/");
    wait(10_000);
    expect(invoke).not.toHaveBeenCalled();
    show("visible");
    wait(1000);
    expect(invoke).toHaveBeenCalledTimes(1);
  });

  it("leaves out a page the reader passed in under a second", () => {
    open("/");
    wait(400);
    act(() => go("/about-us/"));
    wait(1000);
    expect(invoke.mock.calls).toEqual([["track-visitor", { body: { pagePath: "/about-us/" } }]]);
  });

  it("counts neither machines nor admins", () => {
    setWebdriver(true);
    open("/");
    wait(2000);
    setWebdriver(false);
    admin.isAdmin = true;
    open("/");
    wait(2000);
    expect(invoke).not.toHaveBeenCalled();
  });

  it("deletes the old visitor ID and saves nothing", () => {
    localStorage.setItem("mh_visitor_id", "11111111-2222-4333-8444-555555555555");
    open("/");
    wait(2000);
    expect(localStorage.length).toBe(0);
    expect(document.cookie).toBe("");
  });

  it("knows the same labels as the server", () => {
    expect(SOURCE_LABELS).toEqual(SERVER_LABELS);
  });
});
