import { useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { readOwnerPets } from "./OwnerPetsPage.jsx";
import { DashboardLayout } from "../components/layout/DashboardLayout.jsx";

const petPhotos = {
  Pancho:
    "https://images.unsplash.com/photo-1517849845537-4d257902454a?w=180&q=80",
  "Ms. Milly":
    "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=180&q=80",
  Ringo: "https://images.unsplash.com/photo-1552053831-71594a27632d?w=180&q=80",
  "William III":
    "https://images.unsplash.com/photo-1551717743-49959800b1f6?w=180&q=80",
  Axel: "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=180&q=80",
  "Queen Sofia":
    "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=180&q=80",
  Mango:
    "https://images.unsplash.com/photo-1518791841217-8f162f1e1131?w=180&q=80",
  Coco: "https://images.unsplash.com/photo-1574158622682-e40e69881006?w=180&q=80",
  Maple:
    "https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?w=180&q=80",
  "Coco Bean":
    "https://images.unsplash.com/photo-1548767797-d8c844163c4c?w=180&q=80",
  Sunny: "https://images.unsplash.com/photo-1552728089-57bdde30beb3?w=180&q=80",
  Peanut:
    "https://images.unsplash.com/photo-1425082661705-1834bfd09dca?w=180&q=80",
  "Buddy Wilson":
    "https://images.unsplash.com/photo-1537151625747-768eb6cf92b2?w=180&q=80",
  "Milo Brown":
    "https://images.unsplash.com/photo-1517423440428-a5a00ad493e8?w=180&q=80",
};
const animals = [
  {
    name: "Pancho",
    type: "French Bulldog · 2 years",
    status: "Available",
    requests: 2,
  },
  {
    name: "Ms. Milly",
    type: "Mixed Breed · 1 year",
    status: "Available",
    requests: 1,
  },
  {
    name: "Ringo",
    type: "Golden Retriever · 1 year",
    status: "On hold",
    requests: 3,
  },
  {
    name: "Maple",
    type: "Lop Rabbit · 10 months",
    status: "Available",
    requests: 0,
  },
  {
    name: "Sunny",
    type: "Budgerigar · 9 months",
    status: "Available",
    requests: 1,
  },
];
const applications = [
  { name: "Sara Mahmoud", pet: "Pancho", date: "17 Dec 2026", status: "New" },
  {
    name: "Youssef Khaled",
    pet: "Maple",
    date: "16 Dec 2026",
    status: "In review",
  },
  { name: "Nour Ali", pet: "Ringo", date: "15 Dec 2026", status: "Approved" },
  {
    name: "Mariam Hassan",
    pet: "Ms. Milly",
    date: "14 Dec 2026",
    status: "New",
  },
];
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
const appointments = [
  {
    time: "09:00 AM",
    pet: "Buddy",
    owner: "Mariam Wilson",
    reason: "Routine check-up",
    status: "Confirmed",
  },
  {
    time: "10:30 AM",
    pet: "Milo",
    owner: "Omar Brown",
    reason: "Vaccination",
    status: "Confirmed",
  },
  {
    time: "12:00 PM",
    pet: "Luna",
    owner: "Mariam Wilson",
    reason: "Dental consultation",
    status: "Waiting",
  },
];
const products = [
  {
    name: "Daily Bites Dry Food",
    category: "Dogs",
    stock: 4,
    sold: 86,
    price: 680,
  },
  {
    name: "Cozy Cloud Pet Bed",
    category: "Dogs & Cats",
    stock: 18,
    sold: 73,
    price: 1250,
  },
  {
    name: "Feather Wand Toy",
    category: "Cats",
    stock: 7,
    sold: 61,
    price: 180,
  },
  {
    name: "Rabbit Hay Bundle",
    category: "Rabbits",
    stock: 18,
    sold: 44,
    price: 260,
  },
  {
    name: "Playtime Ball Set",
    category: "Dogs",
    stock: 32,
    sold: 39,
    price: 320,
  },
  { name: "Bird Seed Mix", category: "Birds", stock: 24, sold: 28, price: 190 },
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
  return (
    <DashboardLayout
      title="Available Animals"
      subtitle="Review each animal's listing and current adoption interest."
    >
      <Rows
        items={animals}
        headers={["Animal", "Listing", "Requests", "Status"]}
      >
        {(a) => (
          <>
            <div className="animal-person">
              <img src={petPhotos[a.name]} alt={a.name} />
              <div>
                <b>{a.name}</b>
                <small>{a.type}</small>
              </div>
            </div>
            <span>Adoption listing</span>
            <b>{a.requests}</b>
            <Status>{a.status}</Status>
          </>
        )}
      </Rows>
    </DashboardLayout>
  );
}
export function ShelterApplicationsPage() {
  const [list, setList] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("petcare-adoption-applications") || "[]",
      );
      const statuses = JSON.parse(
        localStorage.getItem("petcare-shelter-application-status") || "[]",
      );
      return [
        ...saved.map((a) => ({
          name: a.owner || a.fullName || "Pet parent",
          pet: a.pet?.name || "Animal",
          date: new Date(a.createdAt || Date.now()).toLocaleDateString("en-GB"),
          status:
            statuses.find((x) => x.id === a.id)?.status || a.status || "New",
          id: a.id,
        })),
        ...applications,
      ];
    } catch {
      return applications;
    }
  });
  function update(i, status) {
    const next = list.map((a, j) => (j === i ? { ...a, status } : a));
    setList(next);
    localStorage.setItem(
      "petcare-shelter-application-status",
      JSON.stringify(next.filter((a) => a.id)),
    );
  }
  return (
    <DashboardLayout
      title="Adoption Requests"
      subtitle="Review applications and update their progress for each listed animal."
    >
      <Rows
        items={list}
        headers={["Applicant", "Interested in", "Received", "Status / action"]}
      >
        {(a, i) => (
          <>
            <div>
              <b>{a.name}</b>
              <small>Adoption applicant</small>
            </div>
            <div className="animal-person">
              <img src={petPhotos[a.pet] || petPhotos.Pancho} alt={a.pet} />
              <b>{a.pet}</b>
            </div>
            <span>{a.date}</span>
            <div className="workspace-actions">
              <Status>{a.status}</Status>
              <button
                className="btn btn-small"
                onClick={() => update(i, "Approved")}
              >
                Approve
              </button>
              <button
                className="btn btn-small btn-soft"
                onClick={() => update(i, "In review")}
              >
                Review
              </button>
              <button
                className="btn btn-small btn-danger-soft"
                onClick={() => update(i, "Declined")}
              >
                Decline
              </button>
            </div>
          </>
        )}
      </Rows>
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
  const [version, setVersion] = useState(0);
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
      (a) => a.date === date && !["Declined", "Cancelled"].includes(a.status),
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
          !["Declined", "Cancelled"].includes(a.status),
      )
    ) {
      setNotice(
        "That time was just taken. Please choose another available hour.",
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
      "Appointment request sent. The doctor will confirm, decline or suggest another time.",
    );
    setVersion((v) => v + 1);
  }
  function respond(a, status, extra = {}) {
    const next = all.map((x) =>
      x.id === a.id ? { ...x, ...extra, status } : x,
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
  const { user } = useAuth();
  const [version, setVersion] = useState(0);
  let apps = [],
    statuses = [];
  try {
    apps = JSON.parse(
      localStorage.getItem("petcare-adoption-applications") || "[]",
    );
    statuses = JSON.parse(
      localStorage.getItem("petcare-shelter-application-status") || "[]",
    );
  } catch {}
  const mine = apps
    .filter((a) => a.ownerEmail === user?.email || a.owner === user?.name)
    .map((a) => ({
      ...a,
      currentStatus:
        statuses.find((s) => s.id === a.id)?.status || a.status || "Submitted",
    }));
  return (
    <DashboardLayout
      title="Adoption Requests"
      subtitle="Follow the shelter's review and collection updates."
    >
      <div className="appointment-list">
        {mine.length ? (
          mine.map((a) => (
            <article className="panel adoption-request-card" key={a.id}>
              <img
                src={
                  a.pet?.image ||
                  "https://images.unsplash.com/photo-1552053831-71594a27632d?w=180&q=80"
                }
                alt={a.pet?.name || "Adoptable pet"}
              />
              <div className="appointment-info">
                <b>{a.pet?.name || "Adoption application"}</b>
                <span>
                  Submitted {new Date(a.createdAt).toLocaleDateString("en-GB")}{" "}
                  · Preferred collection {a.collectionDate}
                </span>
                <Status>{a.currentStatus}</Status>
                {a.currentStatus === "Reschedule proposed" && (
                  <button
                    className="btn btn-small"
                    onClick={() => {
                      const next = apps.map((x) =>
                        x.id === a.id ? { ...x, status: "Confirmed" } : x,
                      );
                      localStorage.setItem(
                        "petcare-adoption-applications",
                        JSON.stringify(next),
                      );
                      setVersion((v) => v + 1);
                    }}
                  >
                    Confirm collection update
                  </button>
                )}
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
  const [version, setVersion] = useState(0);
  const [proposed, setProposed] = useState({});
  let saved = [];
  let hours = clinicSlots;
  try {
    saved = JSON.parse(
      localStorage.getItem("petcare-vet-appointments") || "[]",
    );
    hours =
      JSON.parse(localStorage.getItem("petcare-vet-hours") || "null") ||
      clinicSlots;
  } catch {}
  const records = saved;
  function update(id, status, extra = {}) {
    const next = saved.map((a) =>
      a.id === id ? { ...a, ...extra, status } : a,
    );
    localStorage.setItem("petcare-vet-appointments", JSON.stringify(next));
    setVersion((v) => v + 1);
  }
  function toggleHour(h) {
    const next = hours.includes(h)
      ? hours.filter((x) => x !== h)
      : [...hours, h].sort(
          (a, b) => clinicSlots.indexOf(a) - clinicSlots.indexOf(b),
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
  const [inventory, setInventory] = useState(() => {
    try {
      return (
        JSON.parse(localStorage.getItem("petcare-shop-inventory") || "null") ||
        products
      );
    } catch {
      return products;
    }
  });
  const filtered = useMemo(
    () =>
      inventory.filter((p) =>
        p.name.toLowerCase().includes(query.toLowerCase()),
      ),
    [query, inventory],
  );
  function changeStock(item, delta) {
    const next = inventory.map((p) =>
      p.name === item.name ? { ...p, stock: Math.max(0, p.stock + delta) } : p,
    );
    setInventory(next);
    localStorage.setItem("petcare-shop-inventory", JSON.stringify(next));
  }
  return (
    <DashboardLayout
      title="Products & Stock"
      subtitle="Track the catalog, pricing and low stock items at a glance."
    >
      <div className="workspace-toolbar">
        <input
          className="field search"
          placeholder="Search inventory..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="pill">{filtered.length} products</span>
      </div>
      <Rows
        items={filtered}
        headers={[
          "Product",
          "Category",
          "Price",
          "Units in stock",
          "Stock status",
        ]}
      >
        {(p) => (
          <>
            <div>
              <b>{p.name}</b>
            </div>
            <span>{p.category}</span>
            <b>EGP {p.price.toLocaleString("en-EG")}</b>
            <span>{p.stock} units</span>
            <div className="workspace-actions">
              <Status>{p.stock < 10 ? "Low stock" : "In stock"}</Status>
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
            </div>
          </>
        )}
      </Rows>
    </DashboardLayout>
  );
}
export function ShopBestSellersPage() {
  let current = products;
  try {
    current =
      JSON.parse(localStorage.getItem("petcare-shop-inventory") || "null") ||
      products;
  } catch {}
  const sorted = [...current].sort((a, b) => b.sold - a.sold);
  return (
    <DashboardLayout
      title="Best Sellers"
      subtitle="Products ranked by demo units sold, with current inventory beside each item."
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
            <b>{p.sold} units</b>
            <span>EGP {p.price.toLocaleString("en-EG")}</span>
            <Status>{p.stock < 10 ? "Low stock" : "In stock"}</Status>
          </>
        )}
      </Rows>
    </DashboardLayout>
  );
}
export function ProviderBookingsPage() {
  const [version, setVersion] = useState(0);
  const [dates, setDates] = useState({});
  const custom = (() => {
    try {
      return JSON.parse(
        localStorage.getItem("petcare-service-bookings") || "[]",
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
      localStorage.getItem("petcare-service-bookings") || "[]",
    );
    localStorage.setItem(
      "petcare-service-bookings",
      JSON.stringify(
        all.map((a) => (a.id === id ? { ...a, ...extra, status } : a)),
      ),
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
  const [version, setVersion] = useState(0);
  let all = [];
  try {
    all = JSON.parse(localStorage.getItem("petcare-service-bookings") || "[]");
  } catch {}
  const mine = all.filter((a) => a.ownerEmail === user?.email);
  function update(a, status, extra = {}) {
    const next = all.map((x) =>
      x.id === a.id ? { ...x, ...extra, status } : x,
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
