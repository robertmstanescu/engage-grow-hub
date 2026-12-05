/**
 * One service's row of Work cards on /work (owner, 5 Dec 2026), drawn
 * by the shared `Shelf` (also used by the blog and the guides library).
 */
import WorkCard, { type WorkCardItem } from "@/features/site/WorkCard";
import { WORK_CARD_SLOTS } from "@/features/site/work/workCardSlots";
import { pillarColorFromKey } from "@/lib/constants/pillarColors";
import Shelf from "@/features/site/shelf/Shelf";

type Props = {
  pillar: string;
  name: string;
  items: WorkCardItem[];
  approved: Set<string>;
  onSeeAll: () => void;
};

const WorkShelf = ({ pillar, name, items, approved, onSeeAll }: Props) => (
  <Shelf id={pillar} name={name} color={pillarColorFromKey(pillar)} count={items.length} onSeeAll={onSeeAll}>
    {items.map((item) => (
      <li key={item.slug} className="align-card" style={WORK_CARD_SLOTS}>
        <WorkCard item={item} proofApproved={item.proof_point_id ? approved.has(item.proof_point_id) : undefined} />
      </li>
    ))}
  </Shelf>
);

export default WorkShelf;
