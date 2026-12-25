import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { readOwnerPets } from "./OwnerPetsPage.jsx";
import { DashboardLayout } from "../components/layout/DashboardLayout.jsx";
import {
  adoptionApi,
  formatEnumLabel,
  marketplaceApi,
} from "../services/api.js";

const petPhotos = {
  Pancho:
    "https://images.unsplash.com/photo-1517849845537-4d257902454a?w=180&q=80",
  "Ms. Milly":
    "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=180&q=80",
  Ringo: "https://images.unsplash.com/photo-1552053831-71594a27632d?w=180&q=80",
  "Buddy Wilson":
    "https://images.unsplash.com/photo-1537151625747-768eb6cf92b2?w=180&q=80",
  "Milo Brown":
    "https://images.unsplash.com/photo-1517423440428-a5a00ad493e8?w=180&q=80",
};

const patients = [
  {
    pet: "Buddy Wilson",
    owner: "Mariam Wilson",
    breed: "Golden Retriever · 3 years",
    last: "Wellness exam · 12 Oct 2026",
    next: "22 Dec 2026 · Annual check-up",
  },
  {
    pet: "Luna Wilson",
    owner: "Mariam Wilson",
    breed: "Domestic Shorthair · 2 years",
    last: "Dental check-up · 03 Sep 2026",
    next: "05 Jan 2027 · Feline flu booster",
  },
  {
    pet: "Milo Brown",
    owner: "Omar Brown",
    breed: "Beagle · 5 years",
    last: "Vaccination · 28 Aug 2026",
    next: "No appointment scheduled",
  },
];

function Rows({ items, headers, children }) {
  return (
    <div className="panel workspace-table">
      {headers && (
        <div
          style={{
            gridTemplateColumns: `repeat(${headers.length}, minmax(0, 1fr))`,
          }}
          className="workspace-table-head"
        >
          {headers.map((h) => (
            <b key={h}>{h}</b>
          ))}
        </div>
      )}
      {items.map((item, i) => (
        <div
          style={
            headers
              ? {
                  gridTemplateColumns: `repeat(${headers.length}, minmax(0, 1fr))`,
                }
              : undefined
          }
          className="workspace-table-row"
          key={item.id || item.name || item.pet || item.time || i}
        >
          {children(item, i)}
        </div>
      ))}
    </div>
  );
}

function Status({ children }) {
  return <span className="pill">{children}</span>;
}

