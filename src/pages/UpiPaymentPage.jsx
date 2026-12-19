import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { QRCodeCanvas } from "qrcode.react";
import toast from "react-hot-toast";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  ExternalLink,
  Lock,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import StoreLayout from "../components/layout/StoreLayout";
import { useAuth } from "../context/AuthContext";
import {
  extractApiError,
  getOrderById,
  submitOrderUtr,
} from "../services/orderService";
import { sanitizeUpiIntentUrl } from "../utils/errors";
import { formatPrice } from "../utils/format";

export default function UpiPaymentPage() {
  const { orderId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading, openAuthModal } = useAuth();

  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order?.upi_intent_url);
  const [loadError, setLoadError] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [utrNumber, setUtrNumber] = useState("");
  const [utrError, setUtrError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setLoading(false);
      openAuthModal({
        title: "Sign in to Pay",
        subtitle: "Sign in to view your order UPI QR and submit payment proof.",
      });
      return;
    }

    if (
      location.state?.order?.upi_intent_url &&
      location.state?.order?.id === orderId
    ) {
      setLoading(false);
      return;
    }

    let active = true;
    async function loadOrder() {
      setLoading(true);
      setLoadError("");
      try {
        const fresh = await getOrderById(orderId);
        if (active) setOrder(fresh);
      } catch (err) {
        if (active) {
          setLoadError(extractApiError(err, "Unable to load UPI payment details."));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadOrder();
    return () => {
      active = false;
    };
  }, [orderId, authLoading, isAuthenticated, location.state?.order, openAuthModal]);

  async function handleCopyUpiId() {
    const upiId = order?.merchant_upi_id;
    if (!upiId) return;
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      toast.success("UPI ID copied!");
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      toast.error("Could not copy UPI ID.");
    }
  }

  async function handleUtrSubmit(e) {
    e.preventDefault();
    const cleaned = utrNumber.replace(/\s+/g, "").toUpperCase();
    if (!/^[A-Z0-9]{12}$/.test(cleaned)) {
      setUtrError(
        "Please enter a valid 12-character alphanumeric/numeric UPI UTR number."
      );
      return;
    }

    setSubmitting(true);
    setUtrError("");
    try {
      await submitOrderUtr(orderId, cleaned);
      toast.success("Payment proof submitted!");
      navigate("/orders", {
        replace: true,
        state: {
          paymentSubmittedBanner:
            "Payment proof submitted! Your order will be confirmed once verified.",
        },
      });
    } catch (err) {
      const msg = extractApiError(err, "Failed to submit UTR number.");
      setUtrError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  const canPayOrResubmit =
    order &&
    order.payment_method === "UPI" &&
    (order.payment_status === "PENDING" || order.payment_status === "REJECTED") &&
    order.order_status !== "CANCELLED";

  return (
    <StoreLayout>
      <div className="inner-page-hero">
        <div className="container-narrow">
          <span className="eyebrow">UPI Instant Payment</span>
          <h1 className="inner-page-title serif">Scan &amp; Pay via UPI</h1>
          <p className="inner-page-sub">
            Zero transaction fee · Supports Google Pay, PhonePe, Paytm &amp; BHIM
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
                Please sign in to access your order&apos;s UPI payment QR code.
              </p>
              <button
                type="button"
                className="btn-primary mt-6"
                onClick={() =>
                  openAuthModal({
                    title: "Sign in to Pay",
                    subtitle: "Sign in to view your UPI QR code.",
                  })
                }
              >
                Sign In / Register
              </button>
            </div>
          ) : loading ? (
            <div className="mx-auto max-w-2xl animate-pulse overflow-hidden rounded-2xl border border-[#C59D5F]/35 bg-white p-8 shadow-sm">
              <div className="h-14 w-full rounded-xl bg-[#efe9df]" />
              <div className="mx-auto mt-6 h-[220px] w-[220px] rounded-2xl bg-[#efe9df]" />
              <div className="mt-6 h-12 w-full rounded-xl bg-[#efe9df]" />
            </div>
          ) : loadError || !order ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
              <AlertCircle className="mx-auto mb-3 h-8 w-8 text-red-600" />
              <p className="text-sm font-semibold text-red-700">
                {loadError || "Order not found."}
              </p>
              <Link
                to="/orders"
                className="btn-primary mt-5 inline-block"
                style={{ textDecoration: "none" }}
              >
                Go to My Orders
              </Link>
            </div>
          ) : (
            <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-[#C59D5F]/40 bg-white shadow-sm">
              {/* Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 bg-gradient-to-r from-[#7A1C24] to-[#9b2c35] px-6 py-5 text-white">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#F5D07B]">
                    Order Number
                  </p>
                  <p className="font-mono text-lg font-bold">
                    {order.order_number}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#F5D07B]">
                    Payable Amount
                  </p>
                  <p className="text-2xl font-bold">
                    {formatPrice(order.total_amount)}
                  </p>
                </div>
              </div>

              <div className="space-y-6 p-6 sm:p-8">
                {order.payment_status === "REJECTED" && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    <div>
                      <p className="font-bold">Previous UTR Verification Rejected</p>
                      <p className="mt-0.5">
                        Please verify your UPI transaction and submit the correct
                        12-character UTR number below.
                      </p>
                    </div>
                  </div>
                )}

                {!canPayOrResubmit ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center">
                    <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-700" />
                    <p className="text-sm font-bold text-emerald-900">
                      Payment Status: {order.payment_status}
                    </p>
                    {order.utr_number && (
                      <p className="mt-1 font-mono text-xs text-emerald-800">
                        UTR: {order.utr_number}
                      </p>
                    )}
                    <Link
                      to="/orders"
                      className="btn-primary mt-4 inline-block"
                      style={{ textDecoration: "none" }}
                    >
                      View My Orders
                    </Link>
                  </div>
                ) : (
                  <>
                    {/* Dynamic QR Section */}
                    <div className="flex flex-col items-center rounded-2xl border border-[#C59D5F]/35 bg-[#FAF8F5] p-6 text-center">
                      <div className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#7A1C24]">
                        <QrCode className="h-4 w-4" />
                        Scan with Any UPI App
                      </div>

                      {order.upi_intent_url ? (
                        <div className="max-w-full rounded-2xl border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
                          <QRCodeCanvas
                            value={order.upi_intent_url}
                            size={200}
                            bgColor="#FFFFFF"
                            fgColor="#1F2937"
                            level="M"
                            includeMargin
                            style={{ maxWidth: "100%", height: "auto" }}
                          />
                        </div>
                      ) : (
                        <div className="flex h-[220px] w-[220px] max-w-full items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white p-4 text-xs text-gray-500">
                          UPI QR unavailable — use merchant UPI ID below.
                        </div>
                      )}

                      {order.merchant_upi_id && (
                        <div className="mt-4 flex max-w-full flex-wrap items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2">
                          <span className="text-xs text-gray-500">UPI ID:</span>
                          <span className="break-all font-mono text-xs font-bold text-gray-900">
                            {order.merchant_upi_id}
                          </span>
                          <button
                            type="button"
                            onClick={handleCopyUpiId}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#7A1C24]/10 px-2.5 py-1 text-[11px] font-semibold text-[#7A1C24] transition hover:bg-[#7A1C24]/20"
                          >
                            {copiedUpi ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy UPI ID
                              </>
                            )}
                          </button>
                        </div>
                      )}

                      {sanitizeUpiIntentUrl(order.upi_intent_url) && (
                        <a
                          href={sanitizeUpiIntentUrl(order.upi_intent_url)}
                          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#7A1C24] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#5f141a]"
                          style={{ textDecoration: "none" }}
                        >
                          <ExternalLink className="h-4 w-4" />
                          Pay via UPI App
                        </a>
                      )}
                    </div>

                    {/* UTR Submission Form */}
                    <form
                      onSubmit={handleUtrSubmit}
                      className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5"
                    >
                      <div className="flex items-start gap-2.5">
                        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#7A1C24]" />
                        <div>
                          <h2 className="serif text-base font-bold text-[#1F2937]">
                            Submit Payment Proof (UTR)
                          </h2>
                          <p className="text-xs text-gray-500">
                            After completing payment in GPay / PhonePe / Paytm, enter
                            the 12-character UTR / Transaction Reference Number.
                          </p>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="upi-utr-input"
                          className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-700"
                        >
                          12-Digit UTR / Reference Number *
                        </label>
                        <input
                          id="upi-utr-input"
                          type="text"
                          value={utrNumber}
                          onChange={(e) => {
                            setUtrNumber(e.target.value.toUpperCase());
                            setUtrError("");
                          }}
                          placeholder="e.g. 412345678901"
                          maxLength={16}
                          className="w-full rounded-xl border border-gray-200 bg-[#FAF8F5] px-4 py-3 font-mono text-sm font-semibold tracking-wider text-gray-900 outline-none transition focus:border-[#7A1C24] focus:bg-white"
                        />
                        {utrError && (
                          <p className="mt-1.5 text-xs font-medium text-red-600">
                            {utrError}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <Link
                          to="/orders"
                          className="text-xs font-semibold text-gray-500 hover:text-[#7A1C24]"
                          style={{ textDecoration: "none" }}
                        >
                          Pay Later from My Orders
                        </Link>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#7A1C24] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#5f141a] disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {submitting
                            ? "Submitting..."
                            : "Submit Payment Proof"}
                        </button>
                      </div>
                    </form>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </StoreLayout>
  );
}
