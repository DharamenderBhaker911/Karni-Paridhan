/**
 * TrackOrderPage — Karni Paridhan
 * Real-Time Live Order Tracking Lookup by Order ID, Tracking AWB, or Mobile Number
 */
import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import api from "../services/api";
import Header from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import CartDrawer from "../components/store/CartDrawer";
import { formatPrice } from "../utils/format";

const STATUS_STEPS = ["pending", "confirmed", "shipped", "delivered"];

const STATUS_CONFIG = {
  pending:          { label: "Order Placed",      icon: "📋", color: "#f59e0b" },
  confirmed:        { label: "Confirmed / Ready", icon: "✅", color: "#8b5cf6" },
  processing:       { label: "Tailoring / Prep",  icon: "🧵", color: "#6366f1" },
  shipped:          { label: "Shipped",           icon: "🚚", color: "#3b82f6" },
  out_for_delivery: { label: "Out for Delivery",  icon: "🛵", color: "#06b6d4" },
  delivered:        { label: "Delivered",         icon: "📦", color: "#10b981" },
  cancelled:        { label: "Cancelled",         icon: "❌", color: "#ef4444" },
};

export default function TrackOrderPage() {
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleTrack(e) {
    e.preventDefault();
    if (!search.trim()) return;

    setLoading(true);
    setOrder(null);
    setErrorMsg("");

    try {
      const res = await api.get(`/orders/track/${encodeURIComponent(search.trim())}`);
      if (res.data) {
        setOrder(res.data);
      }
    } catch (err) {
      // Fallback: check localStorage
      try {
        const saved = localStorage.getItem("karni_orders");
        const orders = saved ? JSON.parse(saved) : [];
        const q = search.trim().toUpperCase();
        const found = orders.find(
          (o) =>
            (o.order_id && o.order_id.toUpperCase() === q) ||
            (o.tracking_number && o.tracking_number.toUpperCase() === q) ||
            (o.customer_phone && o.customer_phone === search.trim())
        );
        if (found) {
          setOrder(found);
          return;
        }
      } catch (e) {
        // ignore
      }
      setErrorMsg(
        err?.response?.data?.detail ||
        "Could not find any order with that Order ID or Mobile Number. Please double check and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const statusKey = (order?.status || "pending").toLowerCase();
  const statusInfo = STATUS_CONFIG[statusKey] || STATUS_CONFIG.pending;

  let currentStepIdx = 0;
  if (statusKey === "confirmed" || statusKey === "processing") currentStepIdx = 1;
  else if (statusKey === "shipped" || statusKey === "out_for_delivery") currentStepIdx = 2;
  else if (statusKey === "delivered") currentStepIdx = 3;

  return (
    <>
      <Header />
      <CartDrawer />

      <div className="inner-page-hero">
        <div className="container-narrow">
          <span className="eyebrow">Real-Time Logistics</span>
          <h1 className="inner-page-title serif">Track Your Order</h1>
          <p className="inner-page-sub">
            Enter your Order ID (e.g. #KP123ABC) or 10-digit Mobile Number to see live dispatch status.
          </p>
        </div>
      </div>

      <section className="track-section section-pad">
        <div className="container-narrow space-y-6">

          {/* Search Form */}
          <form className="track-form" onSubmit={handleTrack}>
            <input
              type="text"
              className="track-input"
              placeholder="Enter Order ID (e.g. #KP98A1B) or 10-digit Mobile Number"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              disabled={loading}
              autoFocus
            />
            <button type="submit" className="btn-primary track-btn" disabled={loading}>
              {loading ? "Tracking…" : "🔍 Track Order"}
            </button>
          </form>

          {/* Error / Not Found */}
          {errorMsg && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="track-not-found"
            >
              <span>😕</span>
              <h3>Order Not Found</h3>
              <p>{errorMsg}</p>
              <p className="mt-2 text-xs">
                Need help? <a href="https://wa.me/919784842239" target="_blank" rel="noopener noreferrer" className="text-wine font-bold underline">WhatsApp our support team</a>.
              </p>
            </motion.div>
          )}

          {/* Order Found — Live Tracking Details */}
          {order && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="track-result bg-white p-6 sm:p-8 rounded-2xl border border-gray-200 shadow-md space-y-6"
            >
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
                <div>
                  <h3 className="text-lg font-bold font-mono text-wine">{order.order_id}</h3>
                  <p className="text-xs text-gray-500">
                    Placed on {new Date(order.created_at).toLocaleDateString("en-IN", {
                      day: "numeric", month: "long", year: "numeric",
                    })}
                  </p>
                </div>

                <div
                  className="px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5"
                  style={{
                    color: statusInfo.color,
                    background: `${statusInfo.color}18`,
                  }}
                >
                  <span>{statusInfo.icon}</span> {statusInfo.label}
                </div>
              </div>

              {/* Progress Milestones */}
              {statusKey !== "cancelled" ? (
                <div className="py-4 px-2 sm:px-6 bg-gray-50 rounded-2xl border border-gray-100">
                  <div className="flex items-center justify-between relative">
                    <div className="absolute top-1/2 left-4 right-4 -translate-y-1/2 h-1 bg-gray-200 -z-0" />
                    <div
                      className="absolute top-1/2 left-4 -translate-y-1/2 h-1 bg-emerald-500 transition-all duration-500 -z-0"
                      style={{ width: `${(currentStepIdx / (STATUS_STEPS.length - 1)) * 90}%` }}
                    />

                    {STATUS_STEPS.map((step, i) => {
                      const isDone = i <= currentStepIdx;
                      const isCurrent = i === currentStepIdx;
                      const conf = STATUS_CONFIG[step];

                      return (
                        <div key={step} className="flex flex-col items-center relative z-10">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-sm ${
                              isDone
                                ? "bg-emerald-600 text-white ring-4 ring-emerald-100"
                                : "bg-white border-2 border-gray-300 text-gray-400"
                            }`}
                          >
                            {isDone ? "✓" : i + 1}
                          </div>
                          <p className={`text-[11px] font-semibold mt-2 text-center max-w-[85px] ${
                            isCurrent ? "text-emerald-700 font-bold" : isDone ? "text-gray-800" : "text-gray-400"
                          }`}>
                            {conf.label}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Courier info */}
                  {(order.courier_name || order.tracking_number || order.tracking_status_notes) && (
                    <div className="mt-5 pt-3 border-t border-gray-200 text-xs space-y-1">
                      <div className="flex flex-wrap items-center justify-between text-gray-700">
                        {order.courier_name && <span>Courier: <strong>{order.courier_name}</strong></span>}
                        {order.tracking_number && <span>Tracking AWB: <strong className="font-mono text-wine">{order.tracking_number}</strong></span>}
                      </div>
                      {order.tracking_status_notes && (
                        <p className="text-[11px] text-gray-600 italic bg-white p-2.5 rounded-lg border border-gray-200 mt-2">
                          📍 <strong>Update from Warehouse:</strong> {order.tracking_status_notes}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
                  ❌ This order was cancelled.
                </div>
              )}

              {/* Order Breakdown Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="bg-cream-card p-4 rounded-xl border border-gray-100 space-y-1">
                  <h4 className="font-bold text-gray-900 mb-1 uppercase tracking-wider text-[11px]">Customer & Address</h4>
                  <p className="font-semibold text-gray-800">{order.customer_name}</p>
                  <p className="text-gray-600">{order.address || order.shipping_address}</p>
                  <p className="text-gray-600">{order.city} {order.state && `, ${order.state}`} {order.pincode && `– ${order.pincode}`}</p>
                  <p className="text-gray-600">📞 {order.customer_phone}</p>
                </div>

                <div className="bg-cream-card p-4 rounded-xl border border-gray-100 space-y-1">
                  <h4 className="font-bold text-gray-900 mb-1 uppercase tracking-wider text-[11px]">Product & Payment</h4>
                  <p className="font-semibold text-gray-800">{order.product_name || order.items?.[0]?.name || "Ethnic Wear"}</p>
                  {order.selected_size && <p className="text-gray-600">Size: {order.selected_size}</p>}
                  <p className="text-gray-600">Payment: {order.payment_method || "UPI"} ({order.payment_status || "Verified"})</p>
                  <p className="text-wine font-bold text-sm pt-1">Total: {formatPrice(order.total_amount || order.total)}</p>
                </div>
              </div>

              <div className="pt-2 flex justify-between items-center text-xs">
                <Link to="/" className="text-wine font-bold hover:underline">
                  ← Continue Shopping
                </Link>
                <a
                  href={`https://wa.me/919784842239?text=Hi%2C%20I%20need%20help%20tracking%20my%20order%20${order.order_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold transition-colors"
                >
                  💬 WhatsApp Support
                </a>
              </div>
            </motion.div>
          )}

        </div>
      </section>

      <Footer />
    </>
  );
}