export function ShelterAnimalsPage() {
  const [listings, setListings] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "",
    species: "Dog",
    breed: "",
    age: "",
    healthStatus: "Healthy & Vaccinated",
    temperament: "",
    adoptionFee: "500",
    imageUrl: "",
  });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadListings = useCallback(async () => {
    try {
      const data = await adoptionApi.listListings({ includeAll: true });
      setListings(data.listings || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load listings");
    }
  }, []);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await adoptionApi.createListing({
        ...form,
        adoptionFee: Number(form.adoptionFee) || 500,
      });
      setForm({
        name: "",
        species: "Dog",
        breed: "",
        age: "",
        healthStatus: "Healthy & Vaccinated",
        temperament: "",
        adoptionFee: "500",
        imageUrl: "",
      });
      setShowForm(false);
      setNotice("Adoption listing added to PostgreSQL!");
      await loadListings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add listing");
    }
  }

  async function handleStatusChange(id, status) {
    setError("");
    try {
      await adoptionApi.updateListing(id, { status });
      await loadListings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status");
    }
  }

  async function handleDelete(id) {
    setError("");
    try {
      await adoptionApi.deleteListing(id);
      setNotice("Listing deleted.");
      await loadListings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete listing");
    }
  }

  return (
    <DashboardLayout
      title="Available Animals"
      subtitle="Manage adoption listings, health info, and current adoption interest."
    >
      <div className="workspace-toolbar">
        <span className="pill">{listings.length} listings</span>
        <button className="btn btn-dark" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Close form" : "+ Add adoption listing"}
        </button>
      </div>
      {notice && <p className="notice">{notice}</p>}
      {error && <p className="form-error">{error}</p>}
      {showForm && (
        <form
          className="panel inline-panel-form"
          style={{ marginBottom: "18px" }}
          onSubmit={handleCreate}
        >
          <input
            className="field"
            required
            placeholder="Animal name (e.g. Bella)"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <select
            className="field"
            value={form.species}
            onChange={(e) =>
              setForm((f) => ({ ...f, species: e.target.value }))
            }
          >
            <option>Dog</option>
            <option>Cat</option>
            <option>Rabbit</option>
            <option>Guinea Pig</option>
            <option>Bird</option>
            <option>Hamster</option>
          </select>
          <input
            className="field"
            required
            placeholder="Breed"
            value={form.breed}
            onChange={(e) => setForm((f) => ({ ...f, breed: e.target.value }))}
          />
          <input
            className="field"
            required
            placeholder="Age (e.g. 1 year)"
            value={form.age}
            onChange={(e) => setForm((f) => ({ ...f, age: e.target.value }))}
          />
          <input
            className="field"
            placeholder="Health status"
            value={form.healthStatus}
            onChange={(e) =>
              setForm((f) => ({ ...f, healthStatus: e.target.value }))
            }
          />
          <input
            className="field"
            placeholder="Temperament / notes"
            value={form.temperament}
            onChange={(e) =>
              setForm((f) => ({ ...f, temperament: e.target.value }))
            }
          />
          <input
            className="field"
            type="number"
            min="0"
            placeholder="Adoption fee (EGP)"
            value={form.adoptionFee}
            onChange={(e) =>
              setForm((f) => ({ ...f, adoptionFee: e.target.value }))
            }
          />
          <input
            className="field"
            placeholder="Photo URL (optional)"
            value={form.imageUrl}
            onChange={(e) =>
              setForm((f) => ({ ...f, imageUrl: e.target.value }))
            }
          />
          <button className="btn btn-dark" type="submit">
            Save listing
          </button>
        </form>
      )}
      <Rows
        items={listings}
        headers={["Animal", "Health & Fee", "Requests", "Status / action"]}
      >
        {(a) => (
          <>
            <div className="animal-person">
              <img
                src={a.imageUrl || petPhotos[a.name] || petPhotos.Pancho}
                alt={a.name}
              />
              <div>
                <b>{a.name}</b>
                <small>
                  {a.breed} · {a.age}
                </small>
              </div>
            </div>
            <span>
              {a.healthStatus} · EGP {Number(a.adoptionFee).toLocaleString("en-EG")}
            </span>
            <b>{a.applicationsCount || 0}</b>
            <div className="workspace-actions">
              <select
                className="field compact-select"
                value={a.status}
                onChange={(e) => handleStatusChange(a.id, e.target.value)}
              >
                <option value="AVAILABLE">Available</option>
                <option value="ON_HOLD">On hold</option>
                <option value="ADOPTED">Adopted</option>
              </select>
              <button
                className="btn btn-small btn-danger-soft"
                onClick={() => handleDelete(a.id)}
              >
                Delete
              </button>
            </div>
          </>
        )}
      </Rows>
    </DashboardLayout>
  );
}

