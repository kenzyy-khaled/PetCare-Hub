import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SiteShell } from "../components/layout/SiteShell.jsx";
import { PetCard } from "../components/ui/PetCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
const pets = [
  {
    name: "Pancho",
    kind: "Dog",
    breed: "French Bulldog",
    age: "2 years",
    temperament: "Affectionate, playful and people-loving",
    image:
      "https://images.unsplash.com/photo-1517849845537-4d257902454a?w=700&q=85",
    color: "#78bfd2",
  },
  {
    name: "Ms. Milly",
    kind: "Dog",
    breed: "Mixed Breed",
    age: "1 year",
    temperament: "Gentle, friendly and great with families",
    image:
      "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=700&q=85",
    color: "#ffd83e",
  },
  {
    name: "Ringo",
    kind: "Dog",
    breed: "Golden Retriever",
    age: "1 year",
    temperament: "Sociable, sweet and loves children",
    image:
      "https://images.unsplash.com/photo-1552053831-71594a27632d?w=700&q=85",
    color: "#a8dc9c",
  },
  {
    name: "William III",
    kind: "Dog",
    breed: "Corgi",
    age: "2 years",
    temperament: "Cheerful, confident and cuddly",
    image:
      "https://images.unsplash.com/photo-1551717743-49959800b1f6?w=700&q=85",
    color: "#83dce5",
  },
  {
    name: "Axel",
    kind: "Dog",
    breed: "Pug",
    age: "4 years",
    temperament: "Calm, loving and happy indoors",
    image:
      "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=700&q=85",
    color: "#ef514b",
  },
  {
    name: "Queen Sofia",
    kind: "Cat",
    breed: "White Domestic Shorthair",
    age: "1 year",
    temperament: "Quiet, affectionate and gentle",
    image:
      "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=700&q=85",
    color: "#d9d4cc",
  },
  {
    name: "Mango",
    kind: "Cat",
    breed: "Ginger Tabby",
    age: "3 years",
    temperament: "Friendly, curious and relaxed",
    image:
      "https://images.unsplash.com/photo-1518791841217-8f162f1e1131?w=700&q=85",
    color: "#ff986e",
  },
  {
    name: "Coco",
    kind: "Cat",
    breed: "Calico",
    age: "8 months",
    temperament: "Playful, social and gentle",
    image:
      "https://images.unsplash.com/photo-1574158622682-e40e69881006?w=700&q=85",
    color: "#b5e7e9",
  },
  {
    name: "Maple",
    kind: "Rabbit",
    breed: "Lop Rabbit",
    age: "10 months",
    temperament: "Quiet, sweet and enjoys gentle handling",
    image:
      "https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?w=700&q=85",
    color: "#d8efce",
  },
  {
    name: "Coco Bean",
    kind: "Guinea Pig",
    breed: "American Guinea Pig",
    age: "1 year",
    temperament: "Social, gentle and happiest with company",
    image:
      "https://images.unsplash.com/photo-1548767797-d8c844163c4c?w=700&q=85",
    color: "#ffe0d3",
  },
  {
    name: "Sunny",
    kind: "Bird",
    breed: "Budgerigar",
    age: "9 months",
    temperament: "Cheerful, curious and people-friendly",
    image:
      "https://images.unsplash.com/photo-1552728089-57bdde30beb3?w=700&q=85",
    color: "#fff0a6",
  },
  {
    name: "Peanut",
    kind: "Hamster",
    breed: "Syrian Hamster",
    age: "6 months",
    temperament: "Calm, curious and easy to care for",
    image:
      "https://images.unsplash.com/photo-1425082661705-1834bfd09dca?w=700&q=85",
    color: "#e7e4ff",
  },
];
const filters = [
  "All",
  "Dog",
  "Cat",
  "Rabbit",
  "Guinea Pig",
  "Bird",
  "Hamster",
];
export function AdoptionPage() {
  const [q, setQ] = useState("");
  const [type, setType] = useState("All");
  const [chosen, setChosen] = useState(() => {
    try {
      return JSON.parse(
        sessionStorage.getItem("petcare-selected-adoption") || "null",
      );
    } catch {
      return null;
    }
  });
  const navigate = useNavigate();
  const { user } = useAuth();
  useEffect(() => {
    if (chosen)
      setTimeout(
        () =>
          document
            .getElementById("adoption-selected-pet")
            ?.scrollIntoView({ behavior: "smooth", block: "center" }),
        100,
      );
  }, []);
  const filtered = useMemo(
    () =>
      pets.filter(
        (p) =>
          (type === "All" || p.kind === type) &&
          [p.name, p.breed, p.temperament]
            .join(" ")
            .toLowerCase()
            .includes(q.toLowerCase()),
      ),
    [q, type],
  );
  function selectPet(p) {
    sessionStorage.setItem("petcare-selected-adoption", JSON.stringify(p));
    setChosen(p);
    setTimeout(
      () =>
        document
          .getElementById("adoption-selected-pet")
          ?.scrollIntoView({ behavior: "smooth", block: "center" }),
      80,
    );
  }
  function startAdoption() {
    sessionStorage.setItem("petcare-selected-adoption", JSON.stringify(chosen));
    if (!user) {
      navigate("/auth/login?role=Pet%20Owner", {
        state: { from: "/adoption" },
      });
      return;
    }
    if (user.role !== "Pet Owner") {
      navigate("/auth/login?role=Pet%20Owner");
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
              Meet {pets.length} lovely animals, each with their own
              personality.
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
        <div className="pet-grid">
          {filtered.map((p) => (
            <button
              className="pet-select"
              key={p.name}
              onClick={() => selectPet(p)}
            >
              <PetCard {...p} />
            </button>
          ))}
        </div>
        {!filtered.length && (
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
              <b>{chosen.breed}</b> · {chosen.age}
            </p>
            <p>{chosen.temperament}.</p>
            <p className="muted">
              Adoption includes an application review and a collection
              appointment. A demo adoption fee of EGP 500 is shown for this
              frontend preview only.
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
