import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { CheckCircle2, Package, ShoppingBag, Truck } from "lucide-react";
import SafeImage from "../components/common/SafeImage";
import StoreLayout from "../components/layout/StoreLayout";
import { useAuth } from "../context/AuthContext";
import { extractApiError, getOrderById } from "../services/orderService";
import { resolveImageUrl } from "../services/storeService";
import { formatPrice } from "../utils/format";

export default function OrderSuccessPage() {
  const { orderId } = useParams();
  const location = useLocation();
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [error, setError] = useState("");

  useEffect(() => {
    if (location.state?.order || !orderId || authLoading || !isAuthenticated) {
      if (!location.state?.order && !authLoading && !isAuthenticated) {
        setLoading(false);
      }
      return undefined;
    }

    let active = true;
    async function loadOrder() {
      setLoading(true);
      setError("");
      try {
        const data = await getOrderById(orderId);
        if (active) setOrder(data);
      } catch (err) {
        if (active) {
          setError(extractApiError(err, "Unable to load order details."));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadOrder();
    return () => {
      active = false;
    };
  }, [orderId, location.state?.order, authLoading, isAuthenticated]);

  const addr = order?.shipping_address || {};

  return (
    <StoreLayout>
      <section
        className="section-pad overflow-x-hidden"
        style={{ backgroundColor: "#FAF8F5" }}
      >
        <div className="container-narrow min-w-0">
          {loading ? (
            <div className="mx-auto max-w-3xl animate-pulse rounded-2xl border border-[#C59D5F]/35 bg-white p-8 shadow-sm">
              <div className="mx-auto h-14 w-14 rounded-full bg-[#efe9df]" />
              <div className="mx-auto mt-4 h-7 w-2/3 rounded bg-[#efe9df]" />
              <div className="mx-auto mt-3 h-4 w-1/3 rounded bg-[#efe9df]" />
              <div className="mt-8 space-y-3">
                <div className="h-16 w-full rounded-xl bg-[#efe9df]" />
                <div className="h-16 w-full rounded-xl bg-[#efe9df]" />
              </div>
            </div>
          ) : error || !order ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-[#C59D5F]/35 bg-white p-8 text-center shadow-sm">
              <p className="serif text-xl font-bold text-[#1F2937]">
                {error || "Order details unavailable"}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  to="/orders"
                  className="btn-primary"
                  style={{ textDecoration: "none" }}
                >
                  View My Orders
                </Link>
                <Link
                  to="/"
                  className="btn-ghost"
                  style={{ textDecoration: "none" }}
                >
                  Continue Shopping
                </Link>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-[#C59D5F]/40 bg-white shadow-sm">
              {/* Top Banner */}
              <div className="border-b border-gray-100 bg-gradient-to-r from-[#7A1C24] to-[#9b2c35] px-6 py-8 text-center text-white">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white/15">
                  <CheckCircle2 className="h-8 w-8 text-[#F5D07B]" />
                </div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#F5D07B]">
                  Order Confirmed
                </p>
                <h1 className="serif mt-1 text-2xl font-bold sm:text-3xl">
                  Thank you for shopping with Karani Paridhan!
                </h1>
                <p className="mt-2 text-sm text-white/90">
                  Order Number:{" "}
                  <span className="rounded-md bg-white/15 px-2.5 py-0.5 font-mono font-bold text-[#F5D07B]">
                    {order.order_number}
                  </span>
                </p>
              </div>

              <div className="space-y-6 p-6 sm:p-8">
                {/* Summary Pills */}
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-gray-100 bg-[#FAF8F5] p-4 sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      Status
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[#7A1C24]">
                      {order.order_status}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      Payment
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-gray-900">
                      {order.payment_method} ({order.payment_status})
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      Total Amount
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-gray-900">
                      {formatPrice(order.total_amount)}
                    </p>
                  </div>
                </div>

                {/* Ordered Items */}
                <div>
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-gray-700">
                    <Package className="h-4 w-4 text-[#7A1C24]" />
                    Ordered Items
                  </h2>
                  <div className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                    {(order.items || []).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-4 p-3.5"
                      >
                        {item.image_url ? (
                          <SafeImage
                            src={resolveImageUrl(item.image_url)}
                            alt={item.product_title}
                            loading="lazy"
                            className="h-14 w-12 shrink-0 rounded-lg border border-gray-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-12 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-400">
                            <ShoppingBag className="h-5 w-5" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-gray-900">
                            {item.product_title}
                          </p>
                          <p className="text-xs text-gray-500">
                            {item.variant_info}
                          </p>
                          <p className="text-xs text-gray-600">
                            Qty {item.quantity} × {formatPrice(item.unit_price)}
                          </p>
                        </div>
                        <p className="text-sm font-bold text-gray-900">
                          {formatPrice(item.line_total)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Delivery Info */}
                <div className="flex flex-col gap-3 rounded-xl border border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-gray-500">
                      Delivering To
                    </p>
                    <p className="mt-1 text-sm font-semibold text-gray-900">
                      {addr.full_name} · {addr.phone}
                    </p>
                    <p className="text-xs text-gray-600">
                      {[
                        addr.address_line1,
                        addr.address_line2,
                        addr.city,
                        addr.state,
                        addr.pincode,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                    <Truck className="h-4 w-4 shrink-0" />
                    Dispatches within 24–48 hrs
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Link
                    to="/orders"
                    className="rounded-xl bg-[#7A1C24] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5e141b]"
                    style={{ textDecoration: "none" }}
                  >
                    View My Orders
                  </Link>
                  <Link
                    to="/"
                    className="rounded-xl border border-[#C59D5F] px-6 py-3 text-sm font-semibold text-[#7A1C24] transition hover:bg-[#FAF8F5]"
                    style={{ textDecoration: "none" }}
                  >
                    Continue Shopping
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </StoreLayout>
  );
}
