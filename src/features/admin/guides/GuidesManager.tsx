/**
 * GuidesManager — the admin's Guides screen (owner, 18 Dec 2026).
 *
 * Blog posts and Work pieces each have their own fill-in form; guides
 * now do too. Every free guide (a `guides/<slug>` CMS page) is listed
 * here instead of under Pages, and opens in a form that follows the
 * guide template top to bottom: headline, when to use it, steps, adapt
 * it, the template to copy, the worked example, questions and the
 * booking question. The form writes the same page rows the page builder
 * edits (see `guideForm.ts`), so "Open in page builder" stays available
 * for layout changes and nothing is stored twice.
 *
 * Live guides keep the draft/publish rule (US11): edits wait in the
 * draft until Publish. A guide cannot be published while a part of the
 * template is still empty (`missingBeforePublish`).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import ActionMenu from "../ui/ActionMenu";
import { MENU_DIVIDER } from "../ui/menu";
import ImagePickerField from "../ImagePickerField";
import SeoFields from "../site-editor/SeoFields";
import { Field, SelectField, TextAreaField } from "../site-editor/FieldComponents";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { SpinnerButton } from "@/components/ui/spinner-button";
import { runDbAction } from "@/services/db-helpers";
import { deleteCmsPage, updateCmsPageMeta } from "@/services/cmsPages";
import { createRedirect } from "@/services/redirects";
import { notifyIndexNow } from "@/services/searchEngines";
import { editedSearchValue } from "@/services/searchDrafts";
import { rowsToPlainText } from "@/services/aiSummary";
import { fetchAllWorkItems } from "@/services/workItems";
import { hasUnpublishedChanges } from "../overviewTasks";
import { cmsPagePath } from "@/lib/cmsPagePath";
import { GUIDE_PILLAR_ORDER, PILLAR_TITLES } from "@/lib/guides/guides";
import { pillarColorFromKey } from "@/lib/constants/pillarColors";
import {
  GUIDE_PREFIX, createGuidePage, fetchGuidePages, fetchGuidesHub, guideSlugFree,
  moveGuidePage, publishGuidePage, saveGuideRows, unpublishGuidePage, type GuidePageRecord,
} from "@/services/guidePages";
import {
  applyGuideForm, blankGuideForm, fieldHtml, hasExtraFormatting, missingBeforePublish,
  newGuideRows, readGuideForm, words, type GuideFaqForm, type GuideField, type GuideForm, type GuideItemForm,
} from "./guideForm";

interface PageRef { id: string; slug: string; title: string }
interface Props {
  /** Opens a page in the canvas builder (same callback Pages uses). */
  onEditPage?: (page: PageRef | null) => void;
}

const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const guidePart = (slug: string) => slug.slice(GUIDE_PREFIX.length);
const PILLAR_OPTIONS = GUIDE_PILLAR_ORDER.map((p) => ({ label: PILLAR_TITLES[p], value: p }));
const rowsOf = (p: GuidePageRecord): unknown[] => {
  const draft = p.draft_page_rows as unknown[] | null;
  return Array.isArray(draft) && draft.length ? draft : ((p.page_rows as unknown[]) ?? []);
};
/** The saved row a `runDbAction` result carries (null on failure). */
const recOf = (res: unknown): GuidePageRecord | null => ((res as { data?: GuidePageRecord | null } | null)?.data ?? null);
const when = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

