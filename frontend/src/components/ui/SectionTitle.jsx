export function SectionTitle({ eyebrow, title, description }) {
  return (
    <div className="section-head">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {description && <p className="section-sub">{description}</p>}
      </div>
    </div>
  );
}
