import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SiteShell } from "../components/layout/SiteShell.jsx";
import { PetCard } from "../components/ui/PetCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { adoptionApi } from "../services/api.js";

const filters = [
  "All",
  "Dog",
  "Cat",
  "Rabbit",
  "Guinea Pig",
  "Bird",
  "Hamster",
];

function mapListingToCard(l) {
  return {
    id: l.id,
    name: l.name,
    kind: l.species,
    breed: l.breed,
    age: l.age,
    healthStatus: l.healthStatus || "Healthy & Vaccinated",
    temperament: l.temperament || l.description || "Friendly and looking for a loving home",
    image:
      l.imageUrl ||
      "https://images.unsplash.com/photo-1552053831-71594a27632d?w=700&q=85",
    color: l.cardColor || "#78bfd2",
    adoptionFee: l.adoptionFee ?? 500,
    status: l.status,
  };
}

export function AdoptionPage() {
  const [q, setQ] = useState("");
  const [type, setType] = useState("All");
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [chosen, setChosen] = useState(() => {
    try {
      return JSON.parse(
        sessionStorage.getItem("petcare-selected-adoption") || "null"
      );
    } catch {
      return null;
    }
  });
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    let cancelled = false;
    async function fetchListings() {
      try {
        setLoading(true);
        setError("");
        const data = await adoptionApi.listListings({
          species: type,
          search: q.trim() || undefined,
        });
        if (!cancelled) {
          setListings((data.listings || []).map(mapListingToCard));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load listings");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchListings();
    return () => {
      cancelled = true;
    };
  }, [type, q]);

  useEffect(() => {
    if (chosen) {
      setTimeout(
        () =>
          document
            .getElementById("adoption-selected-pet")
            ?.scrollIntoView({ behavior: "smooth", block: "center" }),
        100
      );
    }
  }, []);

  function selectPet(p) {
    sessionStorage.setItem("petcare-selected-adoption", JSON.stringify(p));
    setChosen(p);
    setTimeout(
      () =>
        document
          .getElementById("adoption-selected-pet")
          ?.scrollIntoView({ behavior: "smooth", block: "center" }),
      80
    );
  }

  function startAdoption() {
    sessionStorage.setItem("petcare-selected-adoption", JSON.stringify(chosen));
    if (!user || user.role !== "Pet Owner") {
      navigate("/auth/login?role=Pet%20Owner", {
        state: { from: "/adoption" },
      });
      return;
    }
    navigate("/adoption/checkout", { state: { pet: chosen } });
  }

  return (
    <SiteShell>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">A FRIEND FOR LIFE</span>
          <h1>Meet your new best friend</h1>
          <p>
            Dogs, cats and other friendly companions looking for a safe, loving
            home.
          </p>
        </div>
      </section>
      <section className="section container">
        <div className="section-head">
          <div>
            <span className="eyebrow">FIND YOUR MATCH</span>
            <h2>Adoptable companions</h2>
            <p className="section-sub">
              {loading
                ? "Loading live listings from shelter database..."
                : `Meet ${listings.length} available animals, each with their own personality.`}
            </p>
          </div>
        </div>
        <div className="toolbar">
          <input
            className="field search"
            placeholder="Search by name, breed or personality..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select
            className="field filter-select"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {filters.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </div>
        {error && <p className="form-error">{error}</p>}
        <div className="pet-grid">
          {listings.map((p) => (
            <button
              className="pet-select"
              key={p.id}
              onClick={() => selectPet(p)}
            >
              <PetCard {...p} />
            </button>
          ))}
        </div>
        {!loading && !listings.length && !error && (
          <div className="empty-note">No animals match your search yet.</div>
        )}
        {chosen && (
          <div id="adoption-selected-pet" className="panel detail-panel">
            <button className="close-button" onClick={() => setChosen(null)}>
              ×
            </button>
            <span className="eyebrow">MEET YOUR NEW FRIEND</span>
            <h2>{chosen.name}</h2>
            <p>
              <b>{chosen.breed}</b> · {chosen.age} ·{" "}
              <span className="pill">{chosen.healthStatus}</span>
            </p>
            <p>{chosen.temperament}.</p>
            <p className="muted">
              Adoption includes a shelter application review and collection
              appointment. Adoption processing fee: EGP{" "}
              {Number(chosen.adoptionFee || 500).toLocaleString("en-EG")}.
            </p>
            <button className="btn btn-dark" onClick={startAdoption}>
              Continue adoption <span>→</span>
            </button>
          </div>
        )}
      </section>
    </SiteShell>
  );
}
