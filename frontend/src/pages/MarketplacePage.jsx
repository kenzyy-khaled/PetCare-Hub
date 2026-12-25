import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SiteShell } from "../components/layout/SiteShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { cartApi, marketplaceApi } from "../services/api.js";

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
  const [products, setProducts] = useState([]);
  const [cartCount, setCartCount] = useState(0);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("bestsellers");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const navigate = useNavigate();

  const refreshCart = useCallback(async () => {
    if (!user?.token || user.role !== "Pet Owner") {
      setCartCount(0);
      return;
    }
    try {
      const data = await cartApi.get();
      setCartCount(data.cart?.itemCount || 0);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    async function loadProducts() {
      try {
        setLoading(true);
        setError("");
        const data = await marketplaceApi.listProducts({
          category,
          search: search.trim() || undefined,
          sort,
        });
        if (!cancelled) {
          setProducts(data.products || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load products");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadProducts();
    return () => {
      cancelled = true;
    };
  }, [category, search, sort]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  useEffect(() => {
    const pendingId = sessionStorage.getItem("petcare-pending-product-id");
    if (user?.role === "Pet Owner" && pendingId) {
      sessionStorage.removeItem("petcare-pending-product-id");
      cartApi
        .addItem(Number(pendingId), 1)
        .then((data) => {
          setCartCount(data.cart?.itemCount || 0);
          setNotice("Product added to your cart!");
        })
        .catch(() => {});
    }
  }, [user]);

  async function add(p) {
    setNotice("");
    setError("");
    if (!user || user.role !== "Pet Owner") {
      sessionStorage.setItem("petcare-pending-product-id", String(p.id));
      navigate("/auth/login?role=Pet%20Owner", {
        state: { from: "/marketplace" },
      });
      return;
    }
    try {
      const data = await cartApi.addItem(p.id, 1);
      setCartCount(data.cart?.itemCount || 0);
      setNotice(`Added "${p.name}" to your cart.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add item to cart");
    }
  }

  return (
    <SiteShell>
      <section className="page-hero">
        <div className="container">
          <button
            className="btn btn-dark market-cart-top"
            onClick={() => navigate("/marketplace/cart")}
          >
            🛒 Cart · {cartCount}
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
              {loading
                ? "Loading live catalog from PostgreSQL..."
                : `${products.length} products available from verified pet shops.`}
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
          <select
            className="field filter-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="bestsellers">Best sellers</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
        {notice && <p className="notice">{notice}</p>}
        {error && <p className="form-error">{error}</p>}
        <div className="card-grid product-grid">
          {products.map((p) => (
            <article
              className="panel product-card product-card-clickable"
              key={p.id}
              role="button"
              tabIndex={0}
              onClick={() => setSelected(p)}
              onKeyDown={(e) => {
                if (e.key === "Enter") setSelected(p);
              }}
            >
              <img src={p.imageUrl || "/products/dog-food.svg"} alt={p.name} />
              <div className="product-meta-row">
                <span className="eyebrow">{p.category}</span>
                <span className="pill">
                  {p.stock === 0
                    ? "Out of stock"
                    : p.stock < 10
                      ? `${p.stock} left`
                      : "In stock"}
                </span>
              </div>
              <h3>{p.name}</h3>
              <p className="muted">{p.description}</p>
              <div className="service-bottom">
                <b>EGP {Number(p.price).toLocaleString("en-EG")}</b>
                <button
                  className="btn btn-small"
                  disabled={p.stock <= 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    add(p);
                  }}
                >
                  {p.stock <= 0 ? "Out of stock" : "Add to cart"}
                </button>
              </div>
            </article>
          ))}
        </div>
        {!loading && !products.length && !error && (
          <div className="empty-note">No products match your search yet.</div>
        )}
        {selected && (
          <div className="panel detail-panel product-detail">
            <button
              className="close-button"
              onClick={() => setSelected(null)}
              aria-label="Close"
            >
              ×
            </button>
            <img
              src={selected.imageUrl || "/products/dog-food.svg"}
              alt={selected.name}
            />
            <div>
              <span className="eyebrow">PRODUCT DETAILS</span>
              <h2>{selected.name}</h2>
              <p>{selected.description}</p>
              <p className="muted">
                Shop: <b>{selected.shop?.name || "PetCare Hub Official Shop"}</b>{" "}
                · Stock: <b>{selected.stock} units</b>
              </p>
              <h3>EGP {Number(selected.price).toLocaleString("en-EG")}</h3>
              <button
                className="btn btn-dark"
                disabled={selected.stock <= 0}
                onClick={() => add(selected)}
              >
                {selected.stock <= 0 ? "Out of stock" : "Add to cart"}
              </button>
            </div>
          </div>
        )}
      </section>
    </SiteShell>
  );
}