export function ShelterApplicationsPage() {
  const [list, setList] = useState([]);
  const [proposedDates, setProposedDates] = useState({});
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadApps = useCallback(async () => {
    try {
      const data = await adoptionApi.listAllApplications();
      setList(data.applications || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load applications"
      );
    }
  }, []);

  useEffect(() => {
    loadApps();
  }, [loadApps]);

  async function updateStatus(app, status) {
    setError("");
    setNotice("");
    try {
      const payload = { status };
      if (status === "RESCHEDULE_PROPOSED") {
        payload.proposedCollectionDate =
          proposedDates[app.id] || app.collectionDate;
      }
      await adoptionApi.updateApplicationStatus(app.id, payload);
      setNotice(
        `Application #AD-${app.id} updated to ${formatEnumLabel(status)} and applicant notified.`
      );
      await loadApps();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update application"
      );
    }
  }

  return (
    <DashboardLayout
      title="Adoption Requests"
      subtitle="Review applications, approve or decline, or propose a new collection date."
    >
      {notice && <p className="notice">{notice}</p>}
      {error && <p className="form-error">{error}</p>}
      {list.length ? (
        <Rows
          items={list}
          headers={[
            "Applicant",
            "Interested in",
            "Collection date",
            "Status / action",
          ]}
        >
          {(a) => (
            <>
              <div>
                <b>{a.fullName}</b>
                <small>
                  {a.email} · {a.phone}
                </small>
              </div>
              <div className="animal-person">
                <img
                  src={a.listing?.imageUrl || petPhotos.Pancho}
                  alt={a.listing?.name || "Pet"}
                />
                <b>{a.listing?.name || "Animal"}</b>
              </div>
              <span>
                {a.collectionDate}
                {a.proposedCollectionDate
                  ? ` → Proposed: ${a.proposedCollectionDate}`
                  : ""}
              </span>
              <div className="workspace-actions">
                <Status>{formatEnumLabel(a.status)}</Status>
                <button
                  className="btn btn-small"
                  onClick={() => updateStatus(a, "APPROVED")}
                >
                  Approve
                </button>
                <button
                  className="btn btn-small btn-soft"
                  onClick={() => updateStatus(a, "IN_REVIEW")}
                >
                  Review
                </button>
                <button
                  className="btn btn-small btn-danger-soft"
                  onClick={() => updateStatus(a, "DECLINED")}
                >
                  Decline
                </button>
                <input
                  className="field compact-select"
                  type="date"
                  value={proposedDates[a.id] || a.collectionDate}
                  onChange={(e) =>
                    setProposedDates((p) => ({ ...p, [a.id]: e.target.value }))
                  }
                />
                <button
                  className="btn btn-small btn-soft"
                  onClick={() => updateStatus(a, "RESCHEDULE_PROPOSED")}
                >
                  Propose date
                </button>
              </div>
            </>
          )}
        </Rows>
      ) : (
        <div className="panel empty-note">
          No adoption applications submitted yet. When a Pet Owner applies from
          the Adoption page, it will appear here immediately.
        </div>
      )}
    </DashboardLayout>
  );
}

export function VetPatientsPage() {
  return (
    <DashboardLayout
      title="Patient History"
      subtitle="A quick view of patient records and their upcoming care needs."
    >
      <Rows
        items={patients}
        headers={[
          "Patient",
          "Pet details",
          "Latest record",
          "Next appointment",
        ]}
      >
        {(p) => (
          <>
            <div className="animal-person">
              <img src={petPhotos[p.pet] || petPhotos.Pancho} alt={p.pet} />
              <div>
                <b>{p.pet}</b>
                <small>{p.owner}</small>
              </div>
            </div>
            <span>{p.breed}</span>
            <span>{p.last}</span>
            <Status>{p.next}</Status>
          </>
        )}
      </Rows>
    </DashboardLayout>
  );
}

const clinicSlots = [
  "09:00 AM",
  "10:30 AM",
  "12:00 PM",
  "02:00 PM",
  "03:30 PM",
];

