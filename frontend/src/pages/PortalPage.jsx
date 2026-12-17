import { Link } from "react-router-dom";
import { SiteShell } from "../components/layout/SiteShell.jsx";
import {
  PawPrint,
  Stethoscope,
  HeartHandshake,
  Store,
  CalendarDays,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
const portals = [
  {
    role: "Pet Owner",
    desc: "Care for your pets, manage health records, book services and track purchases.",
    Icon: PawPrint,
    color: "bg-green",
  },
  {
    role: "Veterinarian",
    desc: "Manage appointments, patient visits and medical records.",
    Icon: Stethoscope,
    color: "bg-blue",
  },
  {
    role: "Shelter Staff",
    desc: "Manage adoptable animals and adoption applications.",
    Icon: HeartHandshake,
    color: "bg-yellow",
  },
  {
    role: "Pet Shop Owner",
    desc: "Manage marketplace products, stock and customer orders.",
    Icon: Store,
    color: "bg-purple",
  },
  {
    role: "Service Provider",
    desc: "Manage grooming, walking, training and service bookings.",
    Icon: CalendarDays,
    color: "bg-coral",
  },
  {
    role: "Administrator",
    desc: "Access platform management and moderation tools.",
    Icon: ShieldCheck,
    color: "bg-green",
  },
];
export function PortalPage() {
  return (
    <SiteShell>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">WELCOME TO PetCare Hub</span>
          <h1>Choose your workspace</h1>
          <p>
            Every member has a dedicated space. Select your role to sign in or
            create an account.
          </p>
        </div>
      </section>
      <section className="section container">
        <div className="card-grid portal-grid">
          {portals.map(({ role, desc, Icon, color }) => (
            <article className={"color-card portal-card " + color} key={role}>
              <div className="icon-circle">
                <Icon />
              </div>
              <h3>{role}</h3>
              <p>{desc}</p>
              <div className="portal-actions">
                <Link
                  className="btn btn-dark btn-small"
                  to={"/auth/login?role=" + encodeURIComponent(role)}
                >
                  Sign in <ArrowRight size={15} />
                </Link>
                <Link
                  className="portal-register"
                  to={"/auth/register?role=" + encodeURIComponent(role)}
                >
                  Register
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </SiteShell>
  );
}
