import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SiteShell } from "../components/layout/SiteShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
const products = [
  {
    name: "Cozy Cloud Pet Bed",
    category: "Dogs & Cats",
    price: 1250,
    image: "/products/cozy-bed.svg",
    desc: "Soft washable bed for a cozy nap.",
  },
  {
    name: "Daily Bites Dry Food",
    category: "Dogs",
    price: 680,
    image: "/products/dog-food.svg",
    desc: "Everyday balanced nutrition.",
  },
  {
    name: "Playtime Ball Set",
    category: "Dogs",
    price: 320,
    image: "/products/ball-set.svg",
    desc: "Colorful fetch toys for active pups.",
  },
  {
    name: "Pawfect Travel Kit",
    category: "Dogs & Cats",
    price: 890,
    image: "/products/travel-kit.svg",
    desc: "Travel essentials for little adventures.",
  },
  {
    name: "Feather Wand Toy",
    category: "Cats",
    price: 180,
    image: "/products/feather-wand.svg",
    desc: "Interactive play for curious cats.",
  },
  {
    name: "Scratching Lounge",
    category: "Cats",
    price: 990,
    image: "/products/scratching-lounge.svg",
    desc: "A comfy place to scratch and snooze.",
  },
  {
    name: "Kitten Starter Food",
    category: "Cats",
    price: 420,
    image: "/products/kitten-food.svg",
    desc: "A tasty everyday kitten meal.",
  },
  {
    name: "Adjustable Cat Collar",
    category: "Cats",
    price: 150,
    image: "/products/cat-collar.svg",
    desc: "Lightweight collar with a safety clasp.",
  },
  {
    name: "Rabbit Hay Bundle",
    category: "Rabbits",
    price: 260,
    image: "/products/rabbit-hay.svg",
    desc: "Fresh hay for daily feeding.",
  },
  {
    name: "Bunny Hideout House",
    category: "Rabbits",
    price: 590,
    image: "/products/bunny-house.svg",
    desc: "A quiet hideaway for small pets.",
  },
  {
    name: "Guinea Pig Cozy Tunnel",
    category: "Small Pets",
    price: 350,
    image: "/products/guinea-tunnel.svg",
    desc: "Soft tunnel for exploring and resting.",
  },
  {
    name: "Small Pet Care Pack",
    category: "Small Pets",
    price: 390,
    image: "/products/small-care-pack.svg",
    desc: "Everyday habitat care essentials.",
  },
  {
    name: "Budgie Perch Set",
    category: "Birds",
    price: 240,
    image: "/products/budgie-perch.svg",
    desc: "Natural perches for happy feet.",
  },
  {
    name: "Bird Seed Mix",
    category: "Birds",
    price: 190,
    image: "/products/bird-seed.svg",
    desc: "A seed blend for pet birds.",
  },
  {
    name: "Pet Grooming Brush",
    category: "Dogs & Cats",
    price: 275,
    image: "/products/groom-brush.svg",
    desc: "Gentle brushing for a healthy coat.",
  },
  {
    name: "Stainless Food Bowl",
    category: "Dogs & Cats",
    price: 210,
    image: "/products/food-bowl.svg",
    desc: "Easy-clean everyday feeding bowl.",
  },
];
const categories = [
  "All",
  "Dogs",
  "Cats",
  "Rabbits",
  "Small Pets",
  "Birds",
  "Dogs & Cats",
];
export function MarketplacePage() {
  const { user } = useAuth();
  const cartKey = user?.email ? `petcare-cart-${user.email}` : "petcare-cart";
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(cartKey) || "[]");
    } catch {
      return [];
    }
  });
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const navigate = useNavigate();
  useEffect(() => {
    localStorage.setItem(cartKey, JSON.stringify(cart));
  }, [cart, cartKey]);
  useEffect(() => {
    const pending = sessionStorage.getItem("petcare-pending-product");
    if (user?.role === "Pet Owner" && pending) {
      try {
        const p = JSON.parse(pending);
        setCart((c) => [...c, p]);
        sessionStorage.removeItem("petcare-pending-product");
      } catch {
        sessionStorage.removeItem("petcare-pending-product");
      }
    }
  }, [user]);
  const filtered = products.filter(
    (p) =>
      (category === "All" || p.category === category) &&
      p.name.toLowerCase().includes(search.toLowerCase()),
  );
  function add(p) {
    if (!user) {
      sessionStorage.setItem("petcare-pending-product", JSON.stringify(p));
      navigate("/auth/login?role=Pet%20Owner", {
        state: { from: "/marketplace" },
      });
      return;
    }
    if (user.role !== "Pet Owner") {
      sessionStorage.setItem("petcare-pending-product", JSON.stringify(p));
      navigate("/auth/login?role=Pet%20Owner", {
        state: { from: "/marketplace" },
      });
      return;
    }
    setCart((c) => [...c, p]);
  }
  return (
    <SiteShell>
      <section className="page-hero">
        <div className="container">
          <button
            className="btn btn-dark market-cart-top"
            onClick={() => navigate("/marketplace/cart")}
          >
            🛒 Cart · {cart.length}
            <span> →</span>
          </button>
          <span className="eyebrow">LITTLE TREATS, BIG TAIL WAGS</span>
          <h1>The Pet Marketplace</h1>
          <p>
            Thoughtful essentials for dogs, cats, rabbits, birds and other small
            companions.
          </p>
        </div>
      </section>
      <section className="section container">
        <div className="section-head">
          <div>
            <span className="eyebrow">SHOP THE GOOD STUFF</span>
            <h2>Pet parent favorites</h2>
            <p className="section-sub">
              {products.length} demo products across every kind of companion.
            </p>
          </div>
        </div>
        <div className="toolbar">
          <input
            className="field search"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="field filter-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="card-grid product-grid">
          {filtered.map((p, i) => (
            <article
              className="panel product-card product-card-clickable"
              key={p.name}
              role="button"
              tabIndex={0}
              onClick={() => setSelected(p)}
              onKeyDown={(e) => {
                if (e.key === "Enter") setSelected(p);
              }}
            >
              <img src={p.image} alt={p.name} />
              <span className="eyebrow">{p.category}</span>
              <h3>{p.name}</h3>
              <p className="muted">{p.desc}</p>
              <div className="service-bottom">
                <b>EGP {p.price.toLocaleString("en-EG")}</b>
                <button
                  className="btn btn-small"
                  onClick={(e) => {
                    e.stopPropagation();
                    add(p);
                  }}
                >
                  Add to cart
                </button>
              </div>
            </article>
          ))}
        </div>
        {selected && (
          <div className="panel detail-panel product-detail">
            <button
              className="close-button"
              onClick={() => setSelected(null)}
              aria-label="Close"
            >
              ×
            </button>
            <img src={selected.image} alt={selected.name} />
            <div>
              <span className="eyebrow">PRODUCT DETAILS</span>
              <h2>{selected.name}</h2>
              <p>{selected.desc}</p>
              <h3>EGP {selected.price.toLocaleString("en-EG")}</h3>
              <button className="btn btn-dark" onClick={() => add(selected)}>
                Add to cart
              </button>
            </div>
          </div>
        )}
      </section>
    </SiteShell>
  );
}
