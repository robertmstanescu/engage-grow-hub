/**
 * WorkShowcaseRow — one large work card and four small ones (owner,
 * 4 Dec 2026).
 *
 * The first chosen item is the large card on the left; the next four sit
 * in a 2x2 grid on the right, the same height overall. The large card's
 * picture grows to fill its card, so neither side ends in an empty band
 * (`.work-showcase` in `src/index.css`). Below 1024px everything stacks,
 * large card first. Cards are the shared glass `WorkCard`, honesty chip
 * included; only published items, and numbers only for approved proof.
 *
 * With nothing to show the row paints nothing on the public site, but a
 * note in the builder, so its settings can still be opened.
 */
import { parseContent } from "@/lib/parseContent";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { PageRow } from "@/types/rows";
import { supabase } from "@/integrations/supabase/client";
import { WORK_CARD_SELECT } from "@/services/workItems";
import { RowTitle, RowSection } from "@/features/site/rows/typography";
import { useScrollReveal, revealStyle } from "@/hooks/useScrollReveal";
import { useBuilder } from "@/features/admin/builder/BuilderContext";
import WorkCard, { type WorkCardItem } from "@/features/site/WorkCard";
import { WORK_CARD_SLOTS } from "@/features/site/work/workCardSlots";
import { workShowcaseSchema, showcaseIds } from "./schema";

type Card = WorkCardItem & { id: string };

interface Resolved {
  item: Card;
  proofApproved?: boolean;
}

const WorkShowcaseRow = ({ row }: { row: PageRow }) => {
  const c = parseContent(workShowcaseSchema, row.content);
  const ids = showcaseIds(c.item_ids);
  const idsKey = ids.join("|");
  const [cards, setCards] = useState<Resolved[]>([]);
  const [looked, setLooked] = useState(false);
  const { enabled: builderEnabled } = useBuilder();
  const { ref, isVisible } = useScrollReveal();

  useEffect(() => {
    let cancelled = false;
    if (!ids.length) {
      setCards([]);
      setLooked(true);
      return;
    }
    (async () => {
      const [{ data }, { data: proofs }] = await Promise.all([
        supabase.from("work_items").select(WORK_CARD_SELECT).eq("status", "published").in("id", ids),
        supabase.from("proof_points").select("id").eq("approved", true),
      ]);
      if (cancelled) return;
      const approved = new Set((proofs ?? []).map((p: { id: string }) => p.id));
      const items = (data ?? []) as unknown as Card[];
      // The owner's order, not the database's: the first id is the large card.
      const resolved = ids
        .map((id) => items.find((i) => i.id === id))
        .filter((i): i is Card => Boolean(i))
        .map((item) => ({
          item,
          proofApproved: item.proof_point_id ? approved.has(item.proof_point_id) : undefined,
        }));
      setCards(resolved);
      setLooked(true);
    })().catch(() => {
      if (!cancelled) setLooked(true);
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  if (cards.length === 0) {
    if (!builderEnabled || !looked) return null;
    return (
      <RowSection row={row}>
        <div className="max-w-[1280px] mx-auto row-container">
          {c.title && <RowTitle><span className="block">{c.title}</span></RowTitle>}
          <p className="font-body mt-3" style={{ fontSize: "var(--fs-card-body)", color: "hsl(var(--foreground) / 0.6)" }}>
            Pick up to five published work items for this block. It stays hidden on the live page until one is chosen.
          </p>
        </div>
      </RowSection>
    );
  }

  const [main, ...rest] = cards;
  const side = rest.slice(0, 4);

  return (
    <RowSection row={row}>
      <div ref={ref as never} className="max-w-[1280px] mx-auto row-container">
        <div className="flex items-end justify-between gap-4 mb-6">
          {c.title && <RowTitle style={revealStyle(isVisible, 0)}><span className="block">{c.title}</span></RowTitle>}
          {c.link_label && (
            <span style={revealStyle(isVisible, 0.2)}>
              <Link
                to="/work/"
                className="inline-flex items-center gap-2 font-body font-semibold no-underline"
                style={{ fontSize: "var(--fs-card-body)", color: "hsl(var(--link))" }}
              >
                {c.link_label} <span aria-hidden>→</span>
              </Link>
            </span>
          )}
        </div>
        <div className={`work-showcase${side.length ? "" : " work-showcase-single"}`} style={revealStyle(isVisible, 0.3)}>
          <div className="work-showcase-main">
            <WorkCard item={main.item} proofApproved={main.proofApproved} coverSize="large" />
          </div>
          {side.length > 0 && (
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-5 align-cards">
              {side.map((card) => (
                <li key={card.item.id} className="align-card" style={WORK_CARD_SLOTS}>
                  <WorkCard item={card.item} proofApproved={card.proofApproved} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </RowSection>
  );
};

export default WorkShowcaseRow;
