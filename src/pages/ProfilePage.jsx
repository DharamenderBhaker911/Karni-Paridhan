import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  LogOut,
  Mail,
  MapPin,
  Package,
  Phone,
  Save,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
} from "lucide-react";
import SafeImage from "../components/common/SafeImage";
import StoreLayout from "../components/layout/StoreLayout";
import { useAuth } from "../context/AuthContext";
import { getMyOrders } from "../services/orderService";
import { resolveImageUrl } from "../services/storeService";
import { formatPrice } from "../utils/format";

const INPUT_CLASS =
  "w-full rounded-xl border border-stone-300 bg-stone-50/70 px-4 py-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#7A1C24] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#7A1C24]/15 transition";

const LABEL_CLASS = "mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-600";

const STATUS_STYLES = {
  PLACED: "bg-amber-50 text-amber-800 border-amber-200",
  CONFIRMED: "bg-sky-50 text-sky-800 border-sky-200",
  PACKED: "bg-indigo-50 text-indigo-800 border-indigo-200",
  SHIPPED: "bg-violet-50 text-violet-800 border-violet-200",
  DELIVERED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
};

function getInitials(user) {
  const rawName = (user?.full_name || "").trim();
  if (rawName) {
    const parts = rawName.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return rawName.slice(0, 2).toUpperCase();
  }
  const email = (user?.email || "").trim();
  if (email) {
    return email.slice(0, 2).toUpperCase();
  }
  return "KP";
}

function getStorageKey(user) {
  return `kp_delivery_profile_${user?.id || user?.email || user?.phone || "guest"}`;
}

