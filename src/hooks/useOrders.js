/**
 * useOrders — TanStack Query hooks for order data
 * Orders are now stored in Firebase Firestore.
 * LocalStorage is kept as an offline fallback for guest users.
 *
 * @module hooks/useOrders
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { auth } from "../config/firebase";
import {
  createOrder as fsCreateOrder,
  getUserOrders as fsGetUserOrders,
  getAllOrders as fsGetAllOrders,
  updateOrderStatus as fsUpdateOrderStatus,
} from "../services/firestoreService";

export const orderKeys = {
  all:     ["orders"],
  local:   () => ["orders", "local"],
  backend: () => ["orders", "backend"],
};

// ── LocalStorage helpers (guest / offline fallback) ───────────────────────
const getLocalOrders = () => {
  try {
    const saved = localStorage.getItem("karni_orders");
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

const saveLocalOrder = (order) => {
  const currentOrders = getLocalOrders();
  const newOrder = {
    ...order,
    created_at: order.created_at || new Date().toISOString(),
  };
  localStorage.setItem("karni_orders", JSON.stringify([newOrder, ...currentOrders]));
  return newOrder;
};

const getActiveUser = () => {
  try {
    const raw = localStorage.getItem("karni_auth_user");
    if (raw) return JSON.parse(raw);
  } catch {}
  return auth?.currentUser ? { uid: auth.currentUser.uid, email: auth.currentUser.email } : null;
};

// ─────────────────────────────────────────────────────────────────────────────

/**
 * Fetch orders for the currently logged-in user.
 * Falls back to localStorage for guest/offline users.
 */
export function useUserOrders() {
  return useQuery({
    queryKey: orderKeys.local(),
    queryFn: async () => {
      const currentUser = getActiveUser();
      if (currentUser?.uid || currentUser?.email) {
        try {
          const orders = await fsGetUserOrders(currentUser.uid || currentUser.email);
          if (Array.isArray(orders) && orders.length > 0) {
            return orders;
          }
        } catch (err) {
          console.warn("[useUserOrders] Firestore error, falling back:", err);
        }
      }
      return getLocalOrders();
    },
    staleTime: 15_000,
  });
}

/**
 * All orders for admin panel.
 */
export function useAllOrders({ status = "all", search = "" } = {}) {
  return useQuery({
    queryKey: [...orderKeys.all, { status, search }],
    queryFn: async () => {
      const orders = await fsGetAllOrders({ status, search });
      return Array.isArray(orders) ? orders : [];
    },
    staleTime: 10_000,
  });
}

/**
 * Mutation: create a new order.
 * Saves to Firestore (if logged in) AND localStorage (always).
 */
export function useCreateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (orderData) => {
      // 1. Always save to localStorage (works for guests too)
      const localOrder = saveLocalOrder(orderData);

      // 2. If user is logged in, also push to Firestore
      const currentUser = getActiveUser();
      if (currentUser) {
        try {
          const payload = {
            order_id:        orderData.order_id,
            user_uid:        currentUser.uid || currentUser.email,
            customer_name:   orderData.customer_name   || currentUser.full_name || "Customer",
            customer_email:  orderData.customer_email  || currentUser.email || "",
            customer_phone:  orderData.customer_phone  || currentUser.phone || "",
            address:         orderData.address         || orderData.shipping_address || "",
            city:            orderData.city            || "",
            state:           orderData.state           || "Rajasthan",
            pincode:         orderData.pincode         || "",
            total_amount:    orderData.total_amount    || orderData.total || 0,
            subtotal:        orderData.subtotal        || orderData.total_amount || 0,
            gst_amount:      orderData.gst_amount      || 0,
            payment_method:  orderData.payment_method  || "UPI",
            items:           orderData.items           || (orderData.product_name
              ? [{ name: orderData.product_name, size: orderData.selected_size, qty: 1 }]
              : []),
            product_name:    orderData.product_name,
            selected_size:   orderData.selected_size,
            status:          "pending",
          };

          const firestoreId = await fsCreateOrder(payload);
          return { ...localOrder, firestoreId };
        } catch (e) {
          console.warn("[useCreateOrder] Firestore push failed:", e);
        }
      }

      return localOrder;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.local() });
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
    },
    onError: (error) => {
      console.error("[useCreateOrder] Error:", error);
      toast.error("Failed to save order. Please screenshot your order details.");
    },
  });
}

/**
 * Mutation: update order status (admin).
 */
export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status, courier_name, tracking_number, tracking_status_notes }) => {
      // id here is the Firestore document ID (firestoreId)
      await fsUpdateOrderStatus(id, {
        status,
        courier_name,
        tracking_number,
        tracking_status_notes,
      });
      return { id, status };
    },
    onSuccess: () => {
      toast.success("Order status and tracking updated!");
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      queryClient.invalidateQueries({ queryKey: orderKeys.local() });
    },
    onError: (error) => {
      console.error("[useUpdateOrderStatus] Error:", error);
      toast.error("Failed to update order status. Please try again.");
    },
  });
}
