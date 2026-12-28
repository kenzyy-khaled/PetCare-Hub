import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { DashboardLayout } from "../components/layout/DashboardLayout.jsx";
import {
  adoptionApi,
  appointmentsApi,
  formatEnumLabel,
  marketplaceApi,
  medicalRecordsApi,
  petsApi,
  servicesApi,
} from "../services/api.js";

const DEFAULT_PET_IMG =
  "https://images.unsplash.com/photo-1552053831-71594a27632d?w=180&q=80";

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
      const data = await adoptionApi.listShelterListings();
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
  const [patientList, setPatientList] = useState([]);
  const [selectedPet, setSelectedPet] = useState(null);
  const [recordForm, setRecordForm] = useState({
    diagnosis: "",
    symptoms: "",
    treatment: "",
    prescription: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadPatients = useCallback(async () => {
    try {
      const data = await petsApi.listPatients();
      setPatientList(data.pets || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load patients");
    }
  }, []);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  async function saveRecord(e) {
    e.preventDefault();
    if (!selectedPet || !recordForm.diagnosis.trim()) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await medicalRecordsApi.create({
        petId: selectedPet.id,
        diagnosis: recordForm.diagnosis.trim(),
        symptoms: recordForm.symptoms.trim() || undefined,
        treatment: recordForm.treatment.trim() || undefined,
        prescription: recordForm.prescription.trim() || undefined,
        notes: recordForm.notes.trim() || undefined,
      });
      setNotice(`Medical record saved for ${selectedPet.name} and owner notified.`);
      setSelectedPet(null);
      setRecordForm({
        diagnosis: "",
        symptoms: "",
        treatment: "",
        prescription: "",
        notes: "",
      });
      await loadPatients();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save record");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardLayout
      title="Patient History"
      subtitle="Live registered pets from PostgreSQL with clinical records authoring."
    >
      {notice && <p className="notice">{notice}</p>}
      {error && <p className="form-error">{error}</p>}
      {selectedPet && (
        <form
          className="panel inline-panel-form"
          style={{ marginBottom: "18px" }}
          onSubmit={saveRecord}
        >
          <b style={{ gridColumn: "1 / -1" }}>
            Add clinical medical record for {selectedPet.name} ({selectedPet.owner?.name})
          </b>
          <input
            className="field"
            required
            placeholder="Diagnosis *"
            value={recordForm.diagnosis}
            onChange={(e) =>
              setRecordForm((f) => ({ ...f, diagnosis: e.target.value }))
            }
          />
          <input
            className="field"
            placeholder="Symptoms"
            value={recordForm.symptoms}
            onChange={(e) =>
              setRecordForm((f) => ({ ...f, symptoms: e.target.value }))
            }
          />
          <input
            className="field"
            placeholder="Treatment"
            value={recordForm.treatment}
            onChange={(e) =>
              setRecordForm((f) => ({ ...f, treatment: e.target.value }))
            }
          />
          <input
            className="field"
            placeholder="Prescription"
            value={recordForm.prescription}
            onChange={(e) =>
              setRecordForm((f) => ({ ...f, prescription: e.target.value }))
            }
          />
          <button className="btn btn-dark" type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save medical record"}
          </button>
          <button
            className="btn btn-soft"
            type="button"
            onClick={() => setSelectedPet(null)}
          >
            Cancel
          </button>
        </form>
      )}
      {patientList.length ? (
        <Rows
          items={patientList}
          headers={["Patient", "Pet details", "Latest medical record", "Action"]}
        >
          {(p) => {
            const latest = p.medicalRecords?.[0];
            return (
              <>
                <div className="animal-person">
                  <img src={p.imageUrl || DEFAULT_PET_IMG} alt={p.name} />
                  <div>
                    <b>{p.name}</b>
                    <small>{p.owner?.name || "Pet Owner"}</small>
                  </div>
                </div>
                <span>
                  {p.species} · {p.breed} ({p.vaccinationStatus})
                </span>
                <span>
                  {latest
                    ? `${latest.diagnosis} (${new Date(latest.visitDate).toLocaleDateString("en-GB")})`
                    : "No clinical records yet"}
                </span>
                <div className="workspace-actions">
                  <Status>{p.medicalRecords?.length || 0} records</Status>
                  <button
                    className="btn btn-small"
                    onClick={() => {
                      setSelectedPet(p);
                      setError("");
                      setNotice("");
                    }}
                  >
                    + Add record
                  </button>
                </div>
              </>
            );
          }}
        </Rows>
      ) : (
        <div className="panel empty-note">
          No patient pet profiles registered yet.
        </div>
      )}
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
  const [pets, setPets] = useState([]);
  const [petId, setPetId] = useState("");
  const [date, setDate] = useState(localDate(1));
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("Routine check-up");
  const [availability, setAvailability] = useState({
    clinicName: "Veterinary Clinic",
    veterinarianId: null,
    availableSlots: clinicSlots,
  });
  const [mine, setMine] = useState([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [petsData, mineData, availData] = await Promise.all([
        petsApi.listMine(),
        appointmentsApi.listMine(),
        appointmentsApi.getAvailability({ date }),
      ]);
      const petList = petsData.pets || [];
      setPets(petList);
      setPetId((prev) => prev || (petList[0] ? String(petList[0].id) : ""));
      setMine(mineData.appointments || []);
      setAvailability(availData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load appointments"
      );
    }
  }, [date]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function save() {
    if (!time || !petId) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await appointmentsApi.create({
        petId: Number(petId),
        veterinarianId: availability.veterinarianId || undefined,
        appointmentDate: date,
        timeSlot: time,
        reason,
      });
      setTime("");
      setNotice(
        "Appointment request saved in PostgreSQL. The veterinarian has been notified."
      );
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to submit appointment"
      );
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function respond(apptId, action) {
    setError("");
    setNotice("");
    try {
      await appointmentsApi.respond(apptId, action);
      setNotice("Appointment updated.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update appointment"
      );
    }
  }

  const available = availability.availableSlots || [];

  return (
    <DashboardLayout
      title="Vet Appointments"
      subtitle="Choose an open clinic slot and track live veterinary appointment confirmations."
    >
      <div className="booking-layout">
        <section className="panel booking-card">
          <span className="eyebrow">
            {(availability.clinicName || "VETERINARY CLINIC").toUpperCase()}
          </span>
          <h2>Book a visit</h2>
          {!pets.length && (
            <div className="notice">
              Add a pet profile before requesting an appointment.{" "}
              <Link to="/owner/pets">
                <b>Add a pet →</b>
              </Link>
            </div>
          )}
          <div className="form-stack">
            <label className="form-label">
              Choose your pet
              <select
                className="field"
                value={petId}
                onChange={(e) => setPetId(e.target.value)}
              >
                <option value="">Choose a pet</option>
                {pets.map((p) => (
                  <option key={p.id} value={p.id}>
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
          {error && <p className="form-error">{error}</p>}
          <button
            disabled={!time || !petId || saving}
            className="btn btn-dark"
            onClick={save}
          >
            {saving ? "Sending..." : "Request appointment"}
          </button>
        </section>
        <section>
          <h2 className="list-section-title">My appointment requests</h2>
          <div className="appointment-list">
            {mine.length ? (
              mine.map((a) => (
                <article className="panel appointment-card" key={a.id}>
                  <img
                    src={a.pet?.imageUrl || DEFAULT_PET_IMG}
                    alt={a.pet?.name || "Pet"}
                  />
                  <div className="appointment-info">
                    <b>
                      {a.pet?.name || "Pet"} · {a.reason}
                    </b>
                    <span>
                      {a.appointmentDate} ·{" "}
                      {a.status === "RESCHEDULE_PROPOSED"
                        ? `${a.proposedDate} · ${a.proposedTime} (proposed)`
                        : a.timeSlot}
                    </span>
                    <Status>{formatEnumLabel(a.status)}</Status>
                    {!["DECLINED", "CANCELLED", "COMPLETED"].includes(
                      a.status
                    ) && (
                      <button
                        className="btn btn-small btn-soft"
                        onClick={() => respond(a.id, "CANCEL")}
                      >
                        Cancel request
                      </button>
                    )}
                    {a.status === "RESCHEDULE_PROPOSED" && (
                      <>
                        <button
                          className="btn btn-small"
                          onClick={() => respond(a.id, "ACCEPT_RESCHEDULE")}
                        >
                          Accept new time
                        </button>
                        <button
                          className="btn btn-small btn-soft"
                          onClick={() => respond(a.id, "KEEP_OPEN")}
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
  const [hours, setHours] = useState(clinicSlots);
  const [records, setRecords] = useState([]);
  const [proposed, setProposed] = useState({});
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadVetQueue = useCallback(async () => {
    try {
      const [avail, appts] = await Promise.all([
        appointmentsApi.getAvailability(),
        appointmentsApi.listVet(),
      ]);
      setHours(avail.openHours || clinicSlots);
      setRecords(appts.appointments || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load clinic schedule"
      );
    }
  }, []);

  useEffect(() => {
    loadVetQueue();
  }, [loadVetQueue]);

  async function update(id, status, extra = {}) {
    setError("");
    setNotice("");
    try {
      await appointmentsApi.updateStatus(id, { status, ...extra });
      setNotice(`Appointment updated to ${formatEnumLabel(status)}.`);
      await loadVetQueue();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update appointment"
      );
    }
  }

  async function toggleHour(h) {
    setError("");
    const next = hours.includes(h)
      ? hours.filter((x) => x !== h)
      : [...hours, h].sort(
          (a, b) => clinicSlots.indexOf(a) - clinicSlots.indexOf(b)
        );
    try {
      const res = await appointmentsApi.updateAvailability({ openHours: next });
      setHours(res.openHours || next);
      setNotice("Clinic open hours saved.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save availability"
      );
    }
  }

  return (
    <DashboardLayout
      title="Appointments & Availability"
      subtitle="Set your live clinic hours and respond to pet owner appointment requests."
    >
      {notice && <p className="notice">{notice}</p>}
      {error && <p className="form-error">{error}</p>}
      <section className="panel availability-panel">
        <h2>Available hours</h2>
        <p className="muted">
          Select the time slots pet owners can request in PostgreSQL.
        </p>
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
                src={a.pet?.imageUrl || DEFAULT_PET_IMG}
                alt={a.pet?.name || "Pet"}
              />
              <div className="appointment-info">
                <b>
                  {a.pet?.name || "Pet"} · {a.reason}
                </b>
                <span>
                  {a.owner?.name || "Owner"} · {a.appointmentDate} · {a.timeSlot}
                </span>
                <Status>{formatEnumLabel(a.status)}</Status>
                {!["DECLINED", "CANCELLED", "COMPLETED"].includes(a.status) && (
                  <div className="workspace-actions">
                    <button
                      className="btn btn-small"
                      onClick={() => update(a.id, "CONFIRMED")}
                    >
                      Accept
                    </button>
                    <button
                      className="btn btn-small btn-soft"
                      onClick={() => update(a.id, "DECLINED")}
                    >
                      Decline
                    </button>
                    <input
                      className="field"
                      type="date"
                      min={localDate()}
                      value={proposed[a.id]?.date || a.appointmentDate}
                      onChange={(e) =>
                        setProposed((p) => ({
                          ...p,
                          [a.id]: { ...p[a.id], date: e.target.value },
                        }))
                      }
                    />
                    <select
                      className="field"
                      value={proposed[a.id]?.time || a.timeSlot}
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
                        update(a.id, "RESCHEDULE_PROPOSED", {
                          proposedDate:
                            proposed[a.id]?.date || a.appointmentDate,
                          proposedTime: proposed[a.id]?.time || a.timeSlot,
                        })
                      }
                    >
                      Suggest new time
                    </button>
                  </div>
                )}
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
    imageUrl: "",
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
      setForm({ name: "", category: "Dogs", description: "", imageUrl: "", price: "", stock: "15" });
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
            type="url"
            placeholder="Product image URL (optional)"
            value={form.imageUrl}
            onChange={(e) =>
              setForm((f) => ({ ...f, imageUrl: e.target.value }))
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
  const [bookings, setBookings] = useState([]);
  const [dates, setDates] = useState({});
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadBookings = useCallback(async () => {
    try {
      const data = await servicesApi.listProviderBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load service bookings"
      );
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  async function updateBooking(id, status, extra = {}) {
    setError("");
    setNotice("");
    try {
      await servicesApi.updateBookingStatus(id, { status, ...extra });
      setNotice(`Booking updated to ${formatEnumLabel(status)}.`);
      await loadBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update booking");
    }
  }

  return (
    <DashboardLayout
      title="Bookings"
      subtitle="Review, accept, decline or suggest another day for live customer requests."
    >
      {notice && <p className="notice">{notice}</p>}
      {error && <p className="form-error">{error}</p>}
      {bookings.length ? (
        <Rows
          items={bookings}
          headers={[
            "Requested date",
            "Pet / owner",
            "Service",
            "Status / action",
          ]}
        >
          {(b) => (
            <>
              <b>{b.requestedDate}</b>
              <div>
                <b>{b.pet?.name || "Service request"}</b>
                <small>{b.owner?.name || "Owner"}</small>
              </div>
              <span>
                {b.service?.name || "Service"} · EGP{" "}
                {Number(b.priceSnapshot).toLocaleString("en-EG")}
              </span>
              <div className="workspace-actions">
                <Status>{formatEnumLabel(b.status)}</Status>
                {!["DECLINED", "CANCELLED", "COMPLETED"].includes(b.status) && (
                  <>
                    <button
                      className="btn btn-small"
                      onClick={() => updateBooking(b.id, "CONFIRMED")}
                    >
                      Accept
                    </button>
                    <button
                      className="btn btn-small btn-soft"
                      onClick={() => updateBooking(b.id, "DECLINED")}
                    >
                      Decline
                    </button>
                    <input
                      className="field"
                      type="date"
                      min={localDate()}
                      value={dates[b.id] || b.requestedDate}
                      onChange={(e) =>
                        setDates((v) => ({ ...v, [b.id]: e.target.value }))
                      }
                    />
                    <button
                      className="btn btn-small"
                      onClick={() =>
                        updateBooking(b.id, "RESCHEDULE_PROPOSED", {
                          proposedDate: dates[b.id] || b.requestedDate,
                        })
                      }
                    >
                      Suggest date
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </Rows>
      ) : (
        <div className="panel empty-note">
          No service bookings yet. Customer bookings from /services will appear
          here live.
        </div>
      )}
    </DashboardLayout>
  );
}

export function OwnerServiceBookingsPage() {
  const [mine, setMine] = useState([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadMine = useCallback(async () => {
    try {
      const data = await servicesApi.listMyBookings();
      setMine(data.bookings || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load your bookings"
      );
    }
  }, []);

  useEffect(() => {
    loadMine();
  }, [loadMine]);

  async function respond(bookingId, action) {
    setError("");
    setNotice("");
    try {
      await servicesApi.respondBooking(bookingId, action);
      setNotice(
        action === "ACCEPT_RESCHEDULE"
          ? "New service date confirmed!"
          : "Service booking cancelled."
      );
      await loadMine();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    }
  }

  return (
    <DashboardLayout
      title="My Service Bookings"
      subtitle="Follow up on your live service requests and confirm schedule changes."
    >
      {notice && <p className="notice">{notice}</p>}
      {error && <p className="form-error">{error}</p>}
      <div className="appointment-list">
        {mine.length ? (
          mine.map((b) => (
            <article className="panel appointment-card" key={b.id}>

              <div className="appointment-info">
                <b>
                  {b.service?.name || "Pet Service"} · EGP{" "}
                  {Number(b.priceSnapshot).toLocaleString("en-EG")}
                </b>
                <span>
                  Requested {b.requestedDate}
                  {b.proposedDate
                    ? ` · New date proposed: ${b.proposedDate}`
                    : ""}
                </span>
                <div className="workspace-actions">
                  <Status>{formatEnumLabel(b.status)}</Status>
                  {b.status === "RESCHEDULE_PROPOSED" && (
                    <button
                      className="btn btn-small"
                      onClick={() => respond(b.id, "ACCEPT_RESCHEDULE")}
                    >
                      Accept new date
                    </button>
                  )}
                  {!["DECLINED", "CANCELLED", "COMPLETED"].includes(
                    b.status
                  ) && (
                    <button
                      className="btn btn-small btn-soft"
                      onClick={() => respond(b.id, "CANCEL")}
                    >
                      Cancel booking
                    </button>
                  )}
                </div>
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
  const [services, setServices] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "",
    category: "Grooming",
    description: "",
    price: "",
    emoji: "🐾",
  });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadServices = useCallback(async () => {
    try {
      const data = await servicesApi.listMine();
      setServices(data.services || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load services");
    }
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  async function addService(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await servicesApi.create({
        name: form.name,
        category: form.category,
        description: form.description,
        price: Number(form.price),
        emoji: form.emoji || "🐾",
      });
      setForm({
        name: "",
        category: "Grooming",
        description: "",
        price: "",
        emoji: "🐾",
      });
      setShowForm(false);
      setNotice("Service published to /services!");
      await loadServices();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create service");
    }
  }

  async function toggleActive(svc) {
    setError("");
    try {
      await servicesApi.update(svc.id, { isActive: !svc.isActive });
      await loadServices();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update service");
    }
  }

  async function removeService(id) {
    setError("");
    try {
      await servicesApi.remove(id);
      setNotice("Service removed.");
      await loadServices();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete service");
    }
  }

  return (
    <DashboardLayout
      title="My Services"
      subtitle="Manage the live services listed on your provider profile in PostgreSQL."
    >
      <div className="workspace-toolbar">
        <span className="pill">{services.length} listed services</span>
        <button
          className="btn btn-dark"
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? "Close form" : "+ Add service"}
        </button>
      </div>
      {notice && <p className="notice">{notice}</p>}
      {error && <p className="form-error">{error}</p>}
      {showForm && (
        <form
          className="panel inline-panel-form"
          style={{ marginBottom: "18px" }}
          onSubmit={addService}
        >
          <input
            className="field"
            required
            placeholder="Service name"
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
            <option>Grooming</option>
            <option>Walking</option>
            <option>Training</option>
            <option>Health</option>
            <option>Care</option>
            <option>Boarding</option>
          </select>
          <input
            className="field"
            required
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
          <button className="btn btn-dark" type="submit">
            Publish service
          </button>
        </form>
      )}
      {services.length ? (
        <Rows
          items={services}
          headers={["Service", "Details", "Price", "Visibility"]}
        >
          {(s) => (
            <>
              <div>
                <b>
                  {s.name}
                </b>
                <small>{s.category}</small>
              </div>
              <span>{s.description}</span>
              <b>EGP {Number(s.price).toLocaleString("en-EG")}</b>
              <div className="workspace-actions">
                <Status>{s.isActive ? "Active" : "Hidden"}</Status>
                <button
                  className="btn btn-small btn-soft"
                  onClick={() => toggleActive(s)}
                >
                  {s.isActive ? "Hide" : "Show"}
                </button>
                <button
                  className="btn btn-small btn-danger-soft"
                  onClick={() => removeService(s.id)}
                >
                  Delete
                </button>
              </div>
            </>

          )}
        </Rows>
      ) : (
        <div className="panel empty-note">
          No services listed yet. Click + Add service to publish one.
        </div>
      )}
    </DashboardLayout>
  );
}
