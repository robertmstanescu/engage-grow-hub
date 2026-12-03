/**
 * The service page a blog post's category belongs to, for the prerender.
 *
 * The live page gets this link from `serviceForCategory`
 * (src/features/widgets/article/postRows.ts), which builds it from
 * PILLAR_NAMES + PILLAR_KEY_TO_SLUG. The prerender runs as plain Node and
 * cannot import TypeScript, so the six names are listed here once more;
 * `relatedService.test.ts` fails if the two lists ever disagree.
 * General (and any unknown category) has no service and returns null.
 */
export const SERVICE_BY_CATEGORY = {
  "internal communications": { name: "Internal Communications", path: "/services/internal-communications/" },
  "employee experience": { name: "Employee Experience", path: "/services/employee-experience/" },
  "people operations": { name: "People Operations", path: "/services/people-operations/" },
  "fractional hrbp": { name: "Fractional HRBP", path: "/services/fractional-hrbp/" },
  "pay transparency": { name: "Pay Transparency", path: "/services/pay-transparency/" },
  "manager enablement": { name: "Manager Enablement", path: "/services/manager-enablement/" },
};

/** @param {string | null | undefined} category */
export function relatedServiceFor(category) {
  const key = String(category ?? "").trim().toLowerCase();
  return SERVICE_BY_CATEGORY[key] ?? null;
}