function formatShortDate(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export default function ProfilePage() {
  const { user, isAuthenticated, loading: authLoading, openAuthModal, logout } = useAuth();

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    address: "",
    city: "",
    state: "Rajasthan",
    pincode: "",
  });
  const [savedNotice, setSavedNotice] = useState(false);

  const [orders, setOrders] = useState([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Sync saved delivery profile from localStorage + authenticated user defaults
  useEffect(() => {
    if (!user) return;
    let stored = {};
    try {
      const raw = localStorage.getItem(getStorageKey(user));
      if (raw) {
        stored = JSON.parse(raw) || {};
      }
    } catch {
      stored = {};
    }

    setForm({
      full_name: stored.full_name || user.full_name || "",
      phone: stored.phone || user.phone || "",
      address: stored.address || "",
      city: stored.city || "",
      state: stored.state || "Rajasthan",
      pincode: stored.pincode || "",
    });
  }, [user]);

  // Load recent orders from FastAPI OMS
  useEffect(() => {
    if (!isAuthenticated) {
      setOrders([]);
      setTotalOrders(0);
      return;
    }

    let active = true;
    async function loadOrders() {
      setOrdersLoading(true);
      try {
        const res = await getMyOrders({ page: 1, limit: 4 });
        if (!active) return;
        setOrders(res.items);
        setTotalOrders(res.total);
      } catch {
        if (active) setOrders([]);
      } finally {
        if (active) setOrdersLoading(false);
      }
    }

    loadOrders();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleFieldChange = (field) => (e) => {
    setSavedNotice(false);
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!user) return;

    const cleanPin = form.pincode.trim();
    if (cleanPin && !/^\d{6}$/.test(cleanPin)) {
      toast.error("Please enter a valid 6-digit pincode.");
      return;
    }

    try {
      localStorage.setItem(
        getStorageKey(user),
        JSON.stringify({
          ...form,
          full_name: form.full_name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: cleanPin,
        })
      );
      setSavedNotice(true);
      toast.success("Delivery details saved!");
    } catch {
      toast.error("Could not save delivery details locally.");
    }
  };

  const initials = getInitials(user);

  return (
    <StoreLayout>
      <div className="min-h-[75vh] bg-[#FAF8F5]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-24 md:pt-28 pb-16">
          {/* Page Header */}
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#7A1C24]">
                <Sparkles className="h-3.5 w-3.5 text-[#C59D5F]" />
                Royal Customer Account
              </p>
              <h1 className="mt-1.5 font-serif text-2xl sm:text-3xl font-bold text-stone-900">
                My Profile &amp; Delivery Details
              </h1>
              <p className="mt-1 text-sm text-stone-600">
                Manage your personal contact details, default shipping address, and recent orders.
              </p>
            </div>

            {isAuthenticated && (
              <div className="flex items-center gap-2.5">
                <Link
                  to="/orders"
                  className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-stone-800 hover:border-[#7A1C24] hover:text-[#7A1C24] transition"
                >
                  <Package className="h-4 w-4" />
                  All Orders {totalOrders > 0 ? `(${totalOrders})` : ""}
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs sm:text-sm font-semibold text-rose-700 hover:bg-rose-100 transition"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            )}
          </div>

          {/* Auth Loading Skeleton */}
          {authLoading && (
            <div className="space-y-6 animate-pulse">
              <div className="h-28 rounded-2xl bg-white border border-stone-200 p-6" />
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 h-96 rounded-2xl bg-white border border-stone-200" />
                <div className="lg:col-span-5 h-96 rounded-2xl bg-white border border-stone-200" />
              </div>
            </div>
          )}

          {/* Guest State */}
          {!authLoading && !isAuthenticated && (
            <div className="mx-auto max-w-lg rounded-2xl border border-stone-200 bg-white p-8 sm:p-10 text-center shadow-sm">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#7A1C24]/10 text-[#7A1C24]">
                <User className="h-8 w-8" />
              </div>
              <h2 className="mt-5 font-serif text-2xl font-bold text-stone-900">
                Sign in to view your profile
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                Log in or register with your email, mobile number, or Google account to save your delivery address and track orders.
              </p>
              <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    openAuthModal({
                      title: "Sign in to Karani Paridhan",
                      subtitle: "Access your saved delivery profile and order updates.",
                    })
                  }
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#7A1C24] px-6 py-3 text-sm font-semibold text-white hover:bg-[#5E131A] transition min-h-[46px]"
                >
                  Login / Register
                  <ArrowRight className="h-4 w-4" />
                </button>
                <Link
                  to="/"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-stone-800 hover:bg-stone-50 transition min-h-[46px]"
                >
                  Explore Store
                </Link>
              </div>
            </div>
          )}

          {/* Authenticated View */}
          {!authLoading && isAuthenticated && user && (
            <div className="space-y-6">
              {/* Identity Summary Banner */}
              <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 shadow-sm">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div
                      aria-label="User avatar initials"
                      className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#7A1C24] text-xl font-semibold text-white shadow-sm ring-4 ring-[#7A1C24]/10"
                    >
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-lg sm:text-xl font-bold text-stone-900">
                          {user.full_name || "Valued Customer"}
                        </h2>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Verified
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-stone-600">
                        {user.email && (
                          <span className="inline-flex items-center gap-1.5 break-all">
                            <Mail className="h-3.5 w-3.5 text-[#7A1C24]" />
                            {user.email}
                          </span>
                        )}
                        {user.phone && (
                          <span className="inline-flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 text-[#7A1C24]" />
                            {user.phone}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl bg-stone-50 px-3.5 py-2 border border-stone-200/80 text-xs text-stone-600 self-start sm:self-center">
                    <CreditCard className="h-4 w-4 text-[#C59D5F]" />
                    <span>
                      Account Role:{" "}
                      <strong className="font-semibold text-stone-900">
                        {user.role || "CUSTOMER"}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Form + Recent Orders Split */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left: Delivery Details Form */}
                <div className="lg:col-span-7 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7 shadow-sm">
                  <div className="mb-5 flex items-center justify-between border-b border-stone-100 pb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7A1C24]/10 text-[#7A1C24]">
                        <MapPin className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-stone-900">
                          Default Delivery Address
                        </h3>
                        <p className="text-xs text-stone-500">
                          Saved on this device for faster checkout
                        </p>
                      </div>
                    </div>
                    {savedNotice && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Saved
                      </span>
                    )}
                  </div>

                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="profile-full-name" className={LABEL_CLASS}>
                          Full Name
                        </label>
                        <input
                          id="profile-full-name"
                          type="text"
                          value={form.full_name}
                          onChange={handleFieldChange("full_name")}
                          placeholder="e.g. Bhagat Singh"
                          className={INPUT_CLASS}
                          required
                        />
                      </div>

                      <div>
                        <label htmlFor="profile-phone" className={LABEL_CLASS}>
                          Mobile Number
                        </label>
                        <input
                          id="profile-phone"
                          type="tel"
                          value={form.phone}
                          onChange={handleFieldChange("phone")}
                          placeholder="+91 9876543210"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="profile-address" className={LABEL_CLASS}>
                        Default Delivery Address
                      </label>
                      <textarea
                        id="profile-address"
                        rows={3}
                        value={form.address}
                        onChange={handleFieldChange("address")}
                        placeholder="House / Haveli No., Street, Landmark, Area"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label htmlFor="profile-city" className={LABEL_CLASS}>
                          City
                        </label>
                        <input
                          id="profile-city"
                          type="text"
                          value={form.city}
                          onChange={handleFieldChange("city")}
                          placeholder="Jaipur"
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div>
                        <label htmlFor="profile-state" className={LABEL_CLASS}>
                          State
                        </label>
                        <input
                          id="profile-state"
                          type="text"
                          value={form.state}
                          onChange={handleFieldChange("state")}
                          placeholder="Rajasthan"
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div>
                        <label htmlFor="profile-pincode" className={LABEL_CLASS}>
                          Pincode
                        </label>
                        <input
                          id="profile-pincode"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={form.pincode}
                          onChange={handleFieldChange("pincode")}
                          placeholder="302001"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <p className="text-xs text-stone-500">
                        You can customize or change shipping details at checkout anytime.
                      </p>
                      <button
                        type="submit"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#7A1C24] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#5E131A] transition min-h-[46px]"
                      >
                        <Save className="h-4 w-4" />
                        Save Delivery Details
                      </button>
                    </div>
                  </form>
                </div>

                {/* Right: Live Recent Orders */}
                <div className="lg:col-span-5 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 shadow-sm">
                  <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C59D5F]/15 text-[#7A1C24]">
                        <Package className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-stone-900">
                          Recent Orders
                        </h3>
                        <p className="text-xs text-stone-500">
                          Live tracking from your account
                        </p>
                      </div>
                    </div>
                    <Link
                      to="/orders"
                      className="text-xs font-semibold text-[#7A1C24] hover:underline"
                    >
                      View All
                    </Link>
                  </div>

                  {ordersLoading ? (
                    <div className="space-y-3 animate-pulse">
                      {[1, 2, 3].map((n) => (
                        <div
                          key={n}
                          className="h-24 rounded-xl border border-stone-200 bg-stone-50"
                        />
                      ))}
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50/60 p-6 text-center">
                      <ShoppingBag className="mx-auto h-9 w-9 text-stone-400" />
                      <h4 className="mt-3 text-sm font-semibold text-stone-900">
                        No orders placed yet
                      </h4>
                      <p className="mt-1 text-xs text-stone-500">
                        Discover handcrafted Rajputi Poshaks and festive ethnic wear.
                      </p>
                      <Link
                        to="/"
                        className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#7A1C24] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#5E131A] transition"
                      >
                        Explore Collection
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {orders.map((order) => {
                        const firstItem = order.items?.[0];
                        const extraCount = Math.max(0, (order.items?.length || 1) - 1);
                        const needsUpi =
                          order.payment_method === "UPI" &&
                          ["PENDING", "REJECTED"].includes(order.payment_status);
                        const statusStyle =
                          STATUS_STYLES[order.order_status] ||
                          "bg-stone-100 text-stone-700 border-stone-200";

                        return (
                          <div
                            key={order.id}
                            className="rounded-xl border border-stone-200 bg-stone-50/50 p-3.5 hover:border-stone-300 transition"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-xs font-bold text-stone-900">
                                  {order.order_number}
                                </p>
                                <p className="text-[11px] text-stone-500">
                                  {formatShortDate(order.created_at)}
                                </p>
                              </div>
                              <span
                                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusStyle}`}
                              >
                                {order.order_status}
                              </span>
                            </div>

                            {firstItem && (
                              <div className="mt-2.5 flex items-center gap-3">
                                <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-white">
                                  <SafeImage
                                    src={resolveImageUrl(firstItem.image_url)}
                                    alt={firstItem.product_title}
                                    className="h-full w-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-semibold text-stone-800">
                                    {firstItem.product_title}
                                  </p>
                                  <p className="text-[11px] text-stone-500">
                                    Qty {firstItem.quantity}
                                    {extraCount > 0 ? ` + ${extraCount} more` : ""}
                                  </p>
                                </div>
                                <p className="text-xs sm:text-sm font-bold text-stone-900">
                                  {formatPrice(order.total_amount)}
                                </p>
                              </div>
                            )}

                            <div className="mt-2.5 flex items-center justify-between border-t border-stone-200/70 pt-2 text-[11px]">
                              <span className="font-medium text-stone-600">
                                {order.payment_method} &middot;{" "}
                                <span className="text-stone-800">{order.payment_status}</span>
                              </span>
                              {needsUpi ? (
                                <Link
                                  to={`/pay/${order.id}`}
                                  className="font-semibold text-[#7A1C24] hover:underline"
                                >
                                  Pay Now &rarr;
                                </Link>
                              ) : (
                                <Link
                                  to="/orders"
                                  className="font-semibold text-stone-700 hover:text-[#7A1C24]"
                                >
                                  Details &rarr;
                                </Link>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </StoreLayout>
  );
}
