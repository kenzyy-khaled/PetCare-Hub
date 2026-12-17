import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SiteShell } from "../components/layout/SiteShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
export function MarketplaceCartPage() {
  const { user } = useAuth();
  const cartKey = user?.email ? `petcare-cart-${user.email}` : "petcare-cart";
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(cartKey) || "[]");
    } catch {
      return [];
    }
  });
  const navigate = useNavigate();
  function remove(i) {
    const next = cart.filter((_, j) => j !== i);
    setCart(next);
    localStorage.setItem(cartKey, JSON.stringify(next));
  }
  function checkout() {
    if (!user || user.role !== "Pet Owner") {
      navigate("/auth/login?role=Pet%20Owner", {
        state: { from: "/marketplace/checkout" },
      });
      return;
    }
    navigate("/marketplace/checkout", { state: { cart } });
  }
  const total = cart.reduce((sum, p) => sum + p.price, 0);
  return (
    <SiteShell>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">YOUR SHOPPING BAG</span>
          <h1>Your cart</h1>
          <p>Review your pet essentials before checkout.</p>
        </div>
      </section>
      <section className="section container">
        <div className="cart-layout">
          <main className="panel cart-items">
            {cart.length ? (
              cart.map((p, i) => (
                <article className="cart-item" key={`${p.name}-${i}`}>
                  <img src={p.image} alt={p.name} />
                  <div>
                    <b>{p.name}</b>
                    <small>{p.category}</small>
                  </div>
                  <b>EGP {p.price.toLocaleString("en-EG")}</b>
                  <button
                    className="btn btn-small btn-soft"
                    onClick={() => remove(i)}
                  >
                    Remove
                  </button>
                </article>
              ))
            ) : (
              <div className="empty-note">
                Your cart is empty.{" "}
                <Link to="/marketplace">
                  <b>Browse the marketplace</b>
                </Link>
              </div>
            )}
            <Link className="btn btn-small cart-continue" to="/marketplace">
              Continue shopping
            </Link>
          </main>
          <aside className="panel cart-summary">
            <h2>Order summary</h2>
            <div className="list-row">
              <span>Items</span>
              <b>{cart.length}</b>
            </div>
            <div className="list-row">
              <span>Subtotal</span>
              <b>EGP {total.toLocaleString("en-EG")}</b>
            </div>
            <div className="list-row">
              <span>Delivery</span>
              <span>Calculated at checkout</span>
            </div>
            <button
              disabled={!cart.length}
              className="btn btn-dark cart-checkout"
              onClick={checkout}
            >
              Proceed to checkout →
            </button>
            <p className="muted">
              Demo checkout only. No real payment is processed.
            </p>
          </aside>
        </div>
      </section>
    </SiteShell>
  );
}
