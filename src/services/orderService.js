import { extractApiError } from "../utils/errors";
import api from "./api";

export { extractApiError };

export async function placeOrder(payload) {
  const { data } = await api.post("/orders", payload);
  return data;
}

export async function getMyOrders({ page = 1, limit = 10, signal } = {}) {
  const { data } = await api.get("/orders/my", {
    params: { page, limit },
    signal,
  });
  return {
    items: Array.isArray(data?.items) ? data.items : [],
    total: Number(data?.total ?? 0),
    page: Number(data?.page ?? page),
    limit: Number(data?.limit ?? limit),
  };
}

export async function getOrderById(orderId, { signal } = {}) {
  const { data } = await api.get(`/orders/${orderId}`, { signal });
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
