import api from "./api";

export function extractApiError(
  error,
  fallback = "Something went wrong. Please try again."
) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0];
    if (typeof first?.msg === "string") {
      return first.msg.replace(/^Value error,\s*/i, "");
    }
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
}

export async function placeOrder(payload) {
  const { data } = await api.post("/orders", payload);
  return data;
}

export async function getMyOrders({ page = 1, limit = 10 } = {}) {
  const { data } = await api.get("/orders/my", { params: { page, limit } });
  return {
    items: Array.isArray(data?.items) ? data.items : [],
    total: Number(data?.total ?? 0),
    page: Number(data?.page ?? page),
    limit: Number(data?.limit ?? limit),
  };
}

export async function getOrderById(orderId) {
  const { data } = await api.get(`/orders/${orderId}`);
  return data;
}

export async function cancelMyOrder(orderId) {
  const { data } = await api.post(`/orders/${orderId}/cancel`);
  return data;
}

export async function submitOrderUtr(orderId, utrNumber) {
  const { data } = await api.post(`/orders/${orderId}/submit-utr`, {
    utr_number: utrNumber,
  });
  return data;
}
