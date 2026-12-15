/**
 * ProfilePage — Karni Paridhan
 * User Account, Profile Details, Role Badge, Saved Address, and Live Order Tracking
 */
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import Badge from "../components/common/Badge";
import StoreLayout from "../components/layout/StoreLayout";
import { useAuth } from "../context/AuthContext";
import { useUserOrders } from "../hooks/useOrders";
import { formatPrice } from "../utils/format";

const STATUS_STEPS = ["pending", "confirmed", "shipped", "delivered"];

const STATUS_CONFIG = {
  pending:          { label: "Order Placed",      icon: "⏳", color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
  confirmed:        { label: "Confirmed / Ready", icon: "✅", color: "#8b5cf6", bg: "rgba(139,92,246,0.12)" },
  processing:       { label: "Tailoring / Prep",  icon: "🧵", color: "#6366f1", bg: "rgba(99,102,241,0.12)" },
  shipped:          { label: "Shipped & In Transit", icon: "🚚", color: "#3b82f6", bg: "rgba(59,130,246,0.12)" },
  out_for_delivery: { label: "Out for Delivery",  icon: "🛵", color: "#06b6d4", bg: "rgba(6,182,212,0.12)" },
  delivered:        { label: "Delivered",         icon: "📦", color: "#10b981", bg: "rgba(16,185,129,0.12)" },
  cancelled:        { label: "Cancelled",         icon: "❌", color: "#ef4444", bg: "rgba(239,68,68,0.12)" },
};

function OrderTrackingCard({ order }) {
  const [expanded, setExpanded] = useState(true);
  const statusKey = (order.status || "pending").toLowerCase();
  const statusInfo = STATUS_CONFIG[statusKey] || STATUS_CONFIG.pending;

  // Determine current step index for progress bar
  let currentStepIdx = 0;
  if (statusKey === "confirmed" || statusKey === "processing") currentStepIdx = 1;
  else if (statusKey === "shipped" || statusKey === "out_for_delivery") currentStepIdx = 2;
  else if (statusKey === "delivered") currentStepIdx = 3;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow"
    >
      {/* Order Card Header */}
      <div
        onClick={() => setExpanded(!expanded)}
        className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 cursor-pointer bg-gradient-to-r from-cream-card to-white border-b border-gray-100"
      >
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-bold text-wine">{order.order_id}</span>
            <span className="text-xs text-gray-400">·</span>
            <span className="text-xs text-gray-500">
              Placed on {new Date(order.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
            </span>
          </div>
          <p className="text-xs text-gray-700 font-semibold mt-1 truncate max-w-sm">
            {order.product_name || order.items?.[0]?.name || "Order Items"}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className="px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5"
            style={{ color: statusInfo.color, backgroundColor: statusInfo.bg }}
          >
            <span>{statusInfo.icon}</span> {statusInfo.label}
          </span>
          <span className="text-sm font-bold text-gray-900">{formatPrice(order.total_amount || order.total)}</span>
          <span className="text-gray-400 text-xs">{expanded ? "▲" : "▼"}</span>
        </div>
      </div>

      {/* Expanded Live Tracking Body */}
      {expanded && (
        <div className="p-4 sm:p-6 space-y-5 bg-white">
          {/* Live Tracking Progress Bar */}
          {statusKey !== "cancelled" && (
            <div className="py-2 px-2 sm:px-4 bg-gray-50/80 rounded-xl border border-gray-100">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-4">
                Live Delivery Milestones
              </p>

              <div className="flex items-center justify-between relative">
                {/* Connecting background line */}
                <div className="absolute top-1/2 left-4 right-4 -translate-y-1/2 h-1 bg-gray-200 -z-0" />
                <div
                  className="absolute top-1/2 left-4 -translate-y-1/2 h-1 bg-emerald-500 transition-all duration-500 -z-0"
                  style={{ width: `${(currentStepIdx / (STATUS_STEPS.length - 1)) * 90}%` }}
                />

                {STATUS_STEPS.map((step, idx) => {
                  const isDone = idx <= currentStepIdx;
                  const isCurrent = idx === currentStepIdx;
                  const stepConfig = STATUS_CONFIG[step];

                  return (
                    <div key={step} className="flex flex-col items-center relative z-10">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-sm ${
                          isDone
                            ? "bg-emerald-600 text-white ring-4 ring-emerald-100"
                            : "bg-white border-2 border-gray-300 text-gray-400"
                        }`}
                      >
                        {isDone ? "✓" : idx + 1}
                      </div>
                      <span className={`text-[11px] font-semibold mt-2 text-center max-w-[80px] ${
                        isCurrent ? "text-emerald-700 font-bold" : isDone ? "text-gray-800" : "text-gray-400"
                      }`}>
                        {stepConfig.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Courier info if available */}
              {(order.courier_name || order.tracking_number || order.tracking_status_notes) && (
                <div className="mt-5 pt-3 border-t border-gray-200/80 text-xs flex flex-wrap items-center justify-between gap-2 text-gray-600">
                  <div>
                    {order.courier_name && <span className="font-semibold text-gray-900">Courier: {order.courier_name} · </span>}
                    {order.tracking_number && <span>AWB: <strong className="font-mono text-wine">{order.tracking_number}</strong></span>}
                  </div>
                  {order.tracking_status_notes && (
                    <div className="w-full text-[11px] text-gray-500 italic bg-amber-50 p-2 rounded-lg border border-amber-200/50">
                      📍 <strong>Latest Update:</strong> {order.tracking_status_notes}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Delivery & Items Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Delivery address */}
            <div className="bg-cream-card p-3.5 rounded-xl border border-gray-100">
              <h4 className="font-bold text-gray-900 mb-1.5 uppercase tracking-wider text-[11px]">📍 Delivery Address</h4>
              <p className="font-semibold text-gray-800">{order.customer_name}</p>
              <p className="text-gray-600 mt-0.5">{order.address}, {order.city}</p>
              <p className="text-gray-600">{order.state} – {order.pincode}</p>
              <p className="text-gray-600 mt-1">📞 {order.customer_phone}</p>
            </div>

            {/* Items list */}
            <div className="bg-cream-card p-3.5 rounded-xl border border-gray-100">
              <h4 className="font-bold text-gray-900 mb-1.5 uppercase tracking-wider text-[11px]">🛍️ Items In This Order</h4>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {(order.items || []).map((it, i) => (
                  <div key={i} className="flex items-center justify-between text-gray-700 border-b border-gray-200/40 pb-1">
                    <span className="truncate max-w-[180px] font-medium">
                      {it.name || order.product_name}
                      {it.selectedSize && <span className="text-[10px] text-gray-500 ml-1">({it.selectedSize})</span>}
                    </span>
                    <span className="font-semibold">
                      {it.qty ? `×${it.qty}` : ""} {formatPrice(it.price || order.total_amount)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-2 pt-2 border-t border-gray-200 flex justify-between font-bold text-gray-900">
                <span>Total Amount Paid:</span>
                <span className="text-wine">{formatPrice(order.total_amount || order.total)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <Link
              to="/track-order"
              className="text-xs text-wine font-bold hover:underline flex items-center gap-1"
            >
              🔍 Open Full Tracking Page →
            </Link>

            <a
              href={`https://wa.me/919784842239?text=Hi%2C%20I%20have%20an%20inquiry%20regarding%20my%20order%20${order.order_id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-emerald-700 font-bold hover:underline flex items-center gap-1"
            >
              💬 WhatsApp Support
            </a>
          </div>
        </div>
      )}
    </motion.div>
  );
}

export default function ProfilePage() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    full_name: "",
    phone: "",
    address: "",
    city: "",
    state: "Rajasthan",
    pincode: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const { data: firestoreOrders, isLoading: loadingFirestore, refetch: refetchOrders } = useUserOrders();

  useEffect(() => {
    if (firestoreOrders) {
      setOrders(firestoreOrders);
    }
    setLoadingOrders(false);
  }, [firestoreOrders]);

  useEffect(() => {
    setLoadingOrders(loadingFirestore);
  }, [loadingFirestore]);

  useEffect(() => {
    if (!user) return;
    let savedAddress = {};
    try {
      const raw = localStorage.getItem(`karni_address_${user.id}`);
      if (raw) savedAddress = JSON.parse(raw);
    } catch {
      savedAddress = {};
    }
    setProfileForm({
      full_name: savedAddress.full_name || user.full_name || "",
      phone: savedAddress.phone || user.phone || "",
      address: savedAddress.address || user.address || "",
      city: savedAddress.city || user.city || "",
      state: savedAddress.state || user.state || "Rajasthan",
      pincode: savedAddress.pincode || user.pincode || "",
    });
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      if (user?.id) {
        localStorage.setItem(
          `karni_address_${user.id}`,
          JSON.stringify(profileForm)
        );
      }
      toast.success("Delivery details saved.");
      setIsEditingProfile(false);
    } catch {
      toast.error("Failed to update profile details.");
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <StoreLayout>

      {/* Page Hero */}
      <div className="inner-page-hero">
        <div className="container-narrow">
          <span className="eyebrow">Your Customer Account</span>
          <h1 className="inner-page-title serif">My Profile & Orders</h1>
          <p className="inner-page-sub">
            Manage your saved delivery address and track real-time delivery progress.
          </p>
        </div>
      </div>

      <section className="inner-page-body section-pad">
        <div className="container-narrow space-y-8">

          {/* ── PROFILE & SAVED ADDRESS CARD ─────────────────────── */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-wine to-wine-deep text-white font-bold text-base flex items-center justify-center shadow-md">
                  {user?.full_name?.slice(0, 2).toUpperCase() || "KP"}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-gray-900">
                      {profileForm.full_name || user?.full_name || "Customer"}
                    </h2>
                    <Badge tone={isAdmin ? "wine" : "gold"}>
                      {user?.role || "CUSTOMER"}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    📞 {profileForm.phone || user?.phone || "No phone"} · ✉️{" "}
                    {user?.email || "No email"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsEditingProfile(!isEditingProfile)}
                  className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold rounded-lg transition-colors"
                >
                  {isEditingProfile ? "Cancel" : "✏️ Edit Address"}
                </button>
                <button
                  onClick={() => { logout(); navigate("/"); }}
                  className="px-3.5 py-1.5 text-red-600 hover:bg-red-50 text-xs font-semibold rounded-lg transition-colors"
                >
                  Logout
                </button>
              </div>
            </div>

            {/* Address view / edit */}
            {isEditingProfile ? (
              <form onSubmit={handleSaveProfile} className="space-y-3 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={profileForm.full_name}
                      onChange={(e) => setProfileForm(p => ({ ...p, full_name: e.target.value }))}
                      className="login-input text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Mobile Number</label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm(p => ({ ...p, phone: e.target.value }))}
                      className="login-input text-xs"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Default Delivery Address</label>
                  <input
                    type="text"
                    placeholder="House / Flat No., Street, Landmark"
                    value={profileForm.address}
                    onChange={(e) => setProfileForm(p => ({ ...p, address: e.target.value }))}
                    className="login-input text-xs"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">City</label>
                    <input
                      type="text"
                      value={profileForm.city}
                      onChange={(e) => setProfileForm(p => ({ ...p, city: e.target.value }))}
                      className="login-input text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">State</label>
                    <input
                      type="text"
                      value={profileForm.state}
                      onChange={(e) => setProfileForm(p => ({ ...p, state: e.target.value }))}
                      className="login-input text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Pincode</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={profileForm.pincode}
                      onChange={(e) => setProfileForm(p => ({ ...p, pincode: e.target.value }))}
                      className="login-input text-xs"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="btn-primary text-xs py-2 px-5"
                  >
                    {savingProfile ? "Saving…" : "Save Delivery Details ✓"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="text-xs text-gray-600 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-semibold text-gray-900 block mb-0.5">Saved Default Address:</span>
                  {profileForm.address ? (
                    <span>{profileForm.address}, {profileForm.city}, {profileForm.state} – {profileForm.pincode}</span>
                  ) : (
                    <span className="text-gray-400 italic">No address saved yet. It will be saved automatically when you place your first order!</span>
                  )}
                </div>
                {isAdmin && (
                  <Link to="/admin" className="px-3 py-1.5 bg-amber-100 text-amber-900 rounded-lg font-bold hover:bg-amber-200">
                    ⚡ Open Power Control Tower →
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* ── ORDERS HISTORY SECTION ───────────────────────────── */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900 serif">Purchase & Order History</h3>
              <button
                onClick={() => refetchOrders()}
                className="text-xs text-wine font-semibold hover:underline"
              >
                🔄 Refresh Orders
              </button>
            </div>

            {loadingOrders ? (
              <div className="orders-loading text-center py-12">
                <div className="orders-spinner mx-auto mb-2" />
                <p className="text-xs text-gray-500">Fetching your live orders…</p>
              </div>
            ) : orders.length === 0 ? (
              <div className="orders-empty bg-white p-8 rounded-2xl border border-gray-200 text-center">
                <span className="text-4xl block mb-2">🛍️</span>
                <h3 className="text-base font-bold text-gray-900">No orders placed yet</h3>
                <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                  Browse our exquisite royal collection and select any product to place an order!
                </p>
                <Link to="/" className="btn-primary mt-4 inline-flex text-xs">
                  Explore Royal Collection →
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map(order => (
                  <OrderTrackingCard key={order.id || order.order_id} order={order} />
                ))}
              </div>
            )}
          </div>

        </div>
      </section>
    </StoreLayout>
  );
}
