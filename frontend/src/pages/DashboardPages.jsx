import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { readOwnerPets } from "./OwnerPetsPage.jsx";
import { useState } from "react";
import { DashboardLayout } from "../components/layout/DashboardLayout.jsx";
import {
  CalendarCheck,
  ClipboardList,
  Users,
  PawPrint,
  Heart,
  FileHeart,
  Syringe,
  CalendarPlus,
  HeartHandshake,
  Package,
  ShoppingBag,
  DollarSign,
  ShieldCheck,
  Activity,
  Stethoscope,
  Scissors,
  Dog,
  Cat,
  Clock,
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
      {items.map(([name, meta, status]) => (
        <div className="list-row" key={name}>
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
  let vetAppts = [],
    serviceBookings = [],
    orders = [];
  try {
    vetAppts = JSON.parse(
      localStorage.getItem("petcare-vet-appointments") || "[]",
    ).filter((a) => a.ownerEmail === user?.email);
    serviceBookings = JSON.parse(
      localStorage.getItem("petcare-service-bookings") || "[]",
    ).filter((a) => a.ownerEmail === user?.email);
    orders = JSON.parse(
      localStorage.getItem("petcare-demo-orders") || "[]",
    ).filter((a) => a.customerEmail === user?.email);
  } catch {}
  const appointmentRows = [
    ...vetAppts.map((a) => [
      `${a.pet} · ${a.reason}`,
      `${a.date} · ${a.time}`,
      a.status,
    ]),
    ...serviceBookings.map((a) => [a.service, `Requested ${a.date}`, a.status]),
  ];
  const orderRows = orders.map((a) => [
    `Order #${a.id}`,
    `${a.items?.map((i) => i.name).join(", ") || "Pet essentials"} · EGP ${a.total}`,
    a.status,
  ]);
  return (
    <DashboardLayout
      title="Pet Owner Dashboard"
      subtitle="Your pets, their care, appointments and shopping — all together."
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
            Icon: CalendarCheck,
            value: String(
              vetAppts.filter(
                (a) => !["Declined", "Cancelled"].includes(a.status),
              ).length,
            ),
            label: "Appointments",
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
          title="Appointments & services"
          items={
            appointmentRows.length
              ? appointmentRows
              : [
                  [
                    "No appointments yet",
                    "Choose an open clinic hour to book a visit",
                    "Ready to book",
                  ],
                ]
          }
        />
        <Rows
          title="Recent purchase history"
          items={
            orderRows.length
              ? orderRows
              : [
                  [
                    "No orders yet",
                    "Your completed checkouts will appear here",
                    "Ready to shop",
                  ],
                ]
          }
        />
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
                <p className="muted">
                  Vet visit history will appear here as you book and complete
                  appointments.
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
          Manage availability & requests →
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
  return (
    <DashboardLayout
      title="Shelter Staff Dashboard"
      subtitle="Manage friendly animals and review adoption applications."
    >
      <Stats
        items={[
          {
            Icon: PawPrint,
            value: "28",
            label: "Animals listed",
            tone: "bg-green",
          },
          {
            Icon: HeartHandshake,
            value: "7",
            label: "New applications",
            tone: "bg-purple",
          },
          {
            Icon: ClipboardList,
            value: "4",
            label: "Ready for review",
            tone: "bg-yellow",
          },
        ]}
      />
      <div className="workspace-shortcuts">
        <Link className="btn btn-small" to="/shelter/animals">
          See animals & interest →
        </Link>
        <Link className="btn btn-small" to="/shelter/applications">
          Review applications →
        </Link>
      </div>
      <div className="split">
        <Rows
          title="Recent adoption applications"
          items={[
            ["Sara Mahmoud", "Interested in Pancho · Today", "New"],
            [
              "Youssef Khaled",
              "Interested in Maple the Rabbit · Yesterday",
              "Review",
            ],
            [
              "Nour Ali",
              "Interested in Coco the Guinea Pig · Yesterday",
              "Approved",
            ],
          ]}
        />
        <Rows
          title="Animal care checks"
          items={[
            ["Maple · Rabbit", "Daily wellness check", "Due"],
            ["Coco · Guinea Pig", "Habitat cleaning", "Complete"],
            ["Sunny · Budgie", "Health observation", "Complete"],
          ]}
        />
      </div>
    </DashboardLayout>
  );
}
export function ShopDashboard() {
  return (
    <DashboardLayout
      title="Pet Shop Dashboard"
      subtitle="Manage products, inventory and customer orders."
    >
      <Stats
        items={[
          {
            Icon: Package,
            value: "58",
            label: "Active products",
            tone: "bg-green",
          },
          {
            Icon: ShoppingBag,
            value: "12",
            label: "New orders",
            tone: "bg-purple",
          },
          {
            Icon: DollarSign,
            value: "EGP 62,000",
            label: "Demo sales this month",
            tone: "bg-yellow",
          },
        ]}
      />
      <div className="workspace-shortcuts">
        <Link className="btn btn-small" to="/shop/products">
          Manage inventory →
        </Link>
        <Link className="btn btn-small" to="/shop/bestsellers">
          See best sellers →
        </Link>
      </div>
      <div className="split">
        <Rows
          title="Recent orders"
          items={[
            ["#PP-1042 · Mariam Ahmed", "Cozy Cloud Bed", "Processing"],
            ["#PP-1041 · Karim Mostafa", "Daily Bites Food", "Ready to ship"],
            ["#PP-1040 · Farida Adel", "Playtime Ball Set", "Delivered"],
          ]}
        />
        <Rows
          title="Inventory alerts"
          items={[
            ["Puppy training treats", "Dog treats · 4 left", "Low stock"],
            ["Feather wand toy", "Cat toys · 7 left", "Low stock"],
            ["Rabbit hay bundle", "Small pet · 18 left", "In stock"],
          ]}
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
export function AdminDashboard() {
  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle="Your private platform administration workspace."
    >
      <Stats
        items={[
          {
            Icon: Users,
            value: "248",
            label: "Registered users",
            tone: "bg-green",
          },
          {
            Icon: PawPrint,
            value: "96",
            label: "Animals listed",
            tone: "bg-purple",
          },
          {
            Icon: Activity,
            value: "32",
            label: "Pending reviews",
            tone: "bg-yellow",
          },
        ]}
      />
      <div className="split">
        <Rows
          title="User management"
          items={[
            ["Pet Owners", "Manage owner accounts and access", "View users"],
            ["Veterinarians", "Review professional profiles", "Review"],
            ["Shelter Staff", "Manage shelter access", "View users"],
            ["Pet Shop Owners", "Manage shop accounts", "View users"],
            ["Service Providers", "Review service profiles", "Review"],
          ]}
        />
        <Rows
          title="Platform moderation"
          items={[
            [
              "Adoption listings",
              "Review submitted animal listings",
              "Pending",
            ],
            ["Service providers", "Verify provider profiles", "Pending"],
            ["Marketplace products", "Review product submissions", "Pending"],
          ]}
        />
      </div>
    </DashboardLayout>
  );
}
