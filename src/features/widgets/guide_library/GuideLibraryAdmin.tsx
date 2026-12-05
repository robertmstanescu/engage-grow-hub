import { EyebrowField, Field } from "@/features/admin/site-editor/FieldComponents";

/**
 * GuideLibraryAdmin — the row only holds an optional heading; the guides
 * themselves are the published `guides/...` pages, sorted by service.
 */
interface Props {
  content: Record<string, unknown>;
  onChange: (field: string, value: unknown) => void;
}

const GuideLibraryAdmin = ({ content, onChange }: Props) => (
  <div className="space-y-3">
    <EyebrowField
      value={String(content.eyebrow || "")}
      color={String(content.color_eyebrow || "")}
      onChange={(v) => onChange("eyebrow", v)}
      onColorChange={(v) => onChange("color_eyebrow", v)}
    />
    <Field
      label="Heading"
      value={typeof content.title === "string" ? content.title : ""}
      onChange={(v) => onChange("title", v)}
      hint="Optional. The guides themselves are every published page under /guides/, sorted by service."
    />
  </div>
);

export default GuideLibraryAdmin;
