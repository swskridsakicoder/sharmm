import Link from "next/link";

export function SectionHeading({
  eyebrow, title, note, href, linkLabel = "Смотреть все",
}: { eyebrow?: string; title: string; note?: string; href?: string; linkLabel?: string }) {
  return (
    <div className="section__head">
      <div>
        {eyebrow && <div className="eyebrow" style={{ marginBottom: 12 }}>{eyebrow}</div>}
        <h2 className="section__title">{title}</h2>
        {note && <p className="section__note" style={{ marginTop: 14 }}>{note}</p>}
      </div>
      {href && <Link className="section__link" href={href}>{linkLabel}</Link>}
    </div>
  );
}
