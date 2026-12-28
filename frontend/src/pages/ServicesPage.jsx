import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SiteShell } from "../components/layout/SiteShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { petsApi, servicesApi } from "../services/api.js";

function localDate(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

export function ServicesPage() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");
  const [selectedId, setSelectedId] = useState(() => {
    const raw = sessionStorage.getItem("petcare-pending-service-id");
    return raw ? Number(raw) : null;
  });
  const [date, setDate] = useState(
    () => sessionStorage.getItem("petcare-pending-service-date") || localDate(1)
  );
  const [petId, setPetId] = useState("");
  const [myPets, setMyPets] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    let active = true;
    setLoading(true);
    servicesApi
      .listPublic({ category })
      .then((data) => {
        if (active) setServices(data.services || []);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load services");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category]);

  useEffect(() => {
    if (user?.role === "Pet Owner" && user?.token) {
      petsApi
        .listMine()
        .then((data) => setMyPets(data.pets || []))
        .catch(() => {});
    } else {
      setMyPets([]);
    }
  }, [user]);

  const selectedService = services.find((s) => s.id === selectedId) || null;
  const categories = ["All", "Grooming", "Walking", "Training", "Health", "Care", "Boarding"];

  async function book() {
    if (!selectedService) return;
    if (!user || user.role !== "Pet Owner") {
      sessionStorage.setItem("petcare-pending-service-id", String(selectedService.id));
      sessionStorage.setItem("petcare-pending-service-date", date);
      navigate("/auth/login?role=Pet%20Owner", {
        state: { from: "/services" },
      });
      return;
    }

    setError("");
    setConfirmation("");
    setSubmitting(true);
    try {
      await servicesApi.book({
        serviceId: selectedService.id,
        requestedDate: date,
        petId: petId ? Number(petId) : undefined,
      });
      sessionStorage.removeItem("petcare-pending-service-id");
      sessionStorage.removeItem("petcare-pending-service-date");
      sessionStorage.removeItem("petcare-pending-service");
      setSelectedId(null);
      setPetId("");
      setConfirmation(
        `Your booking request for ${selectedService.name} on ${date} was saved and sent to the provider.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not book service");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SiteShell>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">GOOD CARE, GOOD DAYS</span>
          <h1>Services for every kind of pet</h1>
          <p>
            From everyday grooming to training and boarding, book trusted care
            directly with verified PetCare Hub providers.
          </p>
        </div>
      </section>
      <section className="section container">
        <div className="section-head">
          <div>
            <span className="eyebrow">CARE MADE SIMPLE</span>
            <h2>Explore pet services</h2>
            <p className="section-sub">
              Live catalog backed by PostgreSQL with transparent EGP pricing.
            </p>
          </div>
          <div className="filter-pills">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={
                  category === cat ? "pill-btn pill-btn-active" : "pill-btn"
                }
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        {error && <p className="form-error">{error}</p>}
        {confirmation && (
          <div className="notice service-confirmation">{confirmation}</div>
        )}
        {loading ? (
          <div className="panel empty-note">Loading services...</div>
        ) : (
          <div className="card-grid service-grid">
            {services.map((s) => (
              <article className={"color-card " + (s.cardBg || "bg-green")} key={s.id}>
                <div className="service-emoji">{s.emoji || "🐾"}</div>
                <h3>{s.name}</h3>
                <p>{s.description}</p>
                <div className="service-bottom">
                  <b>From EGP {Number(s.price).toLocaleString("en-EG")}</b>
                  <button
                    className="btn btn-small"
                    onClick={() => {
                      sessionStorage.setItem("petcare-pending-service-id", String(s.id));
                      setSelectedId(s.id);
                      setError("");
                      setConfirmation("");
                    }}
                  >
                    Book now
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
        {selectedService && (
          <div className="panel detail-panel">
            <button
              className="close-button"
              onClick={() => {
                sessionStorage.removeItem("petcare-pending-service-id");
                setSelectedId(null);
              }}
            >
              ×
            </button>
            <h2>{selectedService.name} booking request</h2>
            <p className="muted">
              Price: EGP {Number(selectedService.price).toLocaleString("en-EG")}{" "}
              {selectedService.provider?.name
                ? `· Provider: ${selectedService.provider.name}`
                : ""}
            </p>
            <div className="form-stack">
              <label className="form-label">
                Preferred date *
                <input
                  className="field date-field"
                  type="date"
                  min={localDate()}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    sessionStorage.setItem(
                      "petcare-pending-service-date",
                      e.target.value
                    );
                  }}
                />
              </label>
              {myPets.length > 0 && (
                <label className="form-label">
                  Choose pet (optional)
                  <select
                    className="field"
                    value={petId}
                    onChange={(e) => setPetId(e.target.value)}
                  >
                    <option value="">Any / General pet</option>
                    {myPets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {p.species}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <button
              className="btn btn-dark"
              disabled={!date || submitting}
              onClick={book}
            >
              {submitting ? "Booking..." : "Confirm booking request"}
            </button>
          </div>
        )}
        <div className="panel testimonial">
          <h2>Care that feels like family</h2>
          <p>
            “Friendly, caring and so easy to book. My pup came home smiling!”
          </p>
          <b>— Emma &amp; Charlie</b>
        </div>
      </section>
    </SiteShell>
  );
}
