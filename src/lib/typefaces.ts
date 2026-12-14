/**
 * The site's typefaces, and the names they replaced.
 *
 * The owner changed two faces on 10 Nov 2026: headings from Bricolage
 * Grotesque to Funnel Display, handwriting from Architects Daughter to
 * Playwrite Cuba. Brand settings and rich text saved before that still
 * carry the old names; `currentFace` reads them as the new faces at
 * render time so nothing saved has to be rewritten.
 *
 * On 14 Dec 2026 the owner moved handwriting to Literata, the quote
 * face, so Playwrite Cuba is retired the same way.
 */
export const HEADING_FACE = "Funnel Display";
/** Every quote (owner, 25 Nov 2026). */
export const QUOTE_FACE = "Literata";
/** Handwritten notes: Literata since 14 Dec 2026 (owner), was Playwrite Cuba. */
export const HAND_FACE = QUOTE_FACE;

const RETIRED: [RegExp, string][] = [
  [/Bricolage Grotesque/g, HEADING_FACE],
  // A retired script face with its `cursive` fallback becomes Literata with
  // a serif fallback; the bare name is caught by the next line.
  [/(Architects Daughter|Playwrite CU)(['"]|&quot;)?(\s*,\s*)cursive/g, `${HAND_FACE}$2$3Georgia, serif`],
  [/Architects Daughter|Playwrite CU/g, HAND_FACE],
];

/** Swap any retired face name in a font-family value or an HTML string. */
export const currentFace = (value: string): string => {
  if (typeof value !== "string" || !value) return value;
  let out = value;
  for (const [old, now] of RETIRED) out = out.replace(old, now);
  return out;
};