function localDate(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

export function OwnerAppointmentsPage() {
  const { user } = useAuth();
  const pets = readOwnerPets(user?.email);
  const [pet, setPet] = useState(pets[0]?.name || "");
  const [date, setDate] = useState(localDate(1));
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("Routine check-up");
  const [notice, setNotice] = useState("");
  const [, setVersion] = useState(0);
  let all = [];
  try {
    all = JSON.parse(localStorage.getItem("petcare-vet-appointments") || "[]");
  } catch {}
  let hours = clinicSlots;
  try {
    hours =
      JSON.parse(localStorage.getItem("petcare-vet-hours") || "null") ||
      clinicSlots;
  } catch {}
  const mine = all.filter((a) => a.ownerEmail === user?.email);
  const busy = all
    .filter(
      (a) => a.date === date && !["Declined", "Cancelled"].includes(a.status)
    )
    .map((a) => a.time);
  const available = hours.filter((h) => !busy.includes(h));
  function save() {
    if (!time || !pet) return;
    if (
      all.some(
        (a) =>
          a.date === date &&
          a.time === time &&
          !["Declined", "Cancelled"].includes(a.status)
      )
    ) {
      setNotice(
        "That time was just taken. Please choose another available hour."
      );
      setTime("");
      return;
    }
    const next = [
      {
        id: "VET-" + Date.now(),
        owner: user.name,
        ownerEmail: user.email,
        pet,
        petImage: pets.find((p) => p.name === pet)?.image || "",
        date,
        time,
        reason,
        status: "Pending review",
        createdAt: new Date().toISOString(),
      },
      ...all,
    ];
    localStorage.setItem("petcare-vet-appointments", JSON.stringify(next));
    setTime("");
    setNotice(
      "Appointment request sent. The doctor will confirm, decline or suggest another time."
    );
    setVersion((v) => v + 1);
  }
  function respond(a, status, extra = {}) {
    const next = all.map((x) =>
      x.id === a.id ? { ...x, ...extra, status } : x
    );
    localStorage.setItem("petcare-vet-appointments", JSON.stringify(next));
    setVersion((v) => v + 1);
  }
  return (
    <DashboardLayout
      title="Vet Appointments"
      subtitle="Choose an open time and follow your appointment requests."
    >
      <div className="booking-layout">
        <section className="panel booking-card">
          <span className="eyebrow">DR. MARIAM AHMED · VETERINARY CLINIC</span>
          <h2>Book a visit</h2>
          {!pets.length && (
            <div className="notice">
              Add a pet profile before requesting an appointment.{" "}
              <a href="/owner/pets">
                <b>Add a pet →</b>
              </a>
            </div>
          )}
          <div className="form-stack">
            <label className="form-label">
              Choose your pet
              <select
                className="field"
                value={pet}
                onChange={(e) => setPet(e.target.value)}
              >
                <option value="">Choose a pet</option>
                {pets.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name} · {p.species}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-label">
              Visit reason
              <select
                className="field"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              >
                <option>Routine check-up</option>
                <option>Vaccination</option>
                <option>Dental consultation</option>
                <option>Other concern</option>
              </select>
            </label>
            <label className="form-label">
              Date
              <input
                className="field"
                type="date"
                min={localDate()}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setTime("");
                }}
              />
            </label>
          </div>
          <h3>Available hours</h3>
          <div className="slot-grid">
            {available.map((h) => (
              <button
                type="button"
                className={time === h ? "slot-button selected" : "slot-button"}
                onClick={() => setTime(h)}
                key={h}
              >
                {h}
              </button>
            ))}
            {!available.length && (
              <p className="muted">
                No times are open on this date. Try another day.
              </p>
            )}
          </div>
          {notice && <p className="notice">{notice}</p>}
          <button
            disabled={!time || !pet}
            className="btn btn-dark"
            onClick={save}
          >
            Request appointment
          </button>
        </section>
        <section>
          <h2 className="list-section-title">My appointment requests</h2>
          <div className="appointment-list">
            {mine.length ? (
              mine.map((a) => (
                <article className="panel appointment-card" key={a.id}>
                  <img
                    src={
                      a.petImage ||
                      "https://images.unsplash.com/photo-1552053831-71594a27632d?w=180&q=80"
                    }
                    alt={a.pet}
                  />
                  <div className="appointment-info">
                    <b>
                      {a.pet} · {a.reason}
                    </b>
                    <span>
                      {a.date} ·{" "}
                      {a.status === "Reschedule proposed"
                        ? `${a.proposedDate} · ${a.proposedTime} (proposed)`
                        : a.time}
                    </span>
                    <Status>{a.status}</Status>
                    {!["Declined", "Cancelled"].includes(a.status) && (
                      <button
                        className="btn btn-small btn-soft"
                        onClick={() => respond(a, "Cancelled")}
                      >
                        Cancel request
                      </button>
                    )}
                    {a.status === "Reschedule proposed" && (
                      <>
                        <button
                          className="btn btn-small"
                          onClick={() =>
                            respond(a, "Confirmed", {
                              date: a.proposedDate,
                              time: a.proposedTime,
                              proposedDate: "",
                              proposedTime: "",
                            })
                          }
                        >
                          Accept new time
                        </button>
                        <button
                          className="btn btn-small btn-soft"
                          onClick={() => respond(a, "Reschedule declined")}
                        >
                          Keep request open
                        </button>
                      </>
                    )}
                  </div>
                </article>
              ))
            ) : (
              <div className="panel empty-note">
                No requests yet. Choose an available time to book a visit.
              </div>
            )}
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}

