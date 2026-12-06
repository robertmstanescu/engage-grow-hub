/**
 * <IndexHeader/>: the plain index-page header (owner, 6 Dec 2026).
 *
 * Robert picked the Blog header as THE hero for index pages: small label,
 * one large title, one lede, all left-aligned, no accent line and no
 * button ("Align to the left, simple to see"). /blog/, /guides/ and the
 * "Blog & guides" landing page all draw it from here, so they cannot
 * drift apart. It sits in the same `row-container` as the toolbar and
 * shelves under it, so the left edges line up.
 */
interface Props {
  /** Small label over the title. Empty hides it. */
  label?: string;
  title: string;
  /** One plain paragraph under the title. Empty hides it. */
  lede?: string;
}

const IndexHeader = ({ label, title, lede }: Props) => (
  <header className="index-header relative">
    <div className="relative z-10 max-w-[1280px] mx-auto row-container flex flex-col gap-5">
      {label && (
        <div
          className="font-body font-bold uppercase"
          style={{ color: "hsl(var(--gold-text))", fontSize: "var(--fs-eyebrow)", letterSpacing: "0.32em" }}
        >
          {label}
        </div>
      )}
      <h1
        className="font-display font-extrabold m-0"
        style={{ color: "hsl(var(--heading))", fontSize: "var(--fs-index-title)", lineHeight: 0.94, letterSpacing: "-0.025em" }}
      >
        {title}
      </h1>
      {lede && (
        <p
          className="font-body m-0 max-w-[720px]"
          style={{ color: "hsl(var(--body))", fontSize: "var(--fs-lede)", lineHeight: 1.7 }}
        >
          {lede}
        </p>
      )}
    </div>
  </header>
);

export default IndexHeader;
