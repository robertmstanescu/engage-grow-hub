/**
 * The prerender's copy of the category → service map must match the one
 * the live page uses, so a crawler and a reader see the same related link.
 */
import { describe, it, expect } from "vitest";
import { SERVICE_BY_CATEGORY, relatedServiceFor } from "../../../../../scripts/lib/relatedService.mjs";
import { serviceForCategory } from "../postRows";
import { PILLAR_NAMES } from "@/features/site/work/workLabels";

describe("relatedServiceFor (prerender)", () => {
  it("matches serviceForCategory for every service and for General", () => {
    const names = Object.values(PILLAR_NAMES);
    expect(Object.keys(SERVICE_BY_CATEGORY)).toHaveLength(names.length);
    for (const name of names) {
      const live = serviceForCategory(name);
      expect(relatedServiceFor(name)).toEqual({ name: live?.name, path: live?.path });
    }
    expect(relatedServiceFor("General")).toBeNull();
    expect(relatedServiceFor(null)).toBeNull();
  });
});
