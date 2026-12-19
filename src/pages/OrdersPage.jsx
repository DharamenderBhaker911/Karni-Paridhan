import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  MapPin,
  Package,
  QrCode,
  RefreshCw,
  ShoppingBag,
  Truck,
  XCircle,
} from "lucide-react";
import SafeImage from "../components/common/SafeImage";
import StoreLayout from "../components/layout/StoreLayout";
import { useAuth } from "../context/AuthContext";
import {
  cancelMyOrder,
  extractApiError,
  getMyOrders,
} from "../services/orderService";
import { resolveImageUrl } from "../services/storeService";
import { formatPrice } from "../utils/format";

const ORDER_STATUS_BADGE = {
  PLACED: {
    label: "Placed",
    classes: "bg-amber-100 text-amber-800 border-amber-200",
  },
  CONFIRMED: {
    label: "Confirmed",
    classes: "bg-indigo-100 text-indigo-800 border-indigo-200",
  },
  PACKED: {
    label: "Packed",
    classes: "bg-purple-100 text-purple-800 border-purple-200",
  },
  SHIPPED: {
    label: "Shipped",
    classes: "bg-blue-100 text-blue-800 border-blue-200",
  },
  DELIVERED: {
    label: "Delivered",
    classes: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  CANCELLED: {
    label: "Cancelled",
    classes: "bg-red-100 text-red-700 border-red-200",
  },
};

const PAYMENT_STATUS_BADGE = {
  PENDING: "bg-amber-50 text-amber-800 ring-amber-200",
  PENDING_VERIFICATION: "bg-amber-100 text-amber-900 ring-amber-300",
  PAID: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  REJECTED: "bg-red-100 text-red-700 ring-red-200",
  REFUNDED: "bg-slate-100 text-slate-700 ring-slate-200",
};

export default function OrdersPage() {
  const location = useLocation();
  const { isAuthenticated, loading: authLoading, openAuthModal } = useAuth();
  const [paymentBanner, setPaymentBanner] = useState(
    location.state?.paymentSubmittedBanner || ""
  );

  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const limit = 10;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const controllerRef = useRef(null);

  const loadOrders = useCallback(async () => {
    controllerRef.current?.abort();
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    controllerRef.current = controller;

    setLoading(true);
    setError("");
    try {
      const res = await getMyOrders({ page, limit, signal: controller.signal });
      if (controller.signal.aborted) return;
      setOrders(res.items);
      setTotal(res.total);
    } catch (err) {
      if (controller.signal.aborted || err?.name === "CanceledError") return;
      setError(extractApiError(err, "Unable to load your orders."));
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [isAuthenticated, page]);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setLoading(false);
      openAuthModal({
        title: "Sign in to View Orders",
        subtitle: "Sign in to track and manage your Karani Paridhan orders.",
      });
      return;
    }
    loadOrders();
    return () => {
      controllerRef.current?.abort();
    };
  }, [authLoading, isAuthenticated, loadOrders, openAuthModal]);

  async function handleConfirmCancel(orderId) {
    setCancellingId(orderId);
    try {
      const updated = await cancelMyOrder(orderId);
      setOrders((prev) =>
        prev.map((ord) => (ord.id === orderId ? updated : ord))
      );
      setConfirmCancelId(null);
      toast.success("Order cancelled and stock restored.");
    } catch (err) {
      toast.error(extractApiError(err, "Could not cancel order."));
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <StoreLayout>
      <div className="inner-page-hero">
        <div className="container-narrow">
          <span className="eyebrow">Your Account</span>
          <h1 className="inner-page-title serif">My Orders</h1>
          <p className="inner-page-sub">
            Track deliveries, view order details, or cancel pending orders.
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
                Sign In to View Your Orders
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                Access your order history, shipment tracking, and invoices.
              </p>
              <button
                type="button"
                className="btn-primary mt-6"
                onClick={() =>
                  openAuthModal({
                    title: "Sign in to View Orders",
                    subtitle: "Sign in to access your order history.",
                  })
                }
              >
                Sign In / Register
              </button>
            </div>
          ) : loading ? (
            <div className="space-y-4" aria-busy="true" aria-label="Loading orders">
              {Array.from({ length: 3 }, (_, idx) => (
                <div
                  key={idx}
                  className="animate-pulse overflow-hidden rounded-2xl border border-[#C59D5F]/30 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
                    <div className="h-5 w-40 rounded bg-[#efe9df]" />
                    <div className="h-6 w-24 rounded-full bg-[#efe9df]" />
                  </div>
                  <div className="mt-4 flex items-center gap-4">
                    <div className="h-16 w-14 rounded-lg bg-[#efe9df]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-2/3 rounded bg-[#efe9df]" />
                      <div className="h-3 w-1/3 rounded bg-[#efe9df]" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
              <AlertCircle className="mx-auto mb-2 h-8 w-8 text-red-600" />
              <p className="text-sm font-medium text-red-700">{error}</p>
              <button
                type="button"
                onClick={loadOrders}
                className="btn-primary mt-4"
              >
                Retry
              </button>
            </div>
          ) : orders.length === 0 ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-[#C59D5F]/35 bg-white p-8 text-center shadow-sm">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#7A1C24]/10 text-[#7A1C24]">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <h2 className="serif text-xl font-bold text-[#1F2937]">
                No Orders Yet
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                You haven&apos;t placed an order yet. Explore our latest ethnic
                collections.
              </p>
              <Link
                to="/"
                className="btn-primary mt-6 inline-block"
                style={{ textDecoration: "none" }}
              >
                Shop Collection
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              {paymentBanner && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm font-medium text-emerald-800 shadow-sm">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                    <span>{paymentBanner}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPaymentBanner("")}
                    className="rounded-lg px-2 py-1 text-xs font-bold hover:bg-emerald-100"
                  >
                    ✕
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-medium text-gray-600">
                  Showing {orders.length} of {total} order{total !== 1 ? "s" : ""}
                </p>
                <button
                  type="button"
                  onClick={loadOrders}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#C59D5F]/50 bg-white px-3.5 py-2 text-xs font-semibold text-[#7A1C24] transition hover:bg-[#FAF8F5]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh
                </button>
              </div>

              {orders.map((order) => {
                const badge = ORDER_STATUS_BADGE[order.order_status] || {
                  label: order.order_status,
                  classes: "bg-gray-100 text-gray-700 border-gray-200",
                };
                const canCancel =
                  order.order_status === "PLACED" ||
                  order.order_status === "CONFIRMED";
                const addr = order.shipping_address || {};
                const placedDate = new Date(order.created_at).toLocaleDateString(
                  "en-IN",
                  { day: "numeric", month: "short", year: "numeric" }
                );

                return (
                  <article
                    key={order.id}
                    className="overflow-hidden rounded-2xl border border-[#C59D5F]/35 bg-white shadow-sm"
                  >
                    {/* Card Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 bg-[#fdf8f2] px-5 py-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono text-sm font-bold text-[#7A1C24]">
                          {order.order_number}
                        </span>
                        <span className="text-xs text-gray-400">·</span>
                        <span className="text-xs text-gray-600">
                          Placed on {placedDate}
                        </span>
                        <span
                          className={`rounded-md px-2.5 py-0.5 text-[11px] font-bold ring-1 ${
                            PAYMENT_STATUS_BADGE[order.payment_status] ||
                            "bg-white text-gray-700 ring-gray-200"
                          }`}
                        >
                          {order.payment_method} ·{" "}
                          {order.payment_status === "PENDING_VERIFICATION"
                            ? "PENDING VERIFICATION"
                            : order.payment_status}
                        </span>
                        {order.utr_number && (
                          <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-gray-700 ring-1 ring-gray-200">
                            UTR: {order.utr_number}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded-full border px-3 py-1 text-xs font-bold ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                        <span className="text-base font-bold text-gray-900">
                          {formatPrice(order.total_amount)}
                        </span>
                      </div>
                    </div>

                    {/* Items List */}
                    <div className="divide-y divide-gray-100 px-5">
                      {(order.items || []).map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-4 py-3.5"
                        >
                          {item.image_url ? (
                            <SafeImage
                              src={resolveImageUrl(item.image_url)}
                              alt={item.product_title}
                              loading="lazy"
                              className="h-16 w-14 shrink-0 rounded-lg border border-gray-200 object-cover"
                            />
                          ) : (
                            <div className="flex h-16 w-14 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-400">
                              <Package className="h-5 w-5" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-gray-900">
                              {item.product_title}
                            </p>
                            <p className="mt-0.5 text-xs text-gray-500">
                              {item.variant_info}
                            </p>
                            <p className="mt-0.5 text-xs text-gray-600">
                              Qty {item.quantity} × {formatPrice(item.unit_price)}
                            </p>
                          </div>
                          <p className="text-sm font-bold text-gray-900">
                            {formatPrice(item.line_total)}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Shipping & Tracking Footer */}
                    <div className="flex flex-col gap-4 border-t border-gray-100 bg-gray-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1.5 text-xs text-gray-600">
                        <p className="flex items-start gap-1.5">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7A1C24]" />
                          <span>
                            <strong className="text-gray-800">
                              {addr.full_name}
                            </strong>{" "}
                            ({addr.phone}) —{" "}
                            {[
                              addr.address_line1,
                              addr.address_line2,
                              addr.city,
                              addr.state,
                              addr.pincode,
                            ]
                              .filter(Boolean)
                              .join(", ")}
                          </span>
                        </p>
                        {(order.tracking_id || order.courier_name) && (
                          <p className="flex items-center gap-1.5 font-semibold text-blue-700">
                            <Truck className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              Shipped via {order.courier_name || "Courier"} ·
                              Tracking ID:{" "}
                              <span className="font-mono">
                                {order.tracking_id || "Assigned soon"}
                              </span>
                            </span>
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap shrink-0 items-center gap-2">
                        {order.payment_method === "UPI" &&
                          (order.payment_status === "PENDING" ||
                            order.payment_status === "REJECTED") &&
                          order.order_status !== "CANCELLED" && (
                            <Link
                              to={`/pay/${order.id}`}
                              state={{ order }}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#7A1C24] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#5f141a]"
                              style={{ textDecoration: "none" }}
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              {order.payment_status === "REJECTED"
                                ? "Re-submit UTR"
                                : "Pay Now"}
                            </Link>
                          )}

                        {canCancel && (
                          <>
                            {confirmCancelId === order.id ? (
                              <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5">
                                <span className="text-xs font-semibold text-red-700">
                                  Cancel order?
                                </span>
                                <button
                                  type="button"
                                  disabled={cancellingId === order.id}
                                  onClick={() => handleConfirmCancel(order.id)}
                                  className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                                >
                                  {cancellingId === order.id
                                    ? "Cancelling..."
                                    : "Yes, Cancel"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelId(null)}
                                  className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50"
                                >
                                  Keep
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(order.id)}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                              >
                                <XCircle className="h-4 w-4" />
                                Cancel Order
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 disabled:opacity-50"
                  >
                    ← Previous
                  </button>
                  <span className="text-xs font-semibold text-gray-600">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 disabled:opacity-50"
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </StoreLayout>
  );
}
