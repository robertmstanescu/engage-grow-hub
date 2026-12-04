/**
 * ShowcaseCard — a work showcase card (owner, 4 Dec 2026): the picture
 * fills the whole card and only the honesty chip and the title sit over
 * a dark fade at its foot, white on dark at WCAG AA over any photo. The
 * whole card is the link. Used by the work showcase only; every other
 * work surface keeps `WorkCard`.
 *
 * Nothing here trusts its data: a missing or broken cover falls back to
 * the deep plum card (never a broken image), links go through `safeHref`,
 * and a piece with neither a case study nor an outside link is not a link.
 */
import { useState } from "react";
import { Link } from "react-router-dom";
import { safeHref } from "@/services/safeHref";
import { transformImageUrl } from "@/services/mediaOptimization";
import WorkTypeChip from "@/features/site/work/WorkTypeChip";
import type { WorkCardItem } from "@/features/site/WorkCard";

interface Props {
  item: WorkCardItem;
  /** The large card asks for a taller, bigger picture. */
  large?: boolean;
}

/** A cover is usable only when it is a web address or a site path. */
const usableCover = (src: unknown): string => {
  if (typeof src !== "string") return "";
  const safe = safeHref(src);
  return /^(https?:\/\/|\/)/i.test(safe) ? safe : "";
};

const ShowcaseCard = ({ item, large = false }: Props) => {
  const [coverFailed, setCoverFailed] = useState(false);
  const cover = coverFailed ? "" : usableCover(item.cover_image);
  const outside = item.link_out ? safeHref(item.link_out, "") : "";
  const href = outside || (item.has_case_study && item.slug ? `/work/${item.slug}/` : "");

  const body = (
    <>
      {cover ? (
        <img
          src={transformImageUrl(
            cover,
            large ? { width: 1200, aspectRatio: 4 / 5, quality: 72 } : { width: 800, aspectRatio: 16 / 10, quality: 70 },
          )}
          alt={item.cover_image_alt || ""}
          loading="lazy"
          decoding="async"
          onError={() => setCoverFailed(true)}
          className="showcase-card-img"
        />
      ) : null}
      <span className="showcase-card-fade" aria-hidden />
      <span className="showcase-card-text">
        <WorkTypeChip type={item.type} />
        {item.title && <span className="showcase-card-title line-clamp-3">{item.title}</span>}
      </span>
    </>
  );

  const className = `showcase-card${large ? " showcase-card-large" : ""}${cover ? "" : " showcase-card-plain"}`;
  if (!href) return <article className={className}>{body}</article>;
  if (outside) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {body}
      </a>
    );
  }
  return (
    <Link to={href} className={className}>
      {body}
    </Link>
  );
};

export default ShowcaseCard;
