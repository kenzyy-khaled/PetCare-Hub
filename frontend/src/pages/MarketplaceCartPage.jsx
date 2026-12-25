import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SiteShell } from "../components/layout/SiteShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { cartApi } from "../services/api.js";

export function MarketplaceCartPage() {
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [], totalAmount: 0, itemCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const loadCart = useCallback(async () => {
    if (!user || user.role !== "Pet Owner") {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError("");
      const data = await cartApi.get();
      setCart(data.cart || { items: [], totalAmount: 0, itemCount: 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load cart");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  async function updateQty(itemId, nextQty) {
    setError("");
    try {
      const data = await cartApi.updateItem(itemId, nextQty);
      setCart(data.cart);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update quantity");
    }
  }

  async function remove(itemId) {
    setError("");
    try {
      const data = await cartApi.removeItem(itemId);
      setCart(data.cart);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove item");
    }
  }

  function checkout() {
    if (!user || user.role !== "Pet Owner") {
      navigate("/auth/login?role=Pet%20Owner", {
        state: { from: "/marketplace/checkout" },
      });
      return;
    }
    navigate("/marketplace/checkout");
  }

  if (!user || user.role !== "Pet Owner") {
    return (
      <SiteShell>
        <section className="section container">
          <div className="panel">
            <h2>Pet Owner sign-in required</h2>
            <p>Sign in with a Pet Owner account to manage your shopping cart.</p>
            <Link
              className="btn btn-dark"
              to="/auth/login?role=Pet%20Owner"
              state={{ from: "/marketplace/cart" }}
            >
              Sign in as Pet Owner
            </Link>
          </div>
        </section>
      </SiteShell>
    );
  }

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
        {error && <p className="form-error">{error}</p>}
        <div className="cart-layout">
          <main className="panel cart-items">
            {loading ? (
              <div className="empty-note">Loading your cart...</div>
            ) : cart.items.length ? (
              cart.items.map((item) => (
                <article className="cart-item" key={item.id}>
                  <img
                    src={item.product?.imageUrl || "/products/dog-food.svg"}
                    alt={item.product?.name}
                  />
                  <div>
                    <b>{item.product?.name}</b>
                    <small>
                      {item.product?.category} · EGP{" "}
                      {Number(item.unitPrice).toLocaleString("en-EG")} each
                    </small>
                  </div>
                  <div className="workspace-actions">
                    <button
                      className="stock-adjust"
                      aria-label="Decrease quantity"
                      onClick={() => updateQty(item.id, item.quantity - 1)}
                    >
                      −
                    </button>
                    <b>{item.quantity}</b>
                    <button
                      className="stock-adjust"
                      aria-label="Increase quantity"
                      onClick={() => updateQty(item.id, item.quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                  <b>EGP {Number(item.lineTotal).toLocaleString("en-EG")}</b>
                  <button
                    className="btn btn-small btn-soft"
                    onClick={() => remove(item.id)}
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
              <span>Total items</span>
              <b>{cart.itemCount}</b>
            </div>
            <div className="list-row">
              <span>Subtotal</span>
              <b>EGP {Number(cart.totalAmount).toLocaleString("en-EG")}</b>
            </div>
            <div className="list-row">
              <span>Delivery</span>
              <span>Included</span>
            </div>
            <button
              disabled={!cart.items.length}
              className="btn btn-dark cart-checkout"
              onClick={checkout}
            >
              Proceed to checkout →
            </button>
            <p className="muted">
              Supports Cash on Delivery, Pay at Pickup, and Mock Card / Wallet Payment.
            </p>
          </aside>
        </div>
      </section>
    </SiteShell>
  );
}
