import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { SiteShell } from "../components/layout/SiteShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { ShieldCheck, Check } from "lucide-react";
export function ShopCheckoutPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const cartKey = user?.email ? `petcare-cart-${user.email}` : "petcare-cart";
  const cart =
    location.state?.cart ||
    (() => {
      try {
        return JSON.parse(localStorage.getItem(cartKey) || "[]");
      } catch {
        return [];
      }
    })();
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: "",
    address: "",
    city: "",
    payment: "Cash on delivery",
  });
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const total = cart.reduce((s, p) => s + p.price, 0);
  function submit() {
    if (
      !form.name.trim() ||
      !form.phone.trim() ||
      !form.address.trim() ||
      !form.city.trim()
    ) {
      setError("Please complete all delivery details.");
      return;
    }
    const record = {
      id: "PP-" + Date.now().toString().slice(-7),
      customerEmail: user.email,
      items: cart,
      ...form,
      total,
      status: "Demo order placed",
      createdAt: new Date().toISOString(),
    };
    const orders = JSON.parse(
      localStorage.getItem("petcare-demo-orders") || "[]",
    );
    localStorage.setItem(
      "petcare-demo-orders",
      JSON.stringify([record, ...orders]),
    );
    localStorage.setItem(cartKey, "[]");
    setDone(true);
  }
  if (!user || user.role !== "Pet Owner")
    return (
      <SiteShell>
        <section className="section container">
          <div className="panel">
            <h2>Pet Owner sign-in required</h2>
            <Link
              className="btn btn-dark"
              to="/auth/login?role=Pet%20Owner"
              state={{ from: "/marketplace/checkout" }}
            >
              Sign in as Pet Owner
            </Link>
          </div>
        </section>
      </SiteShell>
    );
  if (!cart.length && !done)
    return (
      <SiteShell>
        <section className="section container">
          <div className="panel">
            <h2>Your cart is empty</h2>
            <Link className="btn btn-dark" to="/marketplace">
              Back to marketplace
            </Link>
          </div>
        </section>
      </SiteShell>
    );
  return (
    <SiteShell>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">PETCARE HUB CHECKOUT</span>
          <h1>{done ? "Order confirmed" : "Delivery & payment"}</h1>
          <p>
            {done
              ? "Your demo order has been saved."
              : "A few details and your pet essentials are on their way."}
          </p>
        </div>
      </section>
      <section className="section container">
        <div className="adoption-layout">
          <main className="panel adoption-form">
            {done ? (
              <div className="success-panel">
                <Check size={35} />
                <h2>Thank you for your order!</h2>
                <p>
                  Your demo order was saved locally. No real payment or delivery
                  request was made.
                </p>
                <button
                  className="btn btn-dark"
                  onClick={() => navigate("/owner/dashboard")}
                >
                  Go to my dashboard
                </button>
              </div>
            ) : (
              <>
                <h2>Delivery information</h2>
                <div className="form-stack">
                  {[
                    ["name", "Full name"],
                    ["phone", "Phone number"],
                    ["address", "Delivery address"],
                    ["city", "City"],
                  ].map(([k, label]) => (
                    <label className="form-label" key={k}>
                      {label}
                      <input
                        className="field"
                        value={form[k]}
                        onChange={(e) =>
                          setForm((v) => ({ ...v, [k]: e.target.value }))
                        }
                      />
                    </label>
                  ))}
                  <label className="form-label">
                    Payment method
                    <select
                      className="field"
                      value={form.payment}
                      onChange={(e) =>
                        setForm((v) => ({ ...v, payment: e.target.value }))
                      }
                    >
                      <option>Cash on delivery</option>
                      <option>Pay at pickup</option>
                    </select>
                  </label>
                </div>
                {error && <p className="form-error">{error}</p>}
                <div className="notice">
                  <ShieldCheck size={18} /> Frontend demo checkout. No card
                  details are requested and no real payment is processed.
                </div>
                <button className="btn btn-dark" onClick={submit}>
                  Place demo order · EGP {total.toLocaleString("en-EG")}
                </button>
              </>
            )}
          </main>
          <aside className="panel adoption-summary">
            <h3>Order summary</h3>
            {cart.map((p, i) => (
              <div className="list-row" key={i}>
                <span>{p.name}</span>
                <b>EGP {p.price.toLocaleString("en-EG")}</b>
              </div>
            ))}
            <div className="fee-row">
              <b>Total</b>
              <b>EGP {total.toLocaleString("en-EG")}</b>
            </div>
          </aside>
        </div>
      </section>
    </SiteShell>
  );
}
