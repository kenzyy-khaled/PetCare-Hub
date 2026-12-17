import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { SiteShell } from "../components/layout/SiteShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
const services = [
  {
    name: "Pet Grooming",
    desc: "Baths, brushing, nail trims and fresh little haircuts.",
    emoji: "✂️",
    price: "From EGP 350",
    bg: "bg-purple",
  },
  {
    name: "Dog Walking",
    desc: "Safe daily walks, exercise and outdoor adventures.",
    emoji: "🐕",
    price: "From EGP 200",
    bg: "bg-green",
  },
  {
    name: "Pet Training",
    desc: "Positive, patient training for confident companions.",
    emoji: "🎾",
    price: "From EGP 450",
    bg: "bg-yellow",
  },
  {
    name: "Veterinary Check-ups",
    desc: "Routine wellness visits and preventive care.",
    emoji: "🩺",
    price: "From EGP 500",
    bg: "bg-blue",
  },
  {
    name: "Pet Sitting",
    desc: "Kind, reliable care while you are away.",
    emoji: "🏡",
    price: "From EGP 300",
    bg: "bg-coral",
  },
  {
    name: "Pet Boarding",
    desc: "A safe and cozy stay for your furry friend.",
    emoji: "🛏️",
    price: "From EGP 400",
    bg: "bg-green",
  },
  {
    name: "Dental Care",
    desc: "Oral hygiene support and professional cleaning.",
    emoji: "🦷",
    price: "From EGP 350",
    bg: "bg-purple",
  },
  {
    name: "Small Pet Care",
    desc: "Gentle care for rabbits, guinea pigs and birds.",
    emoji: "🐰",
    price: "From EGP 250",
    bg: "bg-yellow",
  },
];
export function ServicesPage() {
  const [selected, setSelected] = useState(
    () => sessionStorage.getItem("petcare-pending-service") || "",
  );
  const [date, setDate] = useState(
    () => sessionStorage.getItem("petcare-pending-service-date") || "",
  );
  const [confirmation, setConfirmation] = useState("");
  const navigate = useNavigate();
  const { user } = useAuth();
  function book() {
    if (!user) {
      navigate("/auth/login?role=Pet%20Owner", {
        state: { from: "/services" },
      });
      return;
    }
    if (user.role !== "Pet Owner") {
      navigate("/auth/login?role=Pet%20Owner", {
        state: { from: "/services" },
      });
      return;
    }
    const saved = JSON.parse(
      localStorage.getItem("petcare-service-bookings") || "[]",
    );
    localStorage.setItem(
      "petcare-service-bookings",
      JSON.stringify([
        {
          id: "SR-" + Date.now(),
          service: selected,
          date,
          owner: user.name,
          ownerEmail: user.email,
          status: "Pending",
          createdAt: new Date().toISOString(),
        },
        ...saved,
      ]),
    );
    sessionStorage.removeItem("petcare-pending-service");
    sessionStorage.removeItem("petcare-pending-service-date");
    setSelected("");
    setConfirmation(
      "Your appointment request was sent to the provider. You can track its status from your workspace.",
    );
  }
  return (
    <SiteShell>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">GOOD CARE, GOOD DAYS</span>
          <h1>Services for every kind of pet</h1>
          <p>
            From everyday grooming to health and boarding, find caring support
            for dogs, cats and small animal companions.
          </p>
        </div>
      </section>
      <section className="section container">
        <div className="section-head">
          <div>
            <span className="eyebrow">CARE MADE SIMPLE</span>
            <h2>Explore pet services</h2>
            <p className="section-sub">
              Eight ways to keep your companion happy and healthy.
            </p>
          </div>
        </div>
        <div className="card-grid service-grid">
          {services.map((s) => (
            <article className={"color-card " + s.bg} key={s.name}>
              <div className="service-emoji">{s.emoji}</div>
              <h3>{s.name}</h3>
              <p>{s.desc}</p>
              <div className="service-bottom">
                <b>{s.price}</b>
                <button
                  className="btn btn-small"
                  onClick={() => {
                    sessionStorage.setItem("petcare-pending-service", s.name);
                    setSelected(s.name);
                  }}
                >
                  Book now
                </button>
              </div>
            </article>
          ))}
        </div>
        {selected && (
          <div className="panel detail-panel">
            <button className="close-button" onClick={() => setSelected("")}>
              ×
            </button>
            <h2>{selected} booking request</h2>
            <p className="muted">
              Select your preferred date. Sign in is required to book.
            </p>
            <input
              className="field date-field"
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                sessionStorage.setItem(
                  "petcare-pending-service-date",
                  e.target.value,
                );
              }}
            />
            <button className="btn btn-dark" disabled={!date} onClick={book}>
              Continue
            </button>
          </div>
        )}
        {confirmation && (
          <div className="notice service-confirmation">{confirmation}</div>
        )}
        <div className="panel testimonial">
          <h2>Care that feels like family</h2>
          <p>
            “Friendly, caring and so easy to book. My pup came home smiling!”
          </p>
          <b>— Emma & Charlie</b>
        </div>
      </section>
    </SiteShell>
  );
}
