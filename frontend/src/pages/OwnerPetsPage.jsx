import { useCallback, useEffect, useState } from "react";
import { DashboardLayout } from "../components/layout/DashboardLayout.jsx";
import { petsApi } from "../services/api.js";

const DEFAULT_PET_IMAGE =
  "https://images.unsplash.com/photo-1552053831-71594a27632d?w=500&q=80";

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
  imageUrl: "",
};

function formatDateInput(value) {
  if (!value) return "";
  try {
    return new Date(value).toISOString().slice(0, 10);
  } catch {
    return "";
  }
}

export function OwnerPetsPage() {
  const [pets, setPets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(blank);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadPets = useCallback(async () => {
    try {
      setLoading(true);
      const data = await petsApi.listMine();
      setPets(data.pets || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load pets");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPets();
  }, [loadPets]);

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
              700 / Math.max(image.width, image.height)
            );
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(image.width * scale);
            canvas.height = Math.round(image.height * scale);
            canvas
              .getContext("2d")
              .drawImage(image, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL("image/jpeg", 0.76));
          };
          image.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
      setForm((v) => ({ ...v, imageUrl: data }));
      setError("");
    } catch {
      setError("This photo could not be opened. Try another image.");
    }
  }

  function startEdit(pet) {
    setEditingId(pet.id);
    setForm({
      name: pet.name || "",
      species: pet.species || "Dog",
      breed: pet.breed || "",
      birthDate: formatDateInput(pet.birthDate),
      sex: pet.sex || "",
      weight: pet.weight || "",
      color: pet.color || "",
      allergies: pet.allergies || "",
      medicalNotes: pet.medicalNotes || "",
      vaccinationStatus: pet.vaccinationStatus || "Not recorded",
      notes: pet.notes || "",
      imageUrl: pet.imageUrl || "",
    });
    setShowForm(true);
    setNotice("");
    setError("");
  }

  function toggleForm() {
    if (showForm) {
      setShowForm(false);
      setEditingId(null);
      setForm(blank);
      setError("");
    } else {
      setEditingId(null);
      setForm(blank);
      setShowForm(true);
    }
  }

  async function savePet(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.breed.trim()) {
      setError("Pet name and breed are required.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        name: form.name.trim(),
        species: form.species,
        breed: form.breed.trim(),
        birthDate: form.birthDate || undefined,
        sex: form.sex || undefined,
        weight: form.weight.trim() || undefined,
        color: form.color.trim() || undefined,
        allergies: form.allergies.trim() || undefined,
        medicalNotes: form.medicalNotes.trim() || undefined,
        vaccinationStatus: form.vaccinationStatus || "Not recorded",
        notes: form.notes.trim() || undefined,
        imageUrl: form.imageUrl || DEFAULT_PET_IMAGE,
      };

      if (editingId) {
        await petsApi.update(editingId, {
          ...payload,
          birthDate: form.birthDate,
        });
        setNotice("Pet profile updated in PostgreSQL.");
      } else {
        await petsApi.create(payload);
        setNotice("Pet profile saved to PostgreSQL.");
      }
      setForm(blank);
      setEditingId(null);
      setShowForm(false);
      await loadPets();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save pet");
    } finally {
      setSaving(false);
    }
  }

  async function removePet(id) {
    setError("");
    setNotice("");
    try {
      await petsApi.remove(id);
      setNotice("Pet profile removed.");
      await loadPets();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove pet");
    }
  }

  return (
    <DashboardLayout
      title="My Pets"
      subtitle="Create and manage pet profiles in PostgreSQL so vet appointments and medical records stay connected."
    >
      <div className="pet-profile-toolbar">
        <span className="pill">
          {pets.length} {pets.length === 1 ? "pet" : "pets"} in your profile
        </span>
        <button className="btn btn-dark" onClick={toggleForm}>
          {showForm ? "Close" : "+ Add a pet"}
        </button>
      </div>
      {notice && <p className="notice">{notice}</p>}
      {error && <p className="form-error">{error}</p>}
      {showForm && (
        <form className="panel pet-form" onSubmit={savePet}>
          <span className="eyebrow">
            {editingId ? "EDIT PET PROFILE" : "NEW PET PROFILE"}
          </span>
          <h2>{editingId ? "Update your pet's details" : "Tell us about your pet"}</h2>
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
              Pet photo (optional)
              <input
                className="field"
                type="file"
                accept="image/*"
                onChange={(e) => choosePhoto(e.target.files?.[0])}
              />
              {form.imageUrl && (
                <img
                  className="pet-photo-preview"
                  src={form.imageUrl}
                  alt="Pet profile preview"
                />
              )}
            </label>
          </div>
          <button className="btn btn-dark" type="submit" disabled={saving}>
            {saving
              ? "Saving..."
              : editingId
                ? "Update pet profile"
                : "Save pet profile"}
          </button>
        </form>
      )}
      {loading ? (
        <div className="panel empty-note">Loading your pets...</div>
      ) : (
        <div className="saved-pets-grid">
          {pets.map((p) => (
            <article className="panel saved-pet-card" key={p.id}>
              <img src={p.imageUrl || DEFAULT_PET_IMAGE} alt={p.name} />
              <div className="saved-pet-content">
                <div className="saved-pet-title">
                  <div>
                    <span className="eyebrow">
                      {p.species}
                      {p.sex ? ` · ${p.sex}` : ""}
                    </span>
                    <h2>{p.name}</h2>
                  </div>
                  <div className="workspace-actions">
                    <button
                      className="btn btn-small"
                      onClick={() => startEdit(p)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-small btn-soft"
                      onClick={() => removePet(p.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <p>
                  <b>{p.breed}</b>
                  {p.birthDate && ` · Born ${formatDateInput(p.birthDate)}`}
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
      )}
      {!loading && !pets.length && !showForm && (
        <div className="panel empty-note pet-empty-state">
          <div className="service-emoji">🐾</div>
          <h2>Your pet family starts here</h2>
          <p>
            Add care details for your pet. You can create as many profiles as
            you need.
          </p>
          <button className="btn btn-dark" onClick={() => setShowForm(true)}>
            Add your first pet
          </button>
        </div>
      )}
    </DashboardLayout>
  );
}
