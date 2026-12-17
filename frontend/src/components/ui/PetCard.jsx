export function PetCard({ name, kind, age, image, color, onClick }) {
  const body = (
    <>
      <img src={image} alt={name} />
      <div className="pet-meta">
        <strong>{name}</strong>
        <small>
          {kind} · {age}
        </small>
      </div>
    </>
  );
  return onClick ? (
    <button
      type="button"
      className="pet-card pet-card-button"
      style={{ background: color }}
      onClick={onClick}
      aria-label={"View " + name}
    >
      {body}
      <span className="pet-card-hint">View details →</span>
    </button>
  ) : (
    <article className="pet-card" style={{ background: color }}>
      {body}
    </article>
  );
}
