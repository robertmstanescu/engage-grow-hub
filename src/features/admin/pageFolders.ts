/**
 * Folders for the admin's Pages list (owner, 18 Dec 2026: "give the
 * option of having folders in the Pages tab").
 *
 * Folders are an admin filing aid only: they never change a page's
 * address or anything on the site. They live in one `site_content` row,
 * `admin_page_folders`, which the public cannot read (it is not on the
 * public-section allowlist), so no schema change was needed.
 *
 * Two kinds of folder:
 *   - your own folders (made, renamed and removed in the Pages list), and
 *   - automatic ones: a page whose address sits under another page
 *     (`services/pay-transparency` under `services`) files itself with
 *     that parent, unless you moved it into one of your own folders.
 *
 * `groupPages` is pure so the grouping is tested without a browser.
 */

/** The `site_content` key the folders are stored under. */
export const PAGE_FOLDERS_KEY = "admin_page_folders";

export interface PageFolder { id: string; name: string }

export interface PageFoldersData {
  folders: PageFolder[];
  /** Page id -> folder id. */
  assign: Record<string, string>;
}

export const EMPTY_FOLDERS: PageFoldersData = { folders: [], assign: {} };

/** Read stored folders defensively (malformed data becomes empty). */
export const readFolders = (raw: unknown): PageFoldersData => {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const folders = Array.isArray(r.folders)
    ? (r.folders as unknown[])
        .filter((f): f is PageFolder => !!f && typeof (f as PageFolder).id === "string" && typeof (f as PageFolder).name === "string")
        .map((f) => ({ id: f.id, name: f.name }))
    : [];
  const ids = new Set(folders.map((f) => f.id));
  const assign: Record<string, string> = {};
  if (r.assign && typeof r.assign === "object") {
    for (const [page, folder] of Object.entries(r.assign as Record<string, unknown>)) {
      if (typeof folder === "string" && ids.has(folder)) assign[page] = folder;
    }
  }
  return { folders, assign };
};

/** A new folder id (stable, unique enough for a handful of folders). */
export const newFolderId = () => `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export interface FolderGroup<P> {
  /** Your folder's id, or `auto:<parent slug>` for an automatic one. */
  id: string;
  name: string;
  auto: boolean;
  pages: P[];
}

type PageLike = { id: string; slug: string; title: string };

/**
 * Sort pages into folders. Returns your folders (in their saved order,
 * empty ones included so they can be filled), then automatic folders
 * (A to Z), then the pages in no folder. Page order inside a group
 * follows the input order.
 */
export const groupPages = <P extends PageLike>(pages: P[], data: PageFoldersData): { groups: FolderGroup<P>[]; loose: P[] } => {
  const own = new Map<string, FolderGroup<P>>(data.folders.map((f) => [f.id, { id: f.id, name: f.name, auto: false, pages: [] }]));
  const bySlug = new Map(pages.map((p) => [p.slug, p]));
  const auto = new Map<string, FolderGroup<P>>();
  const loose: P[] = [];
  // A parent with children gets an automatic folder, which it opens.
  const parents = new Set(pages.map((p) => p.slug.split("/")).filter((s) => s.length > 1).map((s) => s[0]));
  for (const p of pages) {
    const mine = data.assign[p.id];
    if (mine && own.has(mine)) { own.get(mine)!.pages.push(p); continue; }
    const top = p.slug.split("/")[0];
    if (parents.has(top)) {
      if (!auto.has(top)) auto.set(top, { id: `auto:${top}`, name: bySlug.get(top)?.title || top, auto: true, pages: [] });
      auto.get(top)!.pages.push(p);
      continue;
    }
    loose.push(p);
  }
  // The parent page leads its automatic folder.
  for (const [top, g] of auto) g.pages.sort((a, b) => (a.slug === top ? -1 : b.slug === top ? 1 : 0));
  const autos = [...auto.values()].sort((a, b) => a.name.localeCompare(b.name, "en"));
  return { groups: [...own.values(), ...autos], loose };
};

/** Folders after a page moves (`""` takes it out of every folder). */
export const movePage = (data: PageFoldersData, pageId: string, folderId: string): PageFoldersData => {
  const assign = { ...data.assign };
  if (folderId) assign[pageId] = folderId;
  else delete assign[pageId];
  return { ...data, assign };
};

/** Folders after one is removed: its pages go back to no folder. */
export const removeFolder = (data: PageFoldersData, folderId: string): PageFoldersData => ({
  folders: data.folders.filter((f) => f.id !== folderId),
  assign: Object.fromEntries(Object.entries(data.assign).filter(([, f]) => f !== folderId)),
});
