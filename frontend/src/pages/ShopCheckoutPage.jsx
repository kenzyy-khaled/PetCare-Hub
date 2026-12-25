import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SiteShell } from "../components/layout/SiteShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { cartApi, formatEnumLabel, ordersApi, paymentsApi } from "../services/api.js";
import { ShieldCheck, Check, CreditCard, AlertCircle } from "lucide-react";

export function ShopCheckoutPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [cart, setCart] = useState({ items: [], totalAmount: 0, itemCount: 0 });
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    address: "",
    city: "Cairo",
    paymentMethod: "MOCK_CARD",
    cardLast4: "4242",
    simulateOutcome: "SUCCESS",
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const loadCart = useCallback(async () => {
    if (!user || user.role !== "Pet Owner") {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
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

  async function submit() {
    setError("");
    if (
      !form.name.trim() ||
      !form.phone.trim() ||
      !form.address.trim() ||
      !form.city.trim()
    ) {
      setError("Please complete all delivery details.");
      return;
    }

    setSubmitting(true);
    let createdOrder = null;
    try {
      const orderRes = await ordersApi.create({
        customerName: form.name,
        phone: form.phone,
        address: form.address,
        city: form.city,
        paymentMethod: form.paymentMethod,
        notes: form.notes,
      });

      createdOrder = orderRes.order;
      let order = createdOrder;
      let payment = null;

      if (
        form.paymentMethod === "MOCK_CARD" ||
        form.paymentMethod === "MOCK_WALLET"
      ) {
        const payRes = await paymentsApi.processMock({
          orderId: order.id,
          method: form.paymentMethod,
          cardLast4:
            form.paymentMethod === "MOCK_CARD" ? form.cardLast4 : undefined,
          simulateOutcome: form.simulateOutcome,
        });
        payment = payRes.payment;
        order = payRes.order;
      }

      setResult({ order, payment });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Checkout failed";
      if (createdOrder) {
        // Order committed and cart cleared; show order with retry option instead of stale cart
        setResult({
          order: createdOrder,
          payment: { status: "FAILED", transactionRef: "PENDING-RETRY" },
        });
      }
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function retryMockPayment() {
    if (!result?.order) return;
    setError("");
    setSubmitting(true);
    try {
      const retryMethod =
        form.paymentMethod === "MOCK_WALLET" ? "MOCK_WALLET" : "MOCK_CARD";
      const payRes = await paymentsApi.processMock({
        orderId: result.order.id,
        method: retryMethod,
        cardLast4: retryMethod === "MOCK_CARD" ? "4242" : undefined,
        simulateOutcome: "SUCCESS",
      });
      setResult({ order: payRes.order, payment: payRes.payment });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Retry failed");
    } finally {
      setSubmitting(false);
    }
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

  if (!loading && !cart.items.length && !result)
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

  const isMockOnline =
    form.paymentMethod === "MOCK_CARD" || form.paymentMethod === "MOCK_WALLET";
  const paymentFailed = result?.payment?.status === "FAILED";

  return (
    <SiteShell>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">PETCARE HUB CHECKOUT</span>
          <h1>
            {result
              ? paymentFailed
                ? "Order placed — Payment declined"
                : "Order confirmed"
              : "Delivery & Mock Payment"}
          </h1>
          <p>
            {result
              ? `Order #${result.order.orderNumber} is saved in PostgreSQL.`
              : "Complete delivery details and choose your payment method."}
          </p>
        </div>
      </section>
      <section className="section container">
        <div className="adoption-layout">
          <main className="panel adoption-form">
            {result ? (
              <div className="success-panel">
                {paymentFailed ? (
                  <AlertCircle size={35} />
                ) : (
                  <Check size={35} />
                )}
                <h2>
                  {paymentFailed
                    ? "Simulated payment was declined"
                    : "Thank you for your order!"}
                </h2>
                <p>
                  <b>Order Number:</b> {result.order.orderNumber} ·{" "}
                  <span className="pill">
                    {formatEnumLabel(result.order.status)}
                  </span>
                </p>
                <p>
                  <b>Total:</b> EGP{" "}
                  {Number(result.order.totalAmount).toLocaleString("en-EG")}
                </p>
                {result.payment && (
                  <p>
                    <b>Mock Payment Ref:</b> {result.payment.transactionRef} ·{" "}
                    <b>Status:</b> {formatEnumLabel(result.payment.status)}
                  </p>
                )}
                {error && <p className="form-error">{error}</p>}
                <div className="flow-actions">
                  {paymentFailed && (
                    <button
                      className="btn btn-dark"
                      disabled={submitting}
                      onClick={retryMockPayment}
                    >
                      {submitting ? "Processing..." : "Retry Mock Payment (Succeed)"}
                    </button>
                  )}
                  <button
                    className="btn btn-soft"
                    onClick={() => navigate("/owner/dashboard")}
                  >
                    Go to my dashboard
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h2>Delivery &amp; payment information</h2>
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
                      value={form.paymentMethod}
                      onChange={(e) =>
                        setForm((v) => ({
                          ...v,
                          paymentMethod: e.target.value,
                        }))
                      }
                    >
                      <option value="MOCK_CARD">
                        Mock Card Payment (Instant test gateway)
                      </option>
                      <option value="MOCK_WALLET">
                        Mock Mobile Wallet (Instant test gateway)
                      </option>
                      <option value="CASH_ON_DELIVERY">Cash on delivery</option>
                      <option value="PAY_AT_PICKUP">Pay at pickup</option>
                    </select>
                  </label>
                  {isMockOnline && (
                    <div className="review-block">
                      <h3>
                        <CreditCard size={16} style={{ verticalAlign: "-2px" }} />{" "}
                        Mock Payment Simulator
                      </h3>
                      <label className="form-label">
                        Test outcome
                        <select
                          className="field"
                          value={form.simulateOutcome}
                          onChange={(e) =>
                            setForm((v) => ({
                              ...v,
                              simulateOutcome: e.target.value,
                              cardLast4:
                                e.target.value === "FAIL" ? "0000" : "4242",
                            }))
                          }
                        >
                          <option value="SUCCESS">
                            Approve mock payment (Card •••• 4242)
                          </option>
                          <option value="FAIL">
                            Simulate declined payment (Card •••• 0000)
                          </option>
                        </select>
                      </label>
                    </div>
                  )}
                </div>
                {error && <p className="form-error">{error}</p>}
                <div className="notice">
                  <ShieldCheck size={18} /> Safe Mock Payment engine: records
                  real orders, decrements inventory atomically, and generates a
                  mock transaction reference without collecting real card data.
                </div>
                <button
                  className="btn btn-dark"
                  disabled={submitting || loading}
                  onClick={submit}
                >
                  {submitting
                    ? "Processing order..."
                    : `Place order · EGP ${Number(cart.totalAmount).toLocaleString("en-EG")}`}
                </button>
              </>
            )}
          </main>
          <aside className="panel adoption-summary">
            <h3>Order summary</h3>
            {cart.items.map((item) => (
              <div className="list-row" key={item.id}>
                <span>
                  {item.product?.name} × {item.quantity}
                </span>
                <b>EGP {Number(item.lineTotal).toLocaleString("en-EG")}</b>
              </div>
            ))}
            <div className="fee-row">
              <b>Total</b>
              <b>EGP {Number(cart.totalAmount).toLocaleString("en-EG")}</b>
            </div>
          </aside>
        </div>
      </section>
    </SiteShell>
  );
}
