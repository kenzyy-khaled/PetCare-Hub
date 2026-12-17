import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { SiteShell } from "../components/layout/SiteShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { Check, ShieldCheck } from "lucide-react";
export function AdoptionCheckoutPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const pet =
    location.state?.pet ||
    JSON.parse(sessionStorage.getItem("petcare-selected-adoption") || "null");
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    fullName: user?.name || "",
    email: user?.email || "",
    phone: "",
    address: "",
    city: "",
    homeType: "Apartment",
    experience: "First-time pet parent",
    collectionDate: "",
    notes: "",
    payment: "Pay on collection",
  });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const update = (key, value) => setForm((old) => ({ ...old, [key]: value }));
  const steps = [
    "Your details",
    "Home & collection",
    "Review & payment",
    "Complete",
  ];
  if (!user || user.role !== "Pet Owner")
    return (
      <SiteShell>
        <section className="section container">
          <div className="panel">
            <h2>Pet Owner sign-in required</h2>
            <p>Please sign in with a Pet Owner account to continue.</p>
            <Link className="btn btn-dark" to="/auth/login?role=Pet%20Owner">
              Sign in as Pet Owner
            </Link>
          </div>
        </section>
      </SiteShell>
    );
  if (!pet)
    return (
      <SiteShell>
        <section className="section container">
          <div className="panel">
            <h2>No pet selected</h2>
            <Link className="btn btn-dark" to="/adoption">
              Browse adoptable pets
            </Link>
          </div>
        </section>
      </SiteShell>
    );
  sessionStorage.setItem("petcare-selected-adoption", JSON.stringify(pet));
  function next() {
    setError("");
    if (
      step === 0 &&
      (!form.fullName.trim() || !form.email.trim() || !form.phone.trim())
    )
      return setError("Complete your name, email and phone number.");
    if (
      step === 1 &&
      (!form.address.trim() || !form.city.trim() || !form.collectionDate)
    )
      return setError("Add your address, city and preferred collection date.");
    setStep((s) => s + 1);
  }
  function finish() {
    const record = {
      id: "AD-" + Date.now().toString().slice(-7),
      pet,
      owner: user.name,
      ownerEmail: user.email,
      ...form,
      fee: 500,
      currency: "EGP",
      status: "Application submitted",
      createdAt: new Date().toISOString(),
    };
    const records = JSON.parse(
      localStorage.getItem("petcare-adoption-applications") || "[]",
    );
    localStorage.setItem(
      "petcare-adoption-applications",
      JSON.stringify([record, ...records]),
    );
    sessionStorage.removeItem("petcare-selected-adoption");
    setDone(true);
    setStep(3);
  }
  return (
    <SiteShell>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">A LITTLE PAW-SOME JOURNEY</span>
          <h1>Adoption application</h1>
          <p>
            Complete a few details and get ready to welcome your new family
            member.
          </p>
        </div>
      </section>
      <section className="section container adoption-flow">
        <div className="progress-track">
          {steps.map((label, i) => (
            <div
              className={"progress-step " + (i <= step ? "active" : "")}
              key={label}
            >
              <span>{i < step ? <Check size={16} /> : i + 1}</span>
              <small>{label}</small>
            </div>
          ))}
        </div>
        <div className="adoption-layout">
          <main className="panel adoption-form">
            <span className="eyebrow">
              {done ? "ALL DONE" : "STEP " + (step + 1) + " OF 4"}
            </span>
            <h2>{done ? "Application received" : steps[step]}</h2>
            {!done && step === 0 && (
              <div className="form-stack">
                <label className="form-label">
                  Full name
                  <input
                    className="field"
                    value={form.fullName}
                    onChange={(e) => update("fullName", e.target.value)}
                  />
                </label>
                <label className="form-label">
                  Email
                  <input
                    className="field"
                    type="email"
                    value={form.email}
                    onChange={(e) => update("email", e.target.value)}
                  />
                </label>
                <label className="form-label">
                  Phone
                  <input
                    className="field"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => update("phone", e.target.value)}
                    placeholder="+20 1X XXX XXXX"
                  />
                </label>
              </div>
            )}
            {!done && step === 1 && (
              <div className="form-stack">
                <label className="form-label">
                  Home address
                  <input
                    className="field"
                    value={form.address}
                    onChange={(e) => update("address", e.target.value)}
                  />
                </label>
                <label className="form-label">
                  City
                  <input
                    className="field"
                    value={form.city}
                    onChange={(e) => update("city", e.target.value)}
                  />
                </label>
                <label className="form-label">
                  Home type
                  <select
                    className="field"
                    value={form.homeType}
                    onChange={(e) => update("homeType", e.target.value)}
                  >
                    <option>Apartment</option>
                    <option>House</option>
                    <option>Shared accommodation</option>
                  </select>
                </label>
                <label className="form-label">
                  Pet experience
                  <select
                    className="field"
                    value={form.experience}
                    onChange={(e) => update("experience", e.target.value)}
                  >
                    <option>First-time pet parent</option>
                    <option>Currently have pets</option>
                    <option>Experienced pet owner</option>
                  </select>
                </label>
                <label className="form-label">
                  Preferred collection date
                  <input
                    className="field"
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={form.collectionDate}
                    onChange={(e) => update("collectionDate", e.target.value)}
                  />
                </label>
                <label className="form-label">
                  Additional notes
                  <textarea
                    className="field"
                    rows="3"
                    value={form.notes}
                    onChange={(e) => update("notes", e.target.value)}
                  />
                </label>
              </div>
            )}
            {!done && step === 2 && (
              <div className="form-stack">
                <div className="review-block">
                  <h3>Review your application</h3>
                  <p>
                    <b>Pet:</b> {pet.name} · {pet.breed}
                  </p>
                  <p>
                    <b>Applicant:</b> {form.fullName}
                  </p>
                  <p>
                    <b>Contact:</b> {form.email} · {form.phone}
                  </p>
                  <p>
                    <b>Collection:</b> {form.collectionDate}
                  </p>
                  <p>
                    <b>Address:</b> {form.address}, {form.city}
                  </p>
                  <p>
                    <b>Home:</b> {form.homeType} · {form.experience}
                  </p>
                </div>
                <div className="fee-row">
                  <span>Demo adoption fee</span>
                  <b>EGP 500</b>
                </div>
                <label className="form-label">
                  Payment arrangement
                  <select
                    className="field"
                    value={form.payment}
                    onChange={(e) => update("payment", e.target.value)}
                  >
                    <option>Pay on collection</option>
                    <option>Pay at shelter office</option>
                  </select>
                </label>
                <div className="notice">
                  <ShieldCheck size={18} /> Frontend demo only. No real payment
                  is collected or card details stored. The shelter confirms
                  final fee and approval.
                </div>
              </div>
            )}
            {done && (
              <div className="success-panel">
                <div className="success-icon">
                  <Check size={30} />
                </div>
                <h3>Thank you, {form.fullName.split(" ")[0]}!</h3>
                <p>
                  Your application for <b>{pet.name}</b> has been saved in this
                  browser.
                </p>
                <p>
                  <b>Preferred collection:</b> {form.collectionDate}
                </p>
                <p>
                  <b>Fee:</b> EGP 500 · {form.payment}
                </p>
                <p>
                  Next: shelter staff review your application and confirm the
                  handover appointment.
                </p>
                <button
                  className="btn btn-dark"
                  onClick={() => navigate("/owner/dashboard")}
                >
                  Go to my dashboard
                </button>
              </div>
            )}
            {error && <p className="form-error">{error}</p>}
            {!done && (
              <div className="flow-actions">
                {step > 0 && (
                  <button
                    className="btn btn-soft"
                    onClick={() => setStep((s) => s - 1)}
                  >
                    Back
                  </button>
                )}
                {step < 2 ? (
                  <button className="btn btn-dark" onClick={next}>
                    Continue →
                  </button>
                ) : (
                  <button className="btn btn-dark" onClick={finish}>
                    Submit adoption application
                  </button>
                )}
              </div>
            )}
          </main>
          <aside className="panel adoption-summary">
            <span className="eyebrow">YOUR NEW COMPANION</span>
            <img src={pet.image} alt={pet.name} />
            <h3>{pet.name}</h3>
            <p>
              {pet.breed} · {pet.age}
            </p>
            <p className="muted">{pet.temperament}</p>
            <div className="fee-row">
              <span>Processing fee</span>
              <b>EGP 500</b>
            </div>
          </aside>
        </div>
      </section>
    </SiteShell>
  );
}
