import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Loader2,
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
import { extractApiErrorMessage } from "../services/authService";
import { getMyOrders } from "../services/orderService";
import { resolveImageUrl } from "../services/storeService";
import { formatPrice } from "../utils/format";

const INPUT_CLASS =
  "mt-1.5 block w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm text-stone-900 placeholder-stone-400 shadow-sm focus:border-[#7A1C24] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#7A1C24]/20";

const READONLY_INPUT_CLASS =
  "mt-1.5 block w-full rounded-xl border border-stone-200 bg-stone-100 px-4 py-2.5 text-sm text-stone-600 shadow-sm cursor-not-allowed";

const LABEL_CLASS =
  "block text-xs font-semibold uppercase tracking-wider text-stone-600";

const INDIAN_PHONE_RE = /^(?:\+91)?[6-9]\d{9}$|^\+[1-9]\d{7,14}$/;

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
  const {
    user,
    isAuthenticated,
    loading: authLoading,
    openAuthModal,
    updateProfile,
    logout,
  } = useAuth();

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    address: "",
    city: "",
    state: "Rajasthan",
    pincode: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const [orders, setOrders] = useState([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Sync user account details + locally stored shipping address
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
      full_name: user.full_name || stored.full_name || "",
      phone: user.phone || stored.phone || "",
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
    setSubmitError("");
    setFieldErrors((prev) => ({ ...prev, [field]: "" }));
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!user || saving) return;

    const cleanName = form.full_name.trim();
    const cleanPhone = form.phone.replace(/[\s\-()]/g, "").trim();
    const cleanAddress = form.address.trim();
    const cleanCity = form.city.trim();
    const cleanState = form.state.trim();
    const cleanPin = form.pincode.trim();

    const errors = {};
    if (cleanName.length < 2) {
      errors.full_name = "Full name must be at least 2 characters.";
    }
    if (cleanPhone && !INDIAN_PHONE_RE.test(cleanPhone)) {
      errors.phone = "Enter a valid 10-digit Indian mobile number (e.g. 9876543210).";
    }
    if (cleanPin && !/^\d{6}$/.test(cleanPin)) {
      errors.pincode = "Enter a valid 6-digit pincode.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSaving(true);
    setSubmitError("");
    try {
      const updatedUser = await updateProfile({
        full_name: cleanName,
        phone: cleanPhone || null,
      });

      const savedRecord = {
        full_name: updatedUser?.full_name || cleanName,
        phone: updatedUser?.phone || cleanPhone,
        address: cleanAddress,
        city: cleanCity,
        state: cleanState,
        pincode: cleanPin,
      };
      try {
        localStorage.setItem(
          getStorageKey(updatedUser || user),
          JSON.stringify(savedRecord)
        );
      } catch {
        // Ignore storage write errors
      }

      setSavedNotice(true);
      toast.success("Profile & delivery details saved!");
    } catch (err) {
      const msg = extractApiErrorMessage(
        err,
        "Unable to save your profile details. Please try again."
      );
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const initials = getInitials(user);

  return (
    <StoreLayout>
      <div className="min-h-[75vh] bg-[#FAF8F5]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-28 md:pt-32 pb-16">
          {/* Page Header */}
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#7A1C24]">
                <Sparkles className="h-3.5 w-3.5 text-[#C59D5F]" />
                Royal Customer Account
              </p>
              <h1 className="mt-1.5 font-serif text-2xl sm:text-3xl font-bold text-stone-900">
                My Profile &amp; Delivery Details
              </h1>
              <p className="mt-1 text-sm text-stone-600">
                Manage your personal contact details, default shipping address, and order history.
              </p>
            </div>

            {isAuthenticated && (
              <div className="flex flex-wrap items-center gap-2.5">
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
                Log in or register with your email, mobile number, or Google account to save your delivery address and view order updates.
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
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div
                      aria-label="User avatar initials"
                      className="w-14 h-14 rounded-full bg-[#7A1C24] text-white flex items-center justify-center text-lg font-bold shrink-0"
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

              {/* Form + Purchase History Split */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left: User Details & Default Delivery Form */}
                <div className="lg:col-span-7 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7 shadow-sm">
                  <div className="mb-5 flex items-center justify-between border-b border-stone-100 pb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7A1C24]/10 text-[#7A1C24]">
                        <MapPin className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-stone-900">
                          Personal &amp; Delivery Details
                        </h3>
                        <p className="text-xs text-stone-500">
                          Keep your profile &amp; default shipping address up to date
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

                  {submitError && (
                    <div
                      role="alert"
                      className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <form onSubmit={handleSaveProfile} noValidate className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="profile-full-name" className={LABEL_CLASS}>
                          Full Name
                        </label>
                        <input
                          id="profile-full-name"
                          type="text"
                          value={form.full_name}
                          onChange={handleFieldChange("full_name")}
                          placeholder="Enter your full name"
                          className={INPUT_CLASS}
                          required
                        />
                        {fieldErrors.full_name && (
                          <p className="mt-1 text-xs text-rose-600">
                            {fieldErrors.full_name}
                          </p>
                        )}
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
                          placeholder="10-digit mobile number"
                          className={INPUT_CLASS}
                        />
                        {fieldErrors.phone && (
                          <p className="mt-1 text-xs text-rose-600">
                            {fieldErrors.phone}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="profile-email" className={LABEL_CLASS}>
                        Email Address
                      </label>
                      <input
                        id="profile-email"
                        type="email"
                        value={user.email || "Not linked to this account"}
                        readOnly
                        disabled
                        className={READONLY_INPUT_CLASS}
                      />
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
                        placeholder="House no., Street, Area"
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
                          placeholder="City"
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
                          placeholder="State"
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
                          placeholder="6-digit Pincode"
                          className={INPUT_CLASS}
                        />
                        {fieldErrors.pincode && (
                          <p className="mt-1 text-xs text-rose-600">
                            {fieldErrors.pincode}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <p className="text-xs text-stone-500">
                        Your name &amp; phone sync to your account; shipping address auto-fills at checkout.
                      </p>
                      <button
                        type="submit"
                        disabled={saving}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#7A1C24] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#5E131A] disabled:opacity-60 transition min-h-[46px]"
                      >
                        {saving ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        {saving ? "Saving..." : "Save Delivery Details"}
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
                          Purchase &amp; Order History
                        </h3>
                        <p className="text-xs text-stone-500">
                          Live updates from your account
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
