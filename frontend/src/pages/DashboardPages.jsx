import { Link } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { readOwnerPets } from "./OwnerPetsPage.jsx";
import { DashboardLayout } from "../components/layout/DashboardLayout.jsx";
import {
  adminApi,
  adoptionApi,
  formatEnumLabel,
  marketplaceApi,
  ordersApi,
  paymentsApi,
  petsApi,
} from "../services/api.js";
import {
  CalendarCheck,
  ClipboardList,
  Users,
  PawPrint,
  HeartHandshake,
  Package,
  ShoppingBag,
  DollarSign,
  Activity,
  Wallet,
} from "lucide-react";

function Stats({ items }) {
  return (
    <div className="stats">
      {items.map(({ Icon, value, label, tone }) => (
        <div className={"stat " + tone} key={label}>
          <Icon />
          <strong>{value}</strong>
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

function Rows({ title, items }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {items.map(([name, meta, status], idx) => (
        <div className="list-row" key={`${name}-${idx}`}>
          <div>
            <b>{name}</b>
            <div className="muted">{meta}</div>
          </div>
          <span className="pill">{status}</span>
        </div>
      ))}
    </section>
  );
}

export function OwnerDashboard() {
  const { user } = useAuth();
  const [pets, setPets] = useState(() => readOwnerPets(user?.email));
  const [orders, setOrders] = useState([]);
  const [adoptionApps, setAdoptionApps] = useState([]);
  const [actionMsg, setActionMsg] = useState("");
  const [error, setError] = useState("");

  const loadLive = useCallback(async () => {
    if (!user?.token) return;
    try {
      const [ordersData, appsData, apiPets] = await Promise.all([
        ordersApi.listMine().catch(() => ({ orders: [] })),
        adoptionApi.listMyApplications().catch(() => ({ applications: [] })),
        petsApi.listMine().catch(() => ({ pets: [] })),
      ]);
      setOrders(ordersData.orders || []);
      setAdoptionApps(appsData.applications || []);
      if (apiPets.pets?.length) {
        setPets(
          apiPets.pets.map((p) => ({
            ...p,
            image:
              p.imageUrl ||
              "https://images.unsplash.com/photo-1552053831-71594a27632d?w=180&q=80",
          }))
        );
      }
    } catch {
      // ignore
    }
  }, [user?.token]);

  useEffect(() => {
    loadLive();
  }, [loadLive]);

  let vetAppts = [],
    serviceBookings = [];
  try {
    vetAppts = JSON.parse(
      localStorage.getItem("petcare-vet-appointments") || "[]"
    ).filter((a) => a.ownerEmail === user?.email);
    serviceBookings = JSON.parse(
      localStorage.getItem("petcare-service-bookings") || "[]"
    ).filter((a) => a.ownerEmail === user?.email);
  } catch {}

  async function handleCancelOrder(orderId) {
    setError("");
    setActionMsg("");
    try {
      await ordersApi.cancel(orderId);
      setActionMsg("Order cancelled and inventory restored.");
      await loadLive();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel order");
    }
  }

  async function handlePayOrder(orderId) {
    setError("");
    setActionMsg("");
    try {
      const res = await paymentsApi.processMock({
        orderId,
        method: "MOCK_CARD",
        cardLast4: "4242",
        simulateOutcome: "SUCCESS",
      });
      setActionMsg(`Mock payment succeeded (Ref: ${res.payment.transactionRef}).`);
      await loadLive();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed");
    }
  }

  const appointmentRows = [
    ...vetAppts.map((a) => [
      `${a.pet} · ${a.reason}`,
      `${a.date} · ${a.time}`,
      a.status,
    ]),
    ...serviceBookings.map((a) => [a.service, `Requested ${a.date}`, a.status]),
    ...adoptionApps.map((a) => [
      `Adoption: ${a.listing?.name || "Companion"}`,
      `Collection ${a.collectionDate}`,
      formatEnumLabel(a.status),
    ]),
  ];

  return (
    <DashboardLayout
      title="Pet Owner Dashboard"
      subtitle="Your pets, adoption requests, appointments and live marketplace orders — all together."
    >
      <Stats
        items={[
          {
            Icon: PawPrint,
            value: String(pets.length),
            label: "My pets",
            tone: "bg-green",
          },
          {
            Icon: HeartHandshake,
            value: String(adoptionApps.length),
            label: "Adoption requests",
            tone: "bg-purple",
          },
          {
            Icon: ShoppingBag,
            value: String(orders.length),
            label: "Orders",
            tone: "bg-yellow",
          },
        ]}
      />
      {actionMsg && <p className="notice">{actionMsg}</p>}
      {error && <p className="form-error">{error}</p>}
      <div className="owner-pet-heading">
        <h2>My pets</h2>
        <Link className="btn btn-small" to="/owner/pets">
          Manage pets →
        </Link>
      </div>
      <div className="owner-pets-grid">
        {pets.map((p) => (
          <article className="panel owner-pet-card" key={p.id}>
            <img src={p.image} alt={p.name} />
            <div>
              <span className="pill">{p.vaccinationStatus}</span>
              <h2>{p.name}</h2>
              <p>
                {p.species} · {p.breed}
              </p>
              <small>
                {p.weight || "Weight not recorded"}
                {p.color ? ` · ${p.color}` : ""}
              </small>
            </div>
          </article>
        ))}
      </div>
      {!pets.length && (
        <div className="panel empty-note owner-empty-pets">
          <h2>Start with your pet’s profile</h2>
          <p>Add a photo, care details, and health notes to start booking.</p>
          <Link className="btn btn-dark" to="/owner/pets">
            Add your first pet →
          </Link>
        </div>
      )}
      <div className="workspace-shortcuts">
        <Link className="btn btn-small" to="/owner/appointments">
          Book a vet appointment →
        </Link>
        <Link className="btn btn-small" to="/owner/adoption-requests">
          Track adoption requests →
        </Link>
        <Link className="btn btn-small" to="/owner/service-bookings">
          My service bookings →
        </Link>
        <Link className="btn btn-small" to="/marketplace/cart">
          Open my cart →
        </Link>
      </div>
      <div className="split">
        <Rows
          title="Appointments & adoption updates"
          items={
            appointmentRows.length
              ? appointmentRows
              : [
                  [
                    "No requests yet",
                    "Book a vet visit or apply for adoption to see updates here",
                    "Ready",
                  ],
                ]
          }
        />
        <section className="panel">
          <h2>Recent purchase history</h2>
          {orders.length ? (
            orders.map((o) => (
              <div className="list-row" key={o.id}>
                <div>
                  <b>{o.orderNumber}</b>
                  <div className="muted">
                    {o.items?.map((i) => `${i.productName} ×${i.quantity}`).join(", ") ||
                      "Pet essentials"}{" "}
                    · EGP {Number(o.totalAmount).toLocaleString("en-EG")}
                  </div>
                </div>
                <div className="workspace-actions">
                  <span className="pill">{formatEnumLabel(o.status)}</span>
                  {o.status === "PENDING" && (
                    <>
                      <button
                        className="btn btn-small"
                        onClick={() => handlePayOrder(o.id)}
                      >
                        Pay now
                      </button>
                      <button
                        className="btn btn-small btn-soft"
                        onClick={() => handleCancelOrder(o.id)}
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="list-row">
              <div>
                <b>No orders yet</b>
                <div className="muted">
                  Your completed checkouts will appear here
                </div>
              </div>
              <span className="pill">Ready to shop</span>
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}

export function HealthcarePage() {
  const { user } = useAuth();
  const pets = readOwnerPets(user?.email);
  return (
    <DashboardLayout
      title="Pet Healthcare"
      subtitle="Your pets' profiles, care needs and veterinary visit history."
    >
      <div className="workspace-shortcuts">
        <Link className="btn btn-small" to="/owner/pets">
          Manage pet profiles →
        </Link>
        <Link className="btn btn-small" to="/owner/appointments">
          Book a vet appointment →
        </Link>
      </div>
      {pets.length ? (
        <div className="health-pet-list">
          {pets.map((p) => (
            <article className="panel health-pet-card" key={p.id}>
              <img src={p.image} alt={p.name} />
              <div>
                <span className="eyebrow">
                  {p.species} · {p.breed}
                </span>
                <h2>{p.name}</h2>
                <p>
                  <b>Vaccination:</b> {p.vaccinationStatus}
                </p>
                <p>
                  <b>Allergies:</b> {p.allergies || "None recorded"}
                </p>
                <p>
                  <b>Medical notes:</b>{" "}
                  {p.medicalNotes || "No conditions recorded"}
                </p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="panel empty-note">
          <h2>No pet profiles yet</h2>
          <p>
            Add your pets first, then keep their care details together here.
          </p>
          <Link className="btn btn-dark" to="/owner/pets">
            Add a pet →
          </Link>
        </div>
      )}
    </DashboardLayout>
  );
}

export function VetDashboard() {
  return (
    <DashboardLayout
      title="Doctor Dashboard"
      subtitle="Your private veterinary workspace and patient care overview."
    >
      <Stats
        items={[
          {
            Icon: CalendarCheck,
            value: "8",
            label: "Today's appointments",
            tone: "bg-green",
          },
          {
            Icon: Users,
            value: "24",
            label: "Active patients",
            tone: "bg-purple",
          },
          {
            Icon: ClipboardList,
            value: "5",
            label: "Records to complete",
            tone: "bg-yellow",
          },
        ]}
      />
      <div className="workspace-shortcuts">
        <Link className="btn btn-small" to="/veterinarian/appointments">
          Manage availability &amp; requests →
        </Link>
        <Link className="btn btn-small" to="/veterinarian/patients">
          Open patient histories →
        </Link>
      </div>
      <div className="split">
        <Rows
          title="Today's appointments"
          items={[
            [
              "09:00 AM · Buddy",
              "Mariam Ahmed · Routine check-up",
              "Confirmed",
            ],
            ["10:30 AM · Milo", "Omar Hassan · Vaccination", "Confirmed"],
            [
              "12:00 PM · Luna",
              "Mariam Ahmed · Dental consultation",
              "Waiting",
            ],
          ]}
        />
        <Rows
          title="Recent patient records"
          items={[
            ["Buddy Wilson", "Wellness exam · 12 Oct 2026", "Updated"],
            ["Luna Wilson", "Dental check-up · 03 Sep 2026", "Updated"],
            ["Milo Brown", "Vaccination · 28 Aug 2026", "Review"],
          ]}
        />
      </div>
    </DashboardLayout>
  );
}

export function ShelterDashboard() {
  const [listings, setListings] = useState([]);
  const [applications, setApplications] = useState([]);

  useEffect(() => {
    Promise.all([
      adoptionApi.listListings({ includeAll: true }).catch(() => ({ listings: [] })),
      adoptionApi.listAllApplications().catch(() => ({ applications: [] })),
    ]).then(([lData, aData]) => {
      setListings(lData.listings || []);
      setApplications(aData.applications || []);
    });
  }, []);

  const pendingApps = applications.filter((a) =>
    ["SUBMITTED", "IN_REVIEW"].includes(a.status)
  );
  const availableListings = listings.filter((l) => l.status === "AVAILABLE");

  return (
    <DashboardLayout
      title="Shelter Staff Dashboard"
      subtitle="Manage adoptable animals and review incoming adoption applications live."
    >
      <Stats
        items={[
          {
            Icon: PawPrint,
            value: String(listings.length),
            label: "Animals listed",
            tone: "bg-green",
          },
          {
            Icon: HeartHandshake,
            value: String(applications.length),
            label: "Total applications",
            tone: "bg-purple",
          },
          {
            Icon: ClipboardList,
            value: String(pendingApps.length),
            label: "Awaiting review",
            tone: "bg-yellow",
          },
        ]}
      />
      <div className="workspace-shortcuts">
        <Link className="btn btn-small" to="/shelter/animals">
          Manage adoption listings →
        </Link>
        <Link className="btn btn-small" to="/shelter/applications">
          Review applications →
        </Link>
      </div>
      <div className="split">
        <Rows
          title="Recent adoption applications"
          items={
            applications.length
              ? applications.slice(0, 6).map((a) => [
                  a.fullName,
                  `Interested in ${a.listing?.name || "Animal"} · Collection ${a.collectionDate}`,
                  formatEnumLabel(a.status),
                ])
              : [["No applications yet", "Submitted requests appear here live", "Waiting"]]
          }
        />
        <Rows
          title="Available animals overview"
          items={
            availableListings.length
              ? availableListings.slice(0, 6).map((l) => [
                  `${l.name} · ${l.species}`,
                  `${l.breed} · ${l.healthStatus}`,
                  `${l.applicationsCount || 0} requests`,
                ])
              : [["No available animals", "Add an adoption listing to get started", "Empty"]]
          }
        />
      </div>
    </DashboardLayout>
  );
}

export function ShopDashboard() {
  const [inventory, setInventory] = useState({ products: [], lowStockCount: 0 });
  const [ordersData, setOrdersData] = useState({ orders: [], totalRevenue: 0 });
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");

  const loadShop = useCallback(async () => {
    const [inv, ord] = await Promise.all([
      marketplaceApi.getShopInventory().catch(() => ({ products: [], lowStockCount: 0 })),
      ordersApi.listShopIncoming().catch(() => ({ orders: [], totalRevenue: 0 })),
    ]);
    setInventory(inv);
    setOrdersData(ord);
  }, []);

  useEffect(() => {
    loadShop();
  }, [loadShop]);

  async function changeOrderStatus(orderId, status) {
    setError("");
    setStatusMsg("");
    try {
      await ordersApi.updateStatus(orderId, status);
      setStatusMsg(`Order status updated to ${formatEnumLabel(status)}.`);
      await loadShop();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update order");
    }
  }

  const lowStockItems = (inventory.products || []).filter((p) => p.stock < 10);

  return (
    <DashboardLayout
      title="Pet Shop Dashboard"
      subtitle="Manage products, inventory alerts and live customer orders."
    >
      <Stats
        items={[
          {
            Icon: Package,
            value: String((inventory.products || []).length),
            label: "Active products",
            tone: "bg-green",
          },
          {
            Icon: ShoppingBag,
            value: String((ordersData.orders || []).length),
            label: "Customer orders",
            tone: "bg-purple",
          },
          {
            Icon: DollarSign,
            value: `EGP ${Number(ordersData.totalRevenue || 0).toLocaleString("en-EG")}`,
            label: "Live shop revenue",
            tone: "bg-yellow",
          },
        ]}
      />
      {statusMsg && <p className="notice">{statusMsg}</p>}
      {error && <p className="form-error">{error}</p>}
      <div className="workspace-shortcuts">
        <Link className="btn btn-small" to="/shop/products">
          Manage products &amp; stock →
        </Link>
        <Link className="btn btn-small" to="/shop/bestsellers">
          See best sellers →
        </Link>
      </div>
      <div className="split">
        <section className="panel">
          <h2>Incoming customer orders</h2>
          {(ordersData.orders || []).length ? (
            ordersData.orders.slice(0, 8).map((o) => (
              <div className="list-row" key={o.id}>
                <div>
                  <b>
                    {o.orderNumber} · {o.customerName}
                  </b>
                  <div className="muted">
                    {o.items?.map((i) => `${i.productName} ×${i.quantity}`).join(", ")}{" "}
                    · EGP {Number(o.totalAmount).toLocaleString("en-EG")}
                  </div>
                </div>
                <div className="workspace-actions">
                  <span className="pill">{formatEnumLabel(o.status)}</span>
                  {o.status !== "CANCELLED" && o.status !== "DELIVERED" && (
                    <select
                      className="field compact-select"
                      value={o.status}
                      onChange={(e) => changeOrderStatus(o.id, e.target.value)}
                    >
                      <option value={o.status} disabled>
                        Update status...
                      </option>
                      <option value="PROCESSING">Processing</option>
                      <option value="READY_TO_SHIP">Ready to ship</option>
                      <option value="SHIPPED">Shipped</option>
                      <option value="DELIVERED">Delivered</option>
                      <option value="CANCELLED">Cancel</option>
                    </select>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="list-row">
              <div>
                <b>No orders yet</b>
                <div className="muted">
                  Orders placed by pet owners in the marketplace appear here
                </div>
              </div>
              <span className="pill">Live</span>
            </div>
          )}
        </section>
        <Rows
          title="Inventory alerts (< 10 units)"
          items={
            lowStockItems.length
              ? lowStockItems.map((p) => [
                  p.name,
                  `${p.category} · ${p.stock} left`,
                  p.stock === 0 ? "Out of stock" : "Low stock",
                ])
              : [["All stocked!", "Every product has 10 or more units", "Healthy"]]
          }
        />
      </div>
    </DashboardLayout>
  );
}

export function ProviderDashboard() {
  return (
    <DashboardLayout
      title="Service Provider Dashboard"
      subtitle="Your bookings, services and customer schedule."
    >
      <Stats
        items={[
          {
            Icon: CalendarCheck,
            value: "9",
            label: "Upcoming bookings",
            tone: "bg-green",
          },
          { Icon: Users, value: "16", label: "Pet parents", tone: "bg-purple" },
          {
            Icon: Wallet,
            value: "EGP 23,000",
            label: "Demo earnings",
            tone: "bg-yellow",
          },
        ]}
      />
      <div className="workspace-shortcuts">
        <Link className="btn btn-small" to="/provider/bookings">
          Manage bookings →
        </Link>
        <Link className="btn btn-small" to="/provider/services">
          Manage services →
        </Link>
      </div>
      <div className="split">
        <Rows
          title="Today's bookings"
          items={[
            ["Grooming · Luna", "Mariam Ahmed · 11:00 AM", "Confirmed"],
            ["Dog walking · Max", "Sara Mahmoud · 2:00 PM", "Confirmed"],
            ["Training · Teddy", "Youssef Khaled · 4:30 PM", "Pending"],
          ]}
        />
        <Rows
          title="My services"
          items={[
            ["Pet grooming", "Bath, brushing and trimming", "Active"],
            ["Dog walking", "Daily walks and exercise", "Active"],
            [
              "Basic obedience training",
              "Positive reinforcement sessions",
              "Active",
            ],
          ]}
        />
      </div>
    </DashboardLayout>
  );
}

const ADMIN_ROLE_OPTIONS = [
  "PET_OWNER",
  "VETERINARIAN",
  "SHELTER_STAFF",
  "PET_SHOP_OWNER",
  "SERVICE_PROVIDER",
  "ADMINISTRATOR",
];

export function AdminDashboard() {
  const { user: currentAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [moderation, setModeration] = useState({ listings: [], products: [], orders: [] });
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [broadcast, setBroadcast] = useState({
    role: "PET_OWNER",
    title: "",
    message: "",
  });
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const loadAdminData = useCallback(async () => {
    try {
      const [ov, usr, mod] = await Promise.all([
        adminApi.getOverview(),
        adminApi.listUsers({
          role: roleFilter,
          search: userSearch.trim() || undefined,
        }),
        adminApi.getModeration(),
      ]);
      setStats(ov.stats);
      setUsers(usr.users || []);
      setModeration(mod);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load admin data");
    }
  }, [roleFilter, userSearch]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  async function toggleStatus(target) {
    setError("");
    setFeedback("");
    const nextStatus = target.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    try {
      await adminApi.updateUserStatus(target.id, nextStatus);
      setFeedback(`Updated ${target.name} to ${nextStatus}.`);
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status");
    }
  }

  async function changeRole(target, nextRole) {
    setError("");
    setFeedback("");
    try {
      await adminApi.updateUserRole(target.id, nextRole);
      setFeedback(`Updated ${target.name}'s role to ${formatEnumLabel(nextRole)}.`);
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update role");
    }
  }

  async function moderateListing(id, status) {
    setError("");
    setFeedback("");
    try {
      await adminApi.moderateListing(id, status);
      setFeedback(`Listing #${id} updated to ${status}.`);
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Moderation failed");
    }
  }

  async function moderateProduct(id, isApproved) {
    setError("");
    setFeedback("");
    try {
      await adminApi.moderateProduct(id, isApproved);
      setFeedback(
        `Product #${id} ${isApproved ? "approved for marketplace" : "hidden"}.`
      );
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Moderation failed");
    }
  }

  async function sendBroadcast(e) {
    e.preventDefault();
    setError("");
    setFeedback("");
    try {
      const res = await adminApi.broadcastNotification({
        role: broadcast.role === "ALL" ? undefined : broadcast.role,
        title: broadcast.title,
        message: broadcast.message,
      });
      setBroadcast({ role: "PET_OWNER", title: "", message: "" });
      setFeedback(`Broadcast sent to ${res.sentCount} user(s).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Broadcast failed");
    }
  }

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle="Live platform overview, user & role control, moderation, and system broadcasts."
    >
      <Stats
        items={[
          {
            Icon: Users,
            value: String(stats?.totalUsers ?? "..."),
            label: "Registered users",
            tone: "bg-green",
          },
          {
            Icon: PawPrint,
            value: String(stats?.adoptionListings ?? "..."),
            label: "Adoption listings",
            tone: "bg-purple",
          },
          {
            Icon: Activity,
            value: String(stats?.totalOrders ?? "..."),
            label: `Orders · EGP ${Number(stats?.totalRevenue || 0).toLocaleString("en-EG")}`,
            tone: "bg-yellow",
          },
        ]}
      />
      {feedback && <p className="notice">{feedback}</p>}
      {error && <p className="form-error">{error}</p>}

      <section className="panel" style={{ marginBottom: "22px" }}>
        <div className="workspace-toolbar">
          <h2>User &amp; Role Management ({users.length})</h2>
          <div className="workspace-actions">
            <input
              className="field search"
              placeholder="Search users by name or email..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
            <select
              className="field filter-select"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="ALL">All roles</option>
              {ADMIN_ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {formatEnumLabel(r)}
                </option>
              ))}
            </select>
          </div>
        </div>
        {users.map((u) => {
          const isSelf = u.id === currentAdmin?.id;
          return (
            <div className="list-row" key={u.id}>
              <div>
                <b>
                  {u.name} {isSelf ? "(You)" : ""}
                </b>
                <div className="muted">
                  {u.email} · {formatEnumLabel(u.role)}
                </div>
              </div>
              <div className="workspace-actions">
                <span className="pill">{formatEnumLabel(u.status)}</span>
                <select
                  className="field compact-select"
                  value={u.role}
                  disabled={isSelf}
                  onChange={(e) => changeRole(u, e.target.value)}
                >
                  {ADMIN_ROLE_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {formatEnumLabel(r)}
                    </option>
                  ))}
                </select>
                <button
                  className={
                    u.status === "ACTIVE"
                      ? "btn btn-small btn-danger-soft"
                      : "btn btn-small"
                  }
                  disabled={isSelf}
                  onClick={() => toggleStatus(u)}
                >
                  {u.status === "ACTIVE" ? "Suspend" : "Activate"}
                </button>
              </div>
            </div>
          );
        })}
      </section>

      <div className="split">
        <section className="panel">
          <h2>Adoption Listings Moderation</h2>
          {moderation.listings.slice(0, 8).map((l) => (
            <div className="list-row" key={l.id}>
              <div>
                <b>{l.name}</b>
                <div className="muted">
                  {l.species} · {l.breed}
                </div>
              </div>
              <div className="workspace-actions">
                <span className="pill">{formatEnumLabel(l.status)}</span>
                {l.status !== "AVAILABLE" && l.status !== "ADOPTED" && (
                  <button
                    className="btn btn-small"
                    onClick={() => moderateListing(l.id, "AVAILABLE")}
                  >
                    Approve
                  </button>
                )}
                {l.status === "AVAILABLE" && (
                  <button
                    className="btn btn-small btn-danger-soft"
                    onClick={() => moderateListing(l.id, "REJECTED")}
                  >
                    Hide
                  </button>
                )}
              </div>
            </div>
          ))}
        </section>

        <section className="panel">
          <h2>Marketplace Products Moderation</h2>
          {moderation.products.slice(0, 8).map((p) => (
            <div className="list-row" key={p.id}>
              <div>
                <b>{p.name}</b>
                <div className="muted">
                  {p.category} · EGP {Number(p.price).toLocaleString("en-EG")} ·{" "}
                  {p.stock} in stock
                </div>
              </div>
              <div className="workspace-actions">
                <span className="pill">
                  {p.isApproved ? "Approved" : "Hidden"}
                </span>
                <button
                  className={
                    p.isApproved
                      ? "btn btn-small btn-danger-soft"
                      : "btn btn-small"
                  }
                  onClick={() => moderateProduct(p.id, !p.isApproved)}
                >
                  {p.isApproved ? "Hide" : "Approve"}
                </button>
              </div>
            </div>
          ))}
        </section>
      </div>

      <section className="panel" style={{ marginTop: "22px" }}>
        <h2>Send System Announcement (Notifications)</h2>
        <form className="inline-panel-form" onSubmit={sendBroadcast}>
          <select
            className="field"
            value={broadcast.role}
            onChange={(e) =>
              setBroadcast((b) => ({ ...b, role: e.target.value }))
            }
          >
            <option value="ALL">All users</option>
            {ADMIN_ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {formatEnumLabel(r)}
              </option>
            ))}
          </select>
          <input
            className="field"
            required
            placeholder="Announcement title..."
            value={broadcast.title}
            onChange={(e) =>
              setBroadcast((b) => ({ ...b, title: e.target.value }))
            }
          />
          <input
            className="field"
            required
            placeholder="Message body..."
            value={broadcast.message}
            onChange={(e) =>
              setBroadcast((b) => ({ ...b, message: e.target.value }))
            }
          />
          <button className="btn btn-dark" type="submit">
            Send notice
          </button>
        </form>
      </section>
    </DashboardLayout>
  );
}
