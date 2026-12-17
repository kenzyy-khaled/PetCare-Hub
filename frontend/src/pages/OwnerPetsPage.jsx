import { useState } from "react";
import { DashboardLayout } from "../components/layout/DashboardLayout.jsx";
import { useAuth } from "../context/AuthContext.jsx";
const blank = {
  name: "",
  species: "Dog",
  breed: "",
  birthDate: "",
  sex: "",
  weight: "",
  color: "",
  allergies: "",
  medicalNotes: "",
  vaccinationStatus: "Not recorded",
  notes: "",
  image: "",
};
function storageKey(email) {
  return `petcare-owner-pets-${email || "guest"}`;
}
export function readOwnerPets(email) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(email)) || "[]");
  } catch {
    return [];
  }
}
export function OwnerPetsPage() {
  const { user } = useAuth();
  const key = storageKey(user?.email);
  const [pets, setPets] = useState(() => readOwnerPets(user?.email));
  const [form, setForm] = useState(blank);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  function persist(next) {
    setPets(next);
    localStorage.setItem(key, JSON.stringify(next));
  }
  async function choosePhoto(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file for your pet's photo.");
      return;
    }
    try {
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = () => {
          const image = new Image();
          image.onerror = reject;
          image.onload = () => {
            const scale = Math.min(
              1,
              900 / Math.max(image.width, image.height),
            );
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(image.width * scale);
            canvas.height = Math.round(image.height * scale);
            canvas
              .getContext("2d")
              .drawImage(image, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL("image/jpeg", 0.78));
          };
          image.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
      setForm((v) => ({ ...v, image: data }));
      setError("");
    } catch {
      setError("This photo could not be opened. Try another image.");
    }
  }
  function addPet(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.breed.trim() || !form.image) {
      setError("Add your pet's name, breed and a photo to create the profile.");
      return;
    }
    const pet = {
      ...form,
      id: "PET-" + Date.now(),
      name: form.name.trim(),
      ownerEmail: user.email,
      createdAt: new Date().toISOString(),
    };
    persist([pet, ...pets]);
    setForm(blank);
    setShowForm(false);
    setError("");
  }
  function removePet(id) {
    persist(pets.filter((p) => p.id !== id));
  }
  return (
    <DashboardLayout
      title="My Pets"
      subtitle="Create a profile for every pet so appointments and health notes stay connected to the right companion."
    >
      <div className="pet-profile-toolbar">
        <span className="pill">
          {pets.length} {pets.length === 1 ? "pet" : "pets"} in your profile
        </span>
        <button className="btn btn-dark" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Close" : "+ Add a pet"}
        </button>
      </div>
      {showForm && (
        <form className="panel pet-form" onSubmit={addPet}>
          <span className="eyebrow">NEW PET PROFILE</span>
          <h2>Tell us about your pet</h2>
          <div className="pet-form-grid">
            <label className="form-label">
              Pet name *
              <input
                className="field"
                required
                value={form.name}
                onChange={(e) =>
                  setForm((v) => ({ ...v, name: e.target.value }))
                }
                placeholder="e.g. Mochi"
              />
            </label>
            <label className="form-label">
              Species *
              <select
                className="field"
                value={form.species}
                onChange={(e) =>
                  setForm((v) => ({ ...v, species: e.target.value }))
                }
              >
                <option>Dog</option>
                <option>Cat</option>
                <option>Rabbit</option>
                <option>Guinea pig</option>
                <option>Bird</option>
                <option>Hamster</option>
                <option>Other</option>
              </select>
            </label>
            <label className="form-label">
              Breed *
              <input
                className="field"
                required
                value={form.breed}
                onChange={(e) =>
                  setForm((v) => ({ ...v, breed: e.target.value }))
                }
                placeholder="Breed or mixed breed"
              />
            </label>
            <label className="form-label">
              Date of birth
              <input
                className="field"
                type="date"
                value={form.birthDate}
                onChange={(e) =>
                  setForm((v) => ({ ...v, birthDate: e.target.value }))
                }
              />
            </label>
            <label className="form-label">
              Sex
              <select
                className="field"
                value={form.sex}
                onChange={(e) =>
                  setForm((v) => ({ ...v, sex: e.target.value }))
                }
              >
                <option value="">Choose</option>
                <option>Female</option>
                <option>Male</option>
                <option>Unknown</option>
              </select>
            </label>
            <label className="form-label">
              Weight
              <input
                className="field"
                value={form.weight}
                onChange={(e) =>
                  setForm((v) => ({ ...v, weight: e.target.value }))
                }
                placeholder="e.g. 8 kg"
              />
            </label>
            <label className="form-label">
              Color / markings
              <input
                className="field"
                value={form.color}
                onChange={(e) =>
                  setForm((v) => ({ ...v, color: e.target.value }))
                }
                placeholder="e.g. Cream with brown spots"
              />
            </label>
            <label className="form-label">
              Vaccination status
              <select
                className="field"
                value={form.vaccinationStatus}
                onChange={(e) =>
                  setForm((v) => ({ ...v, vaccinationStatus: e.target.value }))
                }
              >
                <option>Not recorded</option>
                <option>Up to date</option>
                <option>Due soon</option>
                <option>Not vaccinated</option>
              </select>
            </label>
            <label className="form-label">
              Allergies
              <input
                className="field"
                value={form.allergies}
                onChange={(e) =>
                  setForm((v) => ({ ...v, allergies: e.target.value }))
                }
                placeholder="None known or list them"
              />
            </label>
            <label className="form-label">
              Medical notes
              <input
                className="field"
                value={form.medicalNotes}
                onChange={(e) =>
                  setForm((v) => ({ ...v, medicalNotes: e.target.value }))
                }
                placeholder="Conditions or care needs"
              />
            </label>
            <label className="form-label pet-form-wide">
              Other notes
              <textarea
                className="field"
                rows="3"
                value={form.notes}
                onChange={(e) =>
                  setForm((v) => ({ ...v, notes: e.target.value }))
                }
                placeholder="Personality, diet, or anything the care team should know"
              />
            </label>
            <label className="form-label pet-form-wide">
              Pet photo *
              <input
                className="field"
                type="file"
                accept="image/*"
                onChange={(e) => choosePhoto(e.target.files?.[0])}
              />
              {form.image && (
                <img
                  className="pet-photo-preview"
                  src={form.image}
                  alt="Pet profile preview"
                />
              )}
            </label>
          </div>
          {error && <p className="form-error">{error}</p>}
          <button className="btn btn-dark" type="submit">
            Save pet profile
          </button>
        </form>
      )}
      <div className="saved-pets-grid">
        {pets.map((p) => (
          <article className="panel saved-pet-card" key={p.id}>
            <img src={p.image} alt={p.name} />
            <div className="saved-pet-content">
              <div className="saved-pet-title">
                <div>
                  <span className="eyebrow">
                    {p.species}
                    {p.sex ? ` · ${p.sex}` : ""}
                  </span>
                  <h2>{p.name}</h2>
                </div>
                <button
                  className="btn btn-small btn-soft"
                  onClick={() => removePet(p.id)}
                >
                  Remove
                </button>
              </div>
              <p>
                <b>{p.breed}</b>
                {p.birthDate && ` · Born ${p.birthDate}`}
                {p.weight && ` · ${p.weight}`}
              </p>
              <p>
                {p.color || "Color not recorded"} · Vaccinations:{" "}
                {p.vaccinationStatus}
              </p>
              <div className="pet-health-details">
                <span>
                  <b>Allergies:</b> {p.allergies || "None recorded"}
                </span>
                <span>
                  <b>Medical notes:</b> {p.medicalNotes || "None recorded"}
                </span>
                {p.notes && (
                  <span>
                    <b>More:</b> {p.notes}
                  </span>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
      {!pets.length && !showForm && (
        <div className="panel empty-note pet-empty-state">
          <div className="service-emoji">🐾</div>
          <h2>Your pet family starts here</h2>
          <p>
            Add a photo and care details for your pet. You can create as many
            profiles as you need.
          </p>
          <button className="btn btn-dark" onClick={() => setShowForm(true)}>
            Add your first pet
          </button>
        </div>
      )}
    </DashboardLayout>
  );
}
