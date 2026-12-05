/**
 * Guide library — registry entry point.
 *
 * The free guides with a service filter and one row per service, placed
 * on the /guides/ page like any other block.
 */
import { lazy } from "react";
import { registerWidget } from "@/lib/WidgetRegistry";
import { BookOpen } from "lucide-react";
import GuideLibraryRow from "./GuideLibraryRow";
import { guideLibrarySchema, GUIDE_LIBRARY_DEFAULTS, type GuideLibraryContent } from "./schema";

// Lazy on purpose: this file is imported at boot for the public site.
const GuideLibraryAdmin = lazy(() => import("./GuideLibraryAdmin"));

registerWidget<GuideLibraryContent>({
  type: "guide_library",
  label: "Guide library",
  icon: BookOpen,
  category: "Content",
  schema: guideLibrarySchema,
  defaultData: GUIDE_LIBRARY_DEFAULTS,
  adminComponent: GuideLibraryAdmin,
  frontendComponent: GuideLibraryRow,
  render: ({ row }) => <GuideLibraryRow row={row} />,
});

