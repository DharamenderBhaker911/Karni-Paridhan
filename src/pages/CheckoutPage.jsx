import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  MapPin,
  Package,
  QrCode,
  ShieldCheck,
  Truck,
} from "lucide-react";
import SafeImage from "../components/common/SafeImage";
import StoreLayout from "../components/layout/StoreLayout";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useStore } from "../context/StoreContext";
import { extractApiError, placeOrder } from "../services/orderService";
import { resolveImageUrl } from "../services/storeService";
import { formatPrice } from "../utils/format";

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading, openAuthModal } = useAuth();
  const { cartItems, cartCount, subtotal, clearCart } = useCart();
  const { settings } = useStore();

  const rawUpi = settings?.upi_payment;
  const upiCfg =
    typeof rawUpi === "string"
      ? (() => {
          try {
            return JSON.parse(rawUpi);
          } catch {
            return {};
          }
        })()
      : rawUpi && typeof rawUpi === "object"
      ? rawUpi
      : {};
  const isUpiEnabled =
    upiCfg.is_enabled !== false && upiCfg.is_enabled !== "false";

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    address_line1: "",
    address_line2: "",
    city: "",
    state: "Rajasthan",
    pincode: "",
    notes: "",
  });
  const [paymentMethod, setPaymentMethod] = useState(
    isUpiEnabled ? "UPI" : "COD"
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Prefill name/phone/saved delivery profile from authenticated user & localStorage
  useEffect(() => {
    if (!user) return;
    let stored = {};
    try {
      const storageKey = `kp_delivery_profile_${user?.id || user?.email || user?.phone || "guest"}`;
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        stored = JSON.parse(raw) || {};
      }
    } catch {
      stored = {};
    }

    setForm((prev) => ({
      ...prev,
      full_name: prev.full_name || stored.full_name || user.full_name || "",
      phone: prev.phone || stored.phone || user.phone || "",
      address_line1: prev.address_line1 || stored.address || "",
      city: prev.city || stored.city || "",
      state: prev.state && prev.state !== "Rajasthan" ? prev.state : stored.state || prev.state || "Rajasthan",
      pincode: prev.pincode || stored.pincode || "",
    }));
  }, [user]);

  // Trigger AuthModal automatically if guest visits /checkout
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      openAuthModal({
        title: "Sign in to Checkout",
        subtitle: "Please sign in or register to complete your order.",
      });
    }
  }, [authLoading, isAuthenticated, openAuthModal]);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: "" }));
    setSubmitError("");
  }

  function validateForm() {
    const errors = {};
    if (!form.full_name.trim() || form.full_name.trim().length < 2) {
      errors.full_name = "Enter recipient's full name.";
    }
    const phoneDigits = form.phone.replace(/\D/g, "");
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      errors.phone = "Enter a valid 10 to 15 digit mobile number.";
    }
    if (!form.address_line1.trim() || form.address_line1.trim().length < 3) {
      errors.address_line1 = "Enter house number, street, or locality.";
    }
    if (!form.city.trim() || form.city.trim().length < 2) {
      errors.city = "Enter city or town.";
    }
    if (!form.state.trim() || form.state.trim().length < 2) {
      errors.state = "Enter state.";
    }
    const cleanPin = form.pincode.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleanPin)) {
      errors.pincode = "Enter a valid 6-digit pincode.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isAuthenticated) {
      openAuthModal({
        title: "Sign in to Checkout",
        subtitle: "Please sign in to place your order.",
      });
      return;
    }

    if (cartItems.length === 0) {
      toast.error("Your cart is empty.");
      return;
    }

    if (!validateForm()) {
      toast.error("Please check the highlighted shipping fields.");
      return;
    }

    const missingVariant = cartItems.find((item) => !item.variant_id);
    if (missingVariant) {
      setSubmitError(
        `"${missingVariant.title}" is missing variant selection. Please remove and re-add it from the product page.`
      );
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      const payload = {
        items: cartItems.map((item) => ({
          variant_id: item.variant_id,
          quantity: Number(item.quantity || 1),
        })),
        shipping_address: {
          full_name: form.full_name.trim(),
          phone: form.phone.trim(),
          address_line1: form.address_line1.trim(),
          address_line2: form.address_line2.trim() || null,
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.pincode.replace(/\s+/g, ""),
        },
        payment_method: paymentMethod,
        notes: form.notes.trim() || null,
      };

      const order = await placeOrder(payload);
      clearCart();
      if (paymentMethod === "UPI") {
        toast.success(`Order ${order.order_number} created! Complete UPI payment.`);
        navigate(`/pay/${order.id}`, {
          replace: true,
          state: { order },
        });
      } else {
        toast.success(`Order ${order.order_number} placed!`);
        navigate(`/order-success/${order.id}`, {
          replace: true,
          state: { order },
        });
      }
    } catch (err) {
      const msg = extractApiError(err, "Unable to place order. Please try again.");
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <StoreLayout>
      <div className="inner-page-hero">
        <div className="container-narrow">
          <span className="eyebrow">Secure Checkout</span>
          <h1 className="inner-page-title serif">Complete Your Order</h1>
          <p className="inner-page-sub">
            Fast dispatch from Surat · Pan-India Free Shipping
          </p>
        </div>
      </div>

      <section
        className="section-pad overflow-x-hidden"
        style={{ backgroundColor: "#FAF8F5" }}
      >
        <div className="container-narrow min-w-0">
          {!authLoading && !isAuthenticated ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-[#C59D5F]/35 bg-white p-8 text-center shadow-sm">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#7A1C24]/10 text-[#7A1C24]">
                <Lock className="h-6 w-6" />
              </div>
              <h2 className="serif text-xl font-bold text-[#1F2937]">
                Sign In Required
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                Please sign in with your email, mobile number, or Google account to
                complete your order.
              </p>
              <button
                type="button"
                className="btn-primary mt-6"
                onClick={() =>
                  openAuthModal({
                    title: "Sign in to Checkout",
                    subtitle: "Sign in to complete your order.",
                  })
                }
              >
                Sign In / Register
              </button>
            </div>
          ) : cartItems.length === 0 ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-[#C59D5F]/35 bg-white p-8 text-center shadow-sm">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#7A1C24]/10 text-[#7A1C24]">
                <Package className="h-6 w-6" />
              </div>
              <h2 className="serif text-xl font-bold text-[#1F2937]">
                Your Cart is Empty
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                Add Rajputi Poshaks, Anarkalis, or Kurta Sets before checking out.
              </p>
              <Link
                to="/"
                className="btn-primary mt-6 inline-block"
                style={{ textDecoration: "none" }}
              >
                Browse Collection
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="grid grid-cols-1 gap-6 lg:grid-cols-12"
            >
              {/* Left Column: Shipping Address + Payment Method */}
              <div className="min-w-0 space-y-6 lg:col-span-7">
                <div className="rounded-2xl border border-[#C59D5F]/30 bg-white p-6 shadow-sm">
                  <div className="mb-5 flex items-center gap-2.5 border-b border-gray-100 pb-4">
                    <MapPin className="h-5 w-5 text-[#7A1C24]" />
                    <div>
                      <h2 className="serif text-lg font-bold text-[#1F2937]">
                        Shipping Address
                      </h2>
                      <p className="text-xs text-gray-500">
                        Where should we deliver your royal parcel?
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="chk-full-name"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-700"
                      >
                        Full Name *
                      </label>
                      <input
                        id="chk-full-name"
                        type="text"
                        value={form.full_name}
                        onChange={(e) => handleChange("full_name", e.target.value)}
                        placeholder="e.g. Priya Rathore"
                        className="w-full rounded-xl border border-gray-200 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#7A1C24] focus:bg-white"
                      />
                      {fieldErrors.full_name && (
                        <p className="mt-1 text-xs text-red-600">
                          {fieldErrors.full_name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="chk-phone"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-700"
                      >
                        Mobile Number *
                      </label>
                      <input
                        id="chk-phone"
                        type="tel"
                        value={form.phone}
                        onChange={(e) => handleChange("phone", e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full rounded-xl border border-gray-200 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#7A1C24] focus:bg-white"
                      />
                      {fieldErrors.phone && (
                        <p className="mt-1 text-xs text-red-600">
                          {fieldErrors.phone}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="chk-addr1"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-700"
                      >
                        Address Line 1 *
                      </label>
                      <input
                        id="chk-addr1"
                        type="text"
                        value={form.address_line1}
                        onChange={(e) =>
                          handleChange("address_line1", e.target.value)
                        }
                        placeholder="House / Flat No., Building, Street"
                        className="w-full rounded-xl border border-gray-200 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#7A1C24] focus:bg-white"
                      />
                      {fieldErrors.address_line1 && (
                        <p className="mt-1 text-xs text-red-600">
                          {fieldErrors.address_line1}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="chk-addr2"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-700"
                      >
                        Landmark / Address Line 2 (Optional)
                      </label>
                      <input
                        id="chk-addr2"
                        type="text"
                        value={form.address_line2}
                        onChange={(e) =>
                          handleChange("address_line2", e.target.value)
                        }
                        placeholder="Near landmark, colony, or sector"
                        className="w-full rounded-xl border border-gray-200 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#7A1C24] focus:bg-white"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="chk-city"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-700"
                      >
                        City *
                      </label>
                      <input
                        id="chk-city"
                        type="text"
                        value={form.city}
                        onChange={(e) => handleChange("city", e.target.value)}
                        placeholder="Jaipur"
                        className="w-full rounded-xl border border-gray-200 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#7A1C24] focus:bg-white"
                      />
                      {fieldErrors.city && (
                        <p className="mt-1 text-xs text-red-600">
                          {fieldErrors.city}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="chk-state"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-700"
                      >
                        State *
                      </label>
                      <input
                        id="chk-state"
                        type="text"
                        value={form.state}
                        onChange={(e) => handleChange("state", e.target.value)}
                        placeholder="Rajasthan"
                        className="w-full rounded-xl border border-gray-200 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#7A1C24] focus:bg-white"
                      />
                      {fieldErrors.state && (
                        <p className="mt-1 text-xs text-red-600">
                          {fieldErrors.state}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="chk-pincode"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-700"
                      >
                        Pincode *
                      </label>
                      <input
                        id="chk-pincode"
                        type="text"
                        maxLength={6}
                        value={form.pincode}
                        onChange={(e) =>
                          handleChange(
                            "pincode",
                            e.target.value.replace(/[^\d]/g, "")
                          )
                        }
                        placeholder="302001"
                        className="w-full rounded-xl border border-gray-200 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#7A1C24] focus:bg-white"
                      />
                      {fieldErrors.pincode && (
                        <p className="mt-1 text-xs text-red-600">
                          {fieldErrors.pincode}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="chk-notes"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-700"
                      >
                        Delivery Notes (Optional)
                      </label>
                      <input
                        id="chk-notes"
                        type="text"
                        value={form.notes}
                        onChange={(e) => handleChange("notes", e.target.value)}
                        placeholder="Call before delivery, gift wrap..."
                        className="w-full rounded-xl border border-gray-200 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#7A1C24] focus:bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Payment Method Selector */}
                <div className="rounded-2xl border border-[#C59D5F]/30 bg-white p-6 shadow-sm">
                  <div className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-4">
                    <ShieldCheck className="h-5 w-5 text-[#7A1C24]" />
                    <div>
                      <h2 className="serif text-lg font-bold text-[#1F2937]">
                        Payment Method
                      </h2>
                      <p className="text-xs text-gray-500">
                        Select how you prefer to pay
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label
                      className={`flex items-start gap-3.5 rounded-xl border-2 p-4 transition ${
                        !isUpiEnabled
                          ? "cursor-not-allowed border-gray-200 bg-gray-50 opacity-65"
                          : paymentMethod === "UPI"
                          ? "cursor-pointer border-[#7A1C24] bg-[#7A1C24]/[0.03]"
                          : "cursor-pointer border-gray-200 bg-white hover:border-[#C59D5F]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment_method"
                        value="UPI"
                        disabled={!isUpiEnabled}
                        checked={paymentMethod === "UPI"}
                        onChange={() => {
                          setPaymentMethod("UPI");
                          setSubmitError("");
                        }}
                        className="mt-1 h-4 w-4 accent-[#7A1C24]"
                      />
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-sm font-bold text-[#1F2937]">
                            <QrCode className="h-4 w-4 text-[#7A1C24]" />
                            Pay via UPI (QR / GPay / PhonePe / Paytm)
                          </span>
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                            {isUpiEnabled ? "Instant, Zero Fee" : "Unavailable"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-gray-600">
                          Scan dynamic UPI QR or pay via any UPI app and submit your
                          12-digit UTR reference number.
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex cursor-pointer items-start gap-3.5 rounded-xl border-2 p-4 transition ${
                        paymentMethod === "COD"
                          ? "border-[#7A1C24] bg-[#7A1C24]/[0.03]"
                          : "border-gray-200 bg-white hover:border-[#C59D5F]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment_method"
                        value="COD"
                        checked={paymentMethod === "COD"}
                        onChange={() => {
                          setPaymentMethod("COD");
                          setSubmitError("");
                        }}
                        className="mt-1 h-4 w-4 accent-[#7A1C24]"
                      />
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#1F2937]">
                            Cash on Delivery (COD)
                          </span>
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                            Pay at Doorstep
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-gray-600">
                          Pay with cash directly when your parcel arrives.
                        </p>
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Right Column: Order Summary */}
              <div className="min-w-0 lg:col-span-5">
                <div className="sticky top-24 rounded-2xl border border-[#C59D5F]/35 bg-white p-6 shadow-sm">
                  <h2 className="serif border-b border-gray-100 pb-4 text-lg font-bold text-[#1F2937]">
                    Order Summary ({cartCount} item{cartCount !== 1 ? "s" : ""})
                  </h2>

                  <div className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1">
                    {cartItems.map((item) => (
                      <div
                        key={item.variant_id}
                        className="flex items-start gap-3 border-b border-gray-100 pb-3 last:border-b-0"
                      >
                        <SafeImage
                          src={resolveImageUrl(item.image_url)}
                          alt={item.title}
                          loading="lazy"
                          className="h-16 w-14 shrink-0 rounded-lg border border-gray-200 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[#1F2937]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs text-gray-500">
                            {[
                              item.size && `Size: ${item.size}`,
                              item.color && `Color: ${item.color}`,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "Standard"}
                          </p>
                          <p className="mt-1 text-xs text-gray-600">
                            Qty {item.quantity} × {formatPrice(item.unit_price)}
                          </p>
                        </div>
                        <p className="shrink-0 text-sm font-bold text-[#1F2937]">
                          {formatPrice(item.unit_price * item.quantity)}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 space-y-2 border-t border-gray-100 pt-4 text-sm">
                    <div className="flex items-center justify-between text-gray-600">
                      <span>Subtotal</span>
                      <span className="font-medium text-gray-900">
                        {formatPrice(subtotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-gray-600">
                      <span className="flex items-center gap-1.5">
                        <Truck className="h-4 w-4 text-emerald-700" />
                        Shipping
                      </span>
                      <span className="font-semibold text-emerald-700">FREE</span>
                    </div>
                    <div className="flex items-center justify-between border-t border-dashed border-gray-200 pt-3 text-base font-bold text-[#1F2937]">
                      <span>Total Payable</span>
                      <span className="text-lg text-[#7A1C24]">
                        {formatPrice(subtotal)}
                      </span>
                    </div>
                  </div>

                  {submitError && (
                    <div
                      role="alert"
                      className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#7A1C24] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#5f141a] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      "Placing Order..."
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Place Order · {formatPrice(subtotal)}
                      </>
                    )}
                  </button>

                  <p className="mt-3 text-center text-[11px] text-gray-500">
                    100% Authentic Craftsmanship · Easy 7-Day Returns
                  </p>
                </div>
              </div>
            </form>
          )}
        </div>
      </section>
    </StoreLayout>
  );
}