const GuidesManager = ({ onEditPage }: Props) => {
  const [guides, setGuides] = useState<GuidePageRecord[]>([]);
  const [hub, setHub] = useState<{ id: string; slug: string; title: string; status: string } | null>(null);
  const [workOptions, setWorkOptions] = useState<{ label: string; value: string }[]>([]);
  const [loading, setLoading] = useState(true);
  // `?guide=<id>` opens one guide straight away (SEO checks link here).
  const [editingId, setEditingId] = useState<string | null>(() => {
    try { return new URLSearchParams(window.location.search).get("guide"); } catch { return null; }
  });
  const [query, setQuery] = useState("");
  const [pillar, setPillar] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    const [{ data }, { data: hubRow }, { data: work }] = await Promise.all([fetchGuidePages(), fetchGuidesHub(), fetchAllWorkItems()]);
    setGuides((data as GuidePageRecord[]) ?? []);
    setHub(hubRow ?? null);
    setWorkOptions(((work as { slug: string; title: string }[]) ?? []).map((w) => ({ label: w.title || w.slug, value: w.slug })));
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const replace = (rec: GuidePageRecord) => setGuides((prev) => prev.map((g) => (g.id === rec.id ? rec : g)));

  const editing = guides.find((g) => g.id === editingId) ?? null;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return guides.filter((g) => {
      const f = readGuideForm(rowsOf(g));
      if (pillar && f.pillar !== pillar) return false;
      return !q || `${g.title} ${g.slug}`.toLowerCase().includes(q);
    });
  }, [guides, query, pillar]);

  if (loading) return <ListSkeleton rows={4} rowHeight="h-12" />;

  if (editing) {
    return (
      <GuideEditor
        key={editing.id}
        page={editing}
        workOptions={workOptions.map((o) => {
          /* Each Work piece shows one guide: name the guide that already
             claims a piece, so two guides never fight over one page. */
          const other = guides.find((g) => g.id !== editing.id && readGuideForm(rowsOf(g)).work === o.value);
          return other ? { ...o, label: `${o.label} (already linked to "${other.title}")` } : o;
        })}
        onBack={() => setEditingId(null)}
        onChange={replace}
        onEditPage={onEditPage}
      />
    );
  }

  const togglePublish = async (g: GuidePageRecord) => {
    if (g.status === "published") {
      const res = await runDbAction({ action: () => unpublishGuidePage(g.id), successMessage: "Taken off the site" });
      const rec = recOf(res);
      if (rec) replace(rec);
      return;
    }
    const missing = missingBeforePublish(readGuideForm(rowsOf(g)));
    if (missing.length) { toast.error(`Fill these first: ${missing.join(", ")}`); setEditingId(g.id); return; }
    const res = await runDbAction({ action: () => publishGuidePage(g, rowsOf(g), readGuideForm(rowsOf(g)).title || g.title), successMessage: "Published" });
    const rec = recOf(res);
    if (rec) { replace(rec); notifyIndexNow([cmsPagePath(g.slug), "/guides/"]); }
  };

  const remove = async (g: GuidePageRecord) => {
    if (!confirm(`Delete "${g.title}"? Visitors who had the link go to the Guides page instead.`)) return;
    const res = await runDbAction({ action: () => deleteCmsPage(g.id), successMessage: "Deleted" });
    if (res !== null) {
      if (g.status === "published") createRedirect(`/${g.slug}`, "/guides/", "auto");
      setGuides((prev) => prev.filter((x) => x.id !== g.id));
    }
  };

  return (
    <div className="admin-page space-y-4">
      <div className="admin-page-head">
        <h2 className="admin-h2">Guides</h2>
        <div className="admin-grow" />
        <select className="admin-search" style={{ maxWidth: 220 }} value={pillar} onChange={(e) => setPillar(e.target.value)} aria-label="Show one service">
          <option value="">Every service</option>
          {PILLAR_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <input className="admin-search" placeholder="Find a guide" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Find a guide" />
        <button type="button" className="admin-btn primary" onClick={() => setCreating((v) => !v)}>
          <Plus size={14} aria-hidden /> New guide
        </button>
      </div>
      <p className="admin-sub">
        Each guide follows the same template: fill in the boxes, then publish. Guides sit on the Guides page under their service, newest first.
      </p>

      {creating && (
        <NewGuidePanel
          onCancel={() => setCreating(false)}
          onCreated={(rec) => { setCreating(false); setGuides((prev) => [rec, ...prev]); setEditingId(rec.id); }}
        />
      )}

      <table className="admin-table">
        <thead>
          <tr><th>Guide</th><th>Service</th><th>Status</th><th>Updated</th><th className="act"></th></tr>
        </thead>
        <tbody>
          {hub && (
            <tr>
              <td className="n">
                The Guides page<span className="admin-tag">lists every guide</span>
                <div className="admin-sub">/guides/</div>
              </td>
              <td className="m">All services</td>
              <td><span className={`admin-st ${hub.status === "published" ? "live" : "draft"}`}>{hub.status === "published" ? "Live" : "Draft"}</span></td>
              <td className="m">—</td>
              <td className="act">
                <button type="button" className="admin-link" onClick={() => onEditPage?.({ id: hub.id, slug: hub.slug, title: hub.title })}>Edit page</button>
              </td>
            </tr>
          )}
          {visible.map((g) => {
            const f = readGuideForm(rowsOf(g));
            const live = g.status === "published";
            const changes = live && hasUnpublishedChanges(g as never);
            const colour = pillarColorFromKey(f.pillar);
            return (
              <tr key={g.id}>
                <td className="n">
                  <button type="button" className="admin-link" style={{ textAlign: "left" }} onClick={() => setEditingId(g.id)}>{g.title || "(no headline yet)"}</button>
                  <div className="admin-sub">{cmsPagePath(g.slug)}</div>
                </td>
                <td className="m">
                  {colour && <span aria-hidden className="admin-dot" style={{ background: colour, marginRight: 6 }} />}
                  {f.pillar ? PILLAR_TITLES[f.pillar] : "—"}
                </td>
                <td>
                  <span className={`admin-st ${changes ? "changes" : live ? "live" : "draft"}`}>{changes ? "Unpublished changes" : live ? "Live" : "Draft"}</span>
                </td>
                <td className="m">{when(g.updated_at || g.created_at)}</td>
                <td className="act">
                  <button type="button" className="admin-link" onClick={() => setEditingId(g.id)}>Edit</button>
                  <ActionMenu
                    label={`Actions for ${g.title}`}
                    items={[
                      { key: "edit", label: "Edit", onSelect: () => setEditingId(g.id) },
                      { key: "view", label: live ? "View live" : "Preview", onSelect: () => window.open(`${cmsPagePath(g.slug)}${live ? "" : "?preview=draft"}`, "_blank", "noopener,noreferrer") },
                      { key: "builder", label: "Open in page builder", onSelect: () => onEditPage?.({ id: g.id, slug: g.slug, title: g.title }) },
                      MENU_DIVIDER,
                      { key: "pub", label: live ? "Take off the site" : "Publish", onSelect: () => togglePublish(g) },
                      MENU_DIVIDER,
                      { key: "del", label: "Delete", danger: true, onSelect: () => remove(g) },
                    ]}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {guides.length > 0 && visible.length === 0 && <p className="admin-sub">No guide matches.</p>}
      {guides.length === 0 && <p className="admin-panel admin-empty">No guides yet. Press "New guide" to start one from the template.</p>}
    </div>
  );
};

/* ── New guide ───────────────────────────────────────────────────── */

const NewGuidePanel = ({ onCancel, onCreated }: { onCancel: () => void; onCreated: (rec: GuidePageRecord) => void }) => {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [pillar, setPillar] = useState<string>("ic");
  const [busy, setBusy] = useState(false);

  const create = async () => {
    const t = title.trim();
    const s = slugify(slug || t);
    if (!t) { toast.error("Give the guide a headline first"); return; }
    if (!s) { toast.error("The address needs letters or numbers"); return; }
    const full = `${GUIDE_PREFIX}${s}`;
    setBusy(true);
    try {
      if (!(await guideSlugFree(full))) { toast.error(`/${full}/ is taken. Pick another address.`); return; }
      const form: GuideForm = { ...blankGuideForm(), title: t, pillar: pillar as GuideForm["pillar"] };
      const res = await runDbAction({ action: () => createGuidePage(t, full, newGuideRows(s, form)), successMessage: "Guide started as a draft" });
      const rec = recOf(res);
      if (rec) onCreated(rec);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-panel" style={{ padding: 12 }}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="font-body text-[11px] block mb-1" style={{ color: "hsl(var(--muted-foreground))" }}>Headline</label>
          <input className="admin-input" value={title} placeholder="How to run a town hall people turn up for"
            onChange={(e) => { setTitle(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)); }} autoFocus />
        </div>
        <div>
          <label className="font-body text-[11px] block mb-1" style={{ color: "hsl(var(--muted-foreground))" }}>Address (after /guides/)</label>
          <input className="admin-input" value={slug} placeholder="how-to-run-a-town-hall" onChange={(e) => { setSlugTouched(true); setSlug(slugify(e.target.value)); }} />
        </div>
        <div>
          <label className="font-body text-[11px] block mb-1" style={{ color: "hsl(var(--muted-foreground))" }}>Service</label>
          <select className="admin-input" value={pillar} onChange={(e) => setPillar(e.target.value)}>
            {PILLAR_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>
      <p className="admin-sub" style={{ marginTop: 6 }}>It starts as a draft with every part of the template ready to fill in. Nothing goes on the site until you publish.</p>
      <div className="flex gap-2 mt-3">
        <SpinnerButton className="admin-btn primary" isLoading={busy} loadingLabel="Starting…" onClick={create}>Start the guide</SpinnerButton>
        <button type="button" className="admin-btn" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
};

/* ── The fill-in form ────────────────────────────────────────────── */

const GuideEditor = ({
  page, workOptions, onBack, onChange, onEditPage,
}: {
  page: GuidePageRecord;
  workOptions: { label: string; value: string }[];
  onBack: () => void;
  onChange: (rec: GuidePageRecord) => void;
  onEditPage?: (page: PageRef | null) => void;
}) => {
  const [record, setRecord] = useState(page);
  const [rows, setRows] = useState<unknown[]>(() => rowsOf(page));
  const form = useMemo(() => readGuideForm(rows), [rows]);
  const rich = useMemo(() => fieldHtml(rows), [rows]);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  // Saves run one after another so a quick second edit never overtakes the first.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const rowsRef = useRef(rows);
  rowsRef.current = rows;

  const live = record.status === "published";
  const slug = guidePart(record.slug);
  const missing = missingBeforePublish(form);
  const changes = live && hasUnpublishedChanges(record as never);

  const commit = useCallback((next: GuideForm) => {
    const prev = readGuideForm(rowsRef.current);
    const nextRows = applyGuideForm(rowsRef.current, prev, next, slug);
    if (nextRows === rowsRef.current) return;
    rowsRef.current = nextRows;
    setRows(nextRows);
    setSaving(true);
    queue.current = queue.current.then(async () => {
      const { data, error } = await saveGuideRows(record, nextRows, next.title.trim() || record.title);
      if (error) toast.error(`Not saved: ${error.message}`);
      else if (data) { setRecord(data as GuidePageRecord); onChange(data as GuidePageRecord); }
      setSaving(false);
    });
  }, [record, slug, onChange]);

  const set = <K extends GuideField>(key: K) => (value: GuideForm[K]) => commit({ ...readGuideForm(rowsRef.current), [key]: value });

  const saveSearch = (field: "meta_title" | "meta_description" | "ai_summary") => async (value: string) => {
    const res = await runDbAction({
      action: () => updateCmsPageMeta(record.id, field, value, live),
      successMessage: live ? "Saved. It goes live when you publish." : "Saved",
    });
    if (res !== null) {
      const next = { ...record, ...(live ? { [`draft_${field}`]: value } : { [field]: value, [`draft_${field}`]: null }) } as GuidePageRecord;
      setRecord(next);
      onChange(next);
    }
  };

  const changeAddress = async (value: string) => {
    const s = slugify(value);
    if (!s || s === slug) return;
    const full = `${GUIDE_PREFIX}${s}`;
    if (!(await guideSlugFree(full, record.id))) { toast.error(`/${full}/ is taken.`); return; }
    const res = await runDbAction({ action: () => moveGuidePage(record.id, full), successMessage: "Address changed" });
    const rec = recOf(res);
    if (rec) {
      if (live) createRedirect(`/${record.slug}`, `/${full}`, "auto");
      setRecord(rec);
      onChange(rec);
    }
  };

  const publish = async () => {
    if (missing.length) { toast.error(`Fill these first: ${missing.join(", ")}`); return; }
    setPublishing(true);
    await queue.current;
    const res = await runDbAction({ action: () => publishGuidePage(record, rowsRef.current, form.title.trim() || record.title), successMessage: "Published" });
    setPublishing(false);
    const rec = recOf(res);
    if (rec) {
      setRecord(rec);
      onChange(rec);
      notifyIndexNow([cmsPagePath(record.slug), "/guides/"]);
    }
  };

  const path = cmsPagePath(record.slug);
  const extra = (k: GuideField) => hasExtraFormatting(rich[k]);

  return (
    <div className="space-y-4" style={{ maxWidth: 880 }}>
      <button type="button" onClick={onBack} className="admin-link">← All guides</button>
      <div className="admin-page-head">
        <h2 className="admin-h2" style={{ minWidth: 0 }}>{form.title || "New guide"}</h2>
        <div className="admin-grow" />
        <span className="admin-sub">{saving ? "Saving…" : "All changes saved"}</span>
      </div>

      <div className="admin-panel flex items-center gap-3 flex-wrap" style={{ padding: 12 }}>
        <span className={`admin-st ${changes ? "changes" : live ? "live" : "draft"}`}>{changes ? "Unpublished changes" : live ? "Live" : "Draft"}</span>
        <SpinnerButton className="admin-btn primary" isLoading={publishing} loadingLabel="Publishing…" disabled={(live && !changes) || missing.length > 0} onClick={publish}>
          {live ? "Publish changes" : "Publish"}
        </SpinnerButton>
        <a className="admin-btn" href={`${path}?preview=draft`} target="_blank" rel="noopener noreferrer">Preview</a>
        {live && <a className="admin-btn ghost" href={path} target="_blank" rel="noopener noreferrer">View live</a>}
        <button type="button" className="admin-btn ghost" onClick={() => onEditPage?.({ id: record.id, slug: record.slug, title: record.title })}>Open in page builder</button>
        <span className="admin-sub">
          {live ? "Edits wait here until you publish them." : "This guide is a draft. Nobody sees it until you publish."}
        </span>
        {missing.length > 0 && (
          <p className="admin-sub w-full" style={{ color: "hsl(var(--admin-warn))" }}>
            Still empty: {missing.join(", ")}. Publish switches on once these are filled.
          </p>
        )}
      </div>

      <nav aria-label="Parts of the guide" className="flex flex-wrap gap-x-3 gap-y-1">
        {PARTS.map((t, i) => (
          <button key={t} type="button" className="admin-link" onClick={() => document.getElementById(`guide-part-${i + 1}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}>
            {i + 1}. {t}
          </button>
        ))}
      </nav>

      <Part n={1} title="Top of the page" hint="The headline, the picture and the first answer a reader sees.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Field label="Headline" value={form.title} onChange={set("title")} hint="Also the guide's name on cards and links. Start with 'How to…' where it fits." />
          <Field label="Second line, in the service colour" value={form.accent} onChange={set("accent")} hint="Optional. A short promise, e.g. 'Make it worth leaving Slack for.'" />
          <SelectField label="Service" value={form.pillar} onChange={(v) => set("pillar")(v as GuideForm["pillar"])} options={PILLAR_OPTIONS} />
          <div>
            <SelectField label="Work piece it comes from" value={form.work} onChange={set("work")} options={[{ label: "None (a stand-alone guide)", value: "" }, ...workOptions]} />
            <p className="font-body text-xs text-muted-foreground mt-1">
              This links both pages: once the guide is live, that Work page shows a "Free guide" card and closes on this guide's booking question. Nothing else to set up.
            </p>
          </div>
          <Field label="Address" value={slug} onChange={changeAddress} hint={`The page lives at /guides/${slug}/.${live ? " Changing it adds a redirect from the old address." : ""}`} />
        </div>
        <ImagePickerField label="Cover picture" value={form.cover} onChange={set("cover")} altValue={form.coverAlt} onAltChange={set("coverAlt")} />
        <TextAreaField label="Opening answer" value={form.intro} onChange={set("intro")} rows={4}
          hint={`${words(form.intro)} words. Answer the headline's question straight away, in 40 to 60 words.`} />
        {extra("intro") && <ExtraNote />}
      </Part>

      <Part n={2} title="When to use it" hint="Who this is for and the moment they need it.">
        <Field label="Heading" value={form.whenTitle} onChange={set("whenTitle")} hint="e.g. 'When news reaches people late'" />
        <TextAreaField label="Text" value={form.whenText} onChange={set("whenText")} rows={5} hint="Leave an empty line between paragraphs." />
        {extra("whenText") && <ExtraNote />}
      </Part>

      <Part n={3} title="Step by step" hint="The method, one card per step. Five or six steps read well.">
        <Field label="Heading" value={form.stepsTitle} onChange={set("stepsTitle")} hint="e.g. 'Six steps to a town hall people plan around'" />
        <ItemsEditor items={form.steps} onChange={set("steps")} noun="step" titleLabel="Step name" textLabel="What to do" />
        {extra("steps") && <ExtraNote />}
      </Part>

      <Part n={4} title="Adapt it" hint="How the method changes for a smaller, remote or different company.">
        <Field label="Heading" value={form.adaptTitle} onChange={set("adaptTitle")} />
        <ItemsEditor items={form.adapt} onChange={set("adapt")} noun="situation" titleLabel="Situation" textLabel="What to change" />
        {extra("adapt") && <ExtraNote />}
      </Part>

      <Part n={5} title="Copy this" hint="A template or checklist, folded closed on the page until the reader opens it.">
        <Field label="Heading" value={form.templateTitle} onChange={set("templateTitle")} hint="e.g. 'A one-hour town hall run sheet'" />
        <TextAreaField label="One line before it" value={form.templateIntro} onChange={set("templateIntro")} rows={2} />
        <Field label="Button that opens it" value={form.templateFold} onChange={set("templateFold")} hint="e.g. 'Show the run sheet'" />
        <TextAreaField label="The template" value={form.templateLines} onChange={set("templateLines")} rows={8} hint="One line per item. Each line becomes a ticked line on the page." />
        {extra("templateLines") && <ExtraNote />}
      </Part>

      <Part n={6} title="See it done" hint="The real example this guide comes from, with a link to it.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Field label="Small heading" value={form.proofEyebrow} onChange={set("proofEyebrow")} />
          <Field label="Heading" value={form.proofTitle} onChange={set("proofTitle")} />
        </div>
        <TextAreaField label="Text" value={form.proofText} onChange={set("proofText")} rows={4} hint="Link with [Read the case study](/work/your-piece/)." />
        {extra("proofText") && <ExtraNote />}
      </Part>

      <Part n={7} title="Questions" hint="Three short questions people search for, each with a plain answer.">
        <FaqEditor items={form.faq} onChange={set("faq")} />
        <div style={{ maxWidth: 240 }}>
          <label className="font-body text-[10px] uppercase tracking-wider text-muted-foreground mb-1 block">Last checked</label>
          <input type="date" className="admin-input" value={form.checked} onChange={(e) => set("checked")(e.target.value)} />
          <p className="admin-sub" style={{ marginTop: 4 }}>Printed under the questions with your name.</p>
        </div>
        {extra("faq") && <ExtraNote />}
      </Part>

      <Part n={8} title="Booking block" hint="The last block on the page, with your calendar under it.">
        <Field label="Question in the heading" value={form.struggle} onChange={set("struggle")} hint="e.g. 'Struggling to get people to your town halls?' The line 'Lift the lid first.' follows it." />
      </Part>

      <Part n={9} title="Card and search" hint="How the guide shows on the Guides page, in the footer and in search results.">
        <TextAreaField label="Card line" value={form.card} onChange={set("card")} rows={2} hint="Under the title on the guide's card: the result, then what is inside to copy." />
        <TextAreaField label="Plain answer (footer, 'In plain words')" value={form.answer} onChange={set("answer")} rows={3}
          hint={`${words(form.answer)} words; aim for 25 to 45. What the guide is and who it is for.`} />
        <SeoFields
          metaTitle={editedSearchValue(record, "meta_title")}
          metaDescription={editedSearchValue(record, "meta_description")}
          onTitleChange={saveSearch("meta_title")}
          onDescriptionChange={saveSearch("meta_description")}
          aiSummary={editedSearchValue(record, "ai_summary")}
          onAiSummaryChange={saveSearch("ai_summary")}
          aiSourceTitle={form.title}
          aiSourceContent={rowsToPlainText(rows as never)}
        />
      </Part>
    </div>
  );
};

/* ── Small parts ─────────────────────────────────────────────────── */

/** The form's parts, in page order (also the jump links at the top). */
const PARTS = ["Top of the page", "When to use it", "Step by step", "Adapt it", "Copy this", "See it done", "Questions", "Booking block", "Card and search"];

/** One part of the guide, numbered in page order, with a line on what it is for. */
const Part = ({ n, title, hint, children }: { n: number; title: string; hint: string; children: React.ReactNode }) => (
  <section id={`guide-part-${n}`} className="admin-panel space-y-3" style={{ padding: 16, scrollMarginTop: 12 }}>
    <header>
      <h3 className="font-display text-base font-bold text-foreground">{n}. {title}</h3>
      <p className="admin-sub">{hint}</p>
    </header>
    {children}
  </section>
);

const ExtraNote = () => (
  <p className="admin-sub" style={{ color: "hsl(var(--admin-warn))" }}>
    This part has formatting from the page builder that the form does not show (italics or colour, for example). Your words are safe; editing this box here keeps the words and drops that formatting.
  </p>
);

/** A list of title + text pairs (steps, adapt-it situations) with add, remove and reorder. */
const ItemsEditor = ({ items, onChange, noun, titleLabel, textLabel }: { items: GuideItemForm[]; onChange: (v: GuideItemForm[]) => void; noun: string; titleLabel: string; textLabel: string }) => {
  const update = (i: number, patch: Partial<GuideItemForm>) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const move = (i: number, dir: -1 | 1) => {
    const next = [...items];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-2" data-field-group="">
      {items.map((it, i) => (
        <div key={`${i}-${items.length}`} className="admin-panel" style={{ padding: 10 }}>
          <div className="flex items-center gap-2 mb-2">
            <strong className="font-body text-xs">{noun[0].toUpperCase() + noun.slice(1)} {i + 1}</strong>
            <div className="admin-grow" style={{ flex: 1 }} />
            <button type="button" className="admin-btn ghost icon" aria-label={`Move ${noun} ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={12} /></button>
            <button type="button" className="admin-btn ghost icon" aria-label={`Move ${noun} ${i + 1} down`} disabled={i === items.length - 1} onClick={() => move(i, 1)}><ArrowDown size={12} /></button>
            <button type="button" className="admin-btn ghost icon" aria-label={`Remove ${noun} ${i + 1}`} onClick={() => onChange(items.filter((_, j) => j !== i))}><Trash2 size={12} /></button>
          </div>
          <div className="space-y-2">
            <Field label={titleLabel} value={it.title} onChange={(v) => update(i, { title: v })} />
            <TextAreaField label={textLabel} value={it.text} onChange={(v) => update(i, { text: v })} rows={3} />
          </div>
        </div>
      ))}
      <button type="button" className="admin-btn" onClick={() => onChange([...items, { title: "", text: "" }])}>
        <Plus size={13} aria-hidden /> Add a {noun}
      </button>
    </div>
  );
};

/** Questions and answers. */
const FaqEditor = ({ items, onChange }: { items: GuideFaqForm[]; onChange: (v: GuideFaqForm[]) => void }) => (
  <ItemsEditor
    items={items.map((f) => ({ title: f.q, text: f.a }))}
    onChange={(v) => onChange(v.map((x) => ({ q: x.title, a: x.text })))}
    noun="question"
    titleLabel="Question"
    textLabel="Answer"
  />
);

export default GuidesManager;