export function OwnerAdoptionRequestsPage() {
  const [mine, setMine] = useState([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadMine = useCallback(async () => {
    try {
      const data = await adoptionApi.listMyApplications();
      setMine(data.applications || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load adoption requests"
      );
    }
  }, []);

  useEffect(() => {
    loadMine();
  }, [loadMine]);

  async function respond(appId, action) {
    setError("");
    setNotice("");
    try {
      await adoptionApi.respondToApplication(appId, action);
      setNotice(
        action === "CONFIRM"
          ? "Collection update confirmed!"
          : "Application cancelled."
      );
      await loadMine();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    }
  }

  return (
    <DashboardLayout
      title="Adoption Requests"
      subtitle="Follow the shelter's live review and collection updates."
    >
      {notice && <p className="notice">{notice}</p>}
      {error && <p className="form-error">{error}</p>}
      <div className="appointment-list">
        {mine.length ? (
          mine.map((a) => (
            <article className="panel adoption-request-card" key={a.id}>
              <img
                src={
                  a.listing?.imageUrl ||
                  "https://images.unsplash.com/photo-1552053831-71594a27632d?w=180&q=80"
                }
                alt={a.listing?.name || "Adoptable pet"}
              />
              <div className="appointment-info">
                <b>
                  {a.listing?.name || "Adoption application"} (#AD-{a.id})
                </b>
                <span>
                  Submitted {new Date(a.createdAt).toLocaleDateString("en-GB")}{" "}
                  · Collection {a.collectionDate}
                  {a.proposedCollectionDate
                    ? ` · Shelter proposed: ${a.proposedCollectionDate}`
                    : ""}
                </span>
                {a.reviewNotes && <small className="muted">{a.reviewNotes}</small>}
                <div className="workspace-actions">
                  <Status>{formatEnumLabel(a.status)}</Status>
                  {a.status === "RESCHEDULE_PROPOSED" && (
                    <button
                      className="btn btn-small"
                      onClick={() => respond(a.id, "CONFIRM")}
                    >
                      Confirm new date
                    </button>
                  )}
                  {["SUBMITTED", "IN_REVIEW", "RESCHEDULE_PROPOSED"].includes(
                    a.status
                  ) && (
                    <button
                      className="btn btn-small btn-soft"
                      onClick={() => respond(a.id, "CANCEL")}
                    >
                      Cancel application
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))
        ) : (
          <div className="panel empty-note">
            No adoption requests yet. Browse the animals and apply when you find
            your match.
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export function VetAppointmentsPage() {
  const [, setVersion] = useState(0);
  const [proposed, setProposed] = useState({});
  let saved = [];
  let hours = clinicSlots;
  try {
    saved = JSON.parse(
      localStorage.getItem("petcare-vet-appointments") || "[]"
    );
    hours =
      JSON.parse(localStorage.getItem("petcare-vet-hours") || "null") ||
      clinicSlots;
  } catch {}
  const records = saved;
  function update(id, status, extra = {}) {
    const next = saved.map((a) =>
      a.id === id ? { ...a, ...extra, status } : a
    );
    localStorage.setItem("petcare-vet-appointments", JSON.stringify(next));
    setVersion((v) => v + 1);
  }
  function toggleHour(h) {
    const next = hours.includes(h)
      ? hours.filter((x) => x !== h)
      : [...hours, h].sort(
          (a, b) => clinicSlots.indexOf(a) - clinicSlots.indexOf(b)
        );
    localStorage.setItem("petcare-vet-hours", JSON.stringify(next));
    setVersion((v) => v + 1);
  }
  return (
    <DashboardLayout
      title="Appointments & Availability"
      subtitle="Set your open clinic hours and respond to appointment requests."
    >
      <section className="panel availability-panel">
        <h2>Available hours</h2>
        <p className="muted">Select the time slots pet owners can request.</p>
        <div className="slot-grid">
          {clinicSlots.map((h) => (
            <button
              key={h}
              className={
                hours.includes(h) ? "slot-button selected" : "slot-button"
              }
              onClick={() => toggleHour(h)}
            >
              {hours.includes(h) ? "✓ " : "+ "}
              {h}
            </button>
          ))}
        </div>
      </section>
      <h2 className="list-section-title">Appointment queue</h2>
      <div className="appointment-list">
        {records.length ? (
          records.map((a) => (
            <article className="panel vet-appointment-card" key={a.id}>
              <img
                src={
                  a.petImage ||
                  "https://images.unsplash.com/photo-1552053831-71594a27632d?w=180&q=80"
                }
                alt={a.pet}
              />
              <div className="appointment-info">
                <b>
                  {a.pet} · {a.reason}
                </b>
                <span>
                  {a.owner} · {a.date || localDate()} · {a.time}
                </span>
                <Status>{a.status}</Status>
                <div className="workspace-actions">
                  <button
                    className="btn btn-small"
                    onClick={() => update(a.id, "Confirmed")}
                  >
                    Accept
                  </button>
                  <button
                    className="btn btn-small btn-soft"
                    onClick={() => update(a.id, "Declined")}
                  >
                    Decline
                  </button>
                  <input
                    className="field"
                    type="date"
                    min={localDate()}
                    value={proposed[a.id]?.date || a.date || localDate()}
                    onChange={(e) =>
                      setProposed((p) => ({
                        ...p,
                        [a.id]: { ...p[a.id], date: e.target.value },
                      }))
                    }
                  />
                  <select
                    className="field"
                    value={proposed[a.id]?.time || a.time}
                    onChange={(e) =>
                      setProposed((p) => ({
                        ...p,
                        [a.id]: { ...p[a.id], time: e.target.value },
                      }))
                    }
                  >
                    {clinicSlots.map((h) => (
                      <option key={h}>{h}</option>
                    ))}
                  </select>
                  <button
                    className="btn btn-small"
                    onClick={() =>
                      update(a.id, "Reschedule proposed", {
                        proposedDate:
                          proposed[a.id]?.date || a.date || localDate(),
                        proposedTime: proposed[a.id]?.time || a.time,
                      })
                    }
                  >
                    Suggest new time
                  </button>
                </div>
              </div>
            </article>
          ))
        ) : (
          <div className="panel empty-note">
            No appointment requests yet. Requests made by pet owners will appear
            here.
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export function ShopProductsPage() {
  const [query, setQuery] = useState("");
  const [inventory, setInventory] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "",
    category: "Dogs",
    description: "",
    price: "",
    stock: "15",
  });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadInventory = useCallback(async () => {
    try {
      const data = await marketplaceApi.getShopInventory();
      setInventory(data.products || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load inventory");
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const filtered = useMemo(
    () =>
      inventory.filter((p) =>
        p.name.toLowerCase().includes(query.toLowerCase())
      ),
    [query, inventory]
  );

  async function changeStock(item, delta) {
    setError("");
    try {
      const res = await marketplaceApi.adjustStock(item.id, { delta });
      setInventory((prev) =>
        prev.map((p) => (p.id === item.id ? res.product : p))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to adjust stock");
    }
  }

  async function addProduct(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await marketplaceApi.createProduct({
        name: form.name,
        category: form.category,
        description: form.description,
        price: Number(form.price),
        stock: Number(form.stock),
      });
      setForm({ name: "", category: "Dogs", description: "", price: "", stock: "15" });
      setShowForm(false);
      setNotice("Product added to catalog!");
      await loadInventory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add product");
    }
  }

  async function removeProduct(id) {
    setError("");
    try {
      await marketplaceApi.deleteProduct(id);
      setNotice("Product deleted.");
      await loadInventory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete product");
    }
  }

  return (
    <DashboardLayout
      title="Products & Stock"
      subtitle="Manage your live catalog, pricing, and inventory levels in PostgreSQL."
    >
      <div className="workspace-toolbar">
        <input
          className="field search"
          placeholder="Search inventory..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="workspace-actions">
          <span className="pill">{filtered.length} products</span>
          <button
            className="btn btn-dark"
            onClick={() => setShowForm((v) => !v)}
          >
            {showForm ? "Close form" : "+ Add product"}
          </button>
        </div>
      </div>
      {notice && <p className="notice">{notice}</p>}
      {error && <p className="form-error">{error}</p>}
      {showForm && (
        <form
          className="panel inline-panel-form"
          style={{ marginBottom: "18px" }}
          onSubmit={addProduct}
        >
          <input
            className="field"
            required
            placeholder="Product name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <select
            className="field"
            value={form.category}
            onChange={(e) =>
              setForm((f) => ({ ...f, category: e.target.value }))
            }
          >
            <option>Dogs</option>
            <option>Cats</option>
            <option>Dogs &amp; Cats</option>
            <option>Rabbits</option>
            <option>Small Pets</option>
            <option>Birds</option>
          </select>
          <input
            className="field"
            placeholder="Short description"
            value={form.description}
            onChange={(e) =>
              setForm((f) => ({ ...f, description: e.target.value }))
            }
          />
          <input
            className="field"
            type="number"
            min="1"
            step="0.01"
            required
            placeholder="Price (EGP)"
            value={form.price}
            onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
          />
          <input
            className="field"
            type="number"
            min="0"
            required
            placeholder="Initial stock"
            value={form.stock}
            onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
          />
          <button className="btn btn-dark" type="submit">
            Save product
          </button>
        </form>
      )}
      <Rows
        items={filtered}
        headers={[
          "Product",
          "Category",
          "Price",
          "Units in stock",
          "Stock actions",
        ]}
      >
        {(p) => (
          <>
            <div>
              <b>{p.name}</b>
              <small>{p.soldCount} sold</small>
            </div>
            <span>{p.category}</span>
            <b>EGP {Number(p.price).toLocaleString("en-EG")}</b>
            <span>{p.stock} units</span>
            <div className="workspace-actions">
              <Status>
                {p.stock === 0
                  ? "Out of stock"
                  : p.stock < 10
                    ? "Low stock"
                    : "In stock"}
              </Status>
              <button
                className="stock-adjust"
                aria-label={`Add stock for ${p.name}`}
                onClick={() => changeStock(p, 1)}
              >
                +
              </button>
              <button
                className="stock-adjust"
                aria-label={`Remove stock for ${p.name}`}
                onClick={() => changeStock(p, -1)}
              >
                −
              </button>
              <button
                className="btn btn-small btn-danger-soft"
                onClick={() => removeProduct(p.id)}
              >
                Delete
              </button>
            </div>
          </>
        )}
      </Rows>
    </DashboardLayout>
  );
}

export function ShopBestSellersPage() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    marketplaceApi
      .getShopInventory()
      .then((data) => setProducts(data.products || []))
      .catch(() => {});
  }, []);

  const sorted = [...products].sort((a, b) => b.soldCount - a.soldCount);
  return (
    <DashboardLayout
      title="Best Sellers"
      subtitle="Live products ranked by units sold, with real-time stock beside each item."
    >
      <Rows
        items={sorted}
        headers={["Rank", "Product", "Units sold", "Price", "Stock status"]}
      >
        {(p, i) => (
          <>
            <b>#{i + 1}</b>
            <div>
              <b>{p.name}</b>
              <small>{p.category}</small>
            </div>
            <b>{p.soldCount} units</b>
            <span>EGP {Number(p.price).toLocaleString("en-EG")}</span>
            <Status>{p.stock < 10 ? "Low stock" : "In stock"}</Status>
          </>
        )}
      </Rows>
    </DashboardLayout>
  );
}

export function ProviderBookingsPage() {
  const [, setVersion] = useState(0);
  const [dates, setDates] = useState({});
  const custom = (() => {
    try {
      return JSON.parse(
        localStorage.getItem("petcare-service-bookings") || "[]"
      ).map((x) => ({
        id: x.id,
        time: x.date,
        pet: "Service request",
        owner: x.owner,
        reason: x.service,
        status: x.status,
      }));
    } catch {
      return [];
    }
  })();
  function updateBooking(id, status, extra = {}) {
    const all = JSON.parse(
      localStorage.getItem("petcare-service-bookings") || "[]"
    );
    localStorage.setItem(
      "petcare-service-bookings",
      JSON.stringify(
        all.map((a) => (a.id === id ? { ...a, ...extra, status } : a))
      )
    );
    setVersion((v) => v + 1);
  }
  return (
    <DashboardLayout
      title="Bookings"
      subtitle="Review, accept, decline or suggest another day for customer requests."
    >
      <Rows
        items={custom}
        headers={[
          "Requested date",
          "Pet / owner",
          "Service",
          "Status / action",
        ]}
      >
        {(a) => (
          <>
            <b>{a.time}</b>
            <div>
              <b>{a.pet}</b>
              <small>{a.owner}</small>
            </div>
            <span>{a.reason}</span>
            <div className="workspace-actions">
              <Status>{a.status}</Status>
              <button
                className="btn btn-small"
                onClick={() => updateBooking(a.id, "Confirmed")}
              >
                Accept
              </button>
              <button
                className="btn btn-small btn-soft"
                onClick={() => updateBooking(a.id, "Declined")}
              >
                Decline
              </button>
              <input
                className="field"
                type="date"
                min={localDate()}
                value={dates[a.id] || a.time}
                onChange={(e) =>
                  setDates((v) => ({ ...v, [a.id]: e.target.value }))
                }
              />
              <button
                className="btn btn-small"
                onClick={() =>
                  updateBooking(a.id, "Reschedule proposed", {
                    proposedDate: dates[a.id] || a.time,
                  })
                }
              >
                Suggest date
              </button>
            </div>
          </>
        )}
      </Rows>
    </DashboardLayout>
  );
}

export function OwnerServiceBookingsPage() {
  const { user } = useAuth();
  const [, setVersion] = useState(0);
  let all = [];
  try {
    all = JSON.parse(localStorage.getItem("petcare-service-bookings") || "[]");
  } catch {}
  const mine = all.filter((a) => a.ownerEmail === user?.email);
  function update(a, status, extra = {}) {
    const next = all.map((x) =>
      x.id === a.id ? { ...x, ...extra, status } : x
    );
    localStorage.setItem("petcare-service-bookings", JSON.stringify(next));
    setVersion((v) => v + 1);
  }
  return (
    <DashboardLayout
      title="My Service Bookings"
      subtitle="Follow up on your service requests and confirm schedule changes."
    >
      <div className="appointment-list">
        {mine.length ? (
          mine.map((a) => (
            <article className="panel appointment-card" key={a.id}>
              <div className="service-emoji">🐾</div>
              <div className="appointment-info">
                <b>{a.service}</b>
                <span>
                  Requested {a.date}
                  {a.proposedDate
                    ? ` · New date proposed: ${a.proposedDate}`
                    : ""}
                </span>
                <Status>{a.status}</Status>
                {a.status === "Reschedule proposed" && (
                  <button
                    className="btn btn-small"
                    onClick={() =>
                      update(a, "Confirmed", {
                        date: a.proposedDate,
                        proposedDate: "",
                      })
                    }
                  >
                    Accept new date
                  </button>
                )}
              </div>
            </article>
          ))
        ) : (
          <div className="panel empty-note">
            No service bookings yet. Browse services to book trusted care.
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export function ProviderServicesPage() {
  return (
    <DashboardLayout
      title="My Services"
      subtitle="Review the services currently listed on your provider profile."
    >
      <Rows
        items={[
          {
            name: "Pet grooming",
            info: "Bath, brushing and trimming",
            status: "Active",
          },
          {
            name: "Dog walking",
            info: "Daily walks and exercise",
            status: "Active",
          },
          {
            name: "Basic obedience training",
            info: "Positive reinforcement sessions",
            status: "Active",
          },
        ]}
        headers={["Service", "Details", "Visibility"]}
      >
        {(s) => (
          <>
            <b>{s.name}</b>
            <span>{s.info}</span>
            <Status>{s.status}</Status>
          </>
        )}
      </Rows>
    </DashboardLayout>
  );
}
