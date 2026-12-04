/**
 * Work showcase — registry entry point.
 *
 * One large work card and four small ones beside it (Home, owner
 * 4 Dec 2026). The items come from `work_items` at render time; the row
 * hides itself publicly when none of its picks is published.
 */
import { lazy } from "react";
import { registerWidget } from "@/lib/WidgetRegistry";
import { LayoutDashboard } from "lucide-react";
import WorkShowcaseRow from "./WorkShowcaseRow";
import { workShowcaseSchema, WORK_SHOWCASE_DEFAULTS, type WorkShowcaseContent } from "./schema";

// Lazy on purpose: this file is imported at boot for the public site.
const WorkShowcaseAdmin = lazy(() => import("./WorkShowcaseAdmin"));

registerWidget<WorkShowcaseContent>({
  type: "work_showcase",
  label: "Work showcase",
  icon: LayoutDashboard,
  category: "Content",
  schema: workShowcaseSchema,
  defaultData: WORK_SHOWCASE_DEFAULTS,
  adminComponent: WorkShowcaseAdmin,
  frontendComponent: WorkShowcaseRow,
  render: ({ row }) => <WorkShowcaseRow row={row} />,
});

export { workShowcaseSchema, WORK_SHOWCASE_DEFAULTS };
export type { WorkShowcaseContent };
