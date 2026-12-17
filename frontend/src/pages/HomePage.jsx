import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Heart,
  ShieldCheck,
  CalendarCheck,
  ShoppingBasket,
} from "lucide-react";
import { SiteShell } from "../components/layout/SiteShell.jsx";
import { PetCard } from "../components/ui/PetCard.jsx";
import { SectionTitle } from "../components/ui/SectionTitle.jsx";
const pets = [
  {
    name: "Pancho",
    kind: "Dog",
    age: "2 years",
    image:
      "https://images.unsplash.com/photo-1517849845537-4d257902454a?w=700&q=85",
    color: "#79c5d7",
  },
  {
    name: "Ms. Milly",
    kind: "Dog",
    age: "1 year",
    image:
      "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=700&q=85",
    color: "#ffd83e",
  },
  {
    name: "Ringo",
    kind: "Dog",
    age: "1 year",
    image:
      "https://images.unsplash.com/photo-1552053831-71594a27632d?w=700&q=85",
    color: "#a8dc9c",
  },
  {
    name: "Queen Sofia",
    kind: "Cat",
    age: "1 year",
    image:
      "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=700&q=85",
    color: "#83dce5",
  },
];
export function HomePage() {
  const navigate = useNavigate();
  return (
    <SiteShell>
      <section className="hero">
        <div className="container hero-inner">
          <div>
            <span className="eyebrow">A happier, healthier life together</span>
            <h1>Find Your Pawfect Companion Today!</h1>
            <p>
              Browse adoptable friends, book trusted pet care, and find
              everything your best friend needs — all in one happy place.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-dark" to="/adoption">
                Browse Pets <ArrowRight size={17} />
              </Link>
              <Link className="btn" to="/owner/healthcare">
                Explore Pet Care
              </Link>
            </div>
          </div>
          <div className="hero-art">
            <div className="hero-blob" />
            <img
              className="hero-dog"
              src="https://images.unsplash.com/photo-1552053831-71594a27632d?w=900&q=90"
              alt="Happy dog"
            />
            <span className="bubble one">🐾</span>
            <span className="bubble two">🐶</span>
            <span className="bubble three">🐱</span>
          </div>
        </div>
      </section>
      <section className="section container">
        <SectionTitle
          eyebrow="Meet your new best friend"
          title="Adoptable Pets"
          description="A few lovely faces waiting to meet you."
        />
        <div className="pet-grid">
          {pets.map((p) => (
            <PetCard
              key={p.name}
              {...p}
              onClick={() => navigate("/adoption")}
            />
          ))}
        </div>
        <div className="center-action">
          <Link className="btn" to="/adoption">
            See all pets <ArrowRight size={16} />
          </Link>
        </div>
      </section>
      <section className="section soft-section" id="about">
        <div className="container">
          <SectionTitle
            eyebrow="Everything in one place"
            title="Care that makes tails wag"
          />
          <div className="card-grid">
            <Link to="/owner/healthcare" className="color-card bg-green">
              <div className="icon-circle">
                <Heart />
              </div>
              <h3>Pet Healthcare</h3>
              <p>Medical records, vaccinations and vet visits.</p>
            </Link>
            <Link to="/services" className="color-card bg-purple">
              <div className="icon-circle">
                <CalendarCheck />
              </div>
              <h3>Book a Service</h3>
              <p>Grooming, walking and training you can trust.</p>
            </Link>
            <Link to="/adoption" className="color-card bg-yellow">
              <div className="icon-circle">
                <ShieldCheck />
              </div>
              <h3>Pet Adoption</h3>
              <p>Meet pets from shelters and apply to adopt.</p>
            </Link>
            <Link to="/marketplace" className="color-card bg-blue">
              <div className="icon-circle">
                <ShoppingBasket />
              </div>
              <h3>Pet Marketplace</h3>
              <p>Discover food, toys and pet essentials.</p>
            </Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
