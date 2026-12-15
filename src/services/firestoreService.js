/**
 * firestoreService.js — Karni Paridhan
 * Centralized Firestore CRUD layer.
 * All components should go through these helpers instead of
 * calling Firestore SDK directly.
 *
 * Collections:
 *  - users      → user profiles
 *  - orders     → customer orders
 *  - products   → product catalog (admin-managed)
 *  - categories → product categories (admin-managed)
 */
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  getCountFromServer,
} from "firebase/firestore";
import { db } from "../config/firebase";

// ─── Collection References ───────────────────────────────────────────────────
const usersCol      = collection(db, "users");
const ordersCol     = collection(db, "orders");
const productsCol   = collection(db, "products");
const categoriesCol = collection(db, "categories");

// ═══════════════════════════════════════════════════════════════════════════
// USERS
// ═══════════════════════════════════════════════════════════════════════════

/** Create or overwrite a user profile document (keyed by UID or custom ID). */
export async function createUserProfile(uid, data) {
  await setDoc(doc(db, "users", uid), {
    ...data,
    uid,
    created_at: serverTimestamp(),
  });
}

/** Fetch a single user profile by UID. Returns null if not found. */
export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? { uid: snap.id, ...snap.data() } : null;
}

/** Find a user by email or phone in Firestore. */
export async function findUserByEmailOrPhone(identifier) {
  try {
    const clean = identifier.trim().toLowerCase();
    // 1. Query by email
    const qEmail = query(usersCol, where("email", "==", clean));
    const snapEmail = await getDocs(qEmail);
    if (!snapEmail.empty) {
      const d = snapEmail.docs[0];
      return { uid: d.id, ...d.data() };
    }

    // 2. Query by phone
    const qPhone = query(usersCol, where("phone", "==", clean));
    const snapPhone = await getDocs(qPhone);
    if (!snapPhone.empty) {
      const d = snapPhone.docs[0];
      return { uid: d.id, ...d.data() };
    }
  } catch (err) {
    console.warn("[findUserByEmailOrPhone] Firestore query fallback:", err);
  }
  return null;
}

/** Update partial fields in a user profile. */
export async function updateUserProfile(uid, data) {
  await updateDoc(doc(db, "users", uid), {
    ...data,
    updated_at: serverTimestamp(),
  });
}

/** Fetch all users (admin use). */
export async function getAllUsers() {
  try {
    const snap = await getDocs(query(usersCol, orderBy("created_at", "desc")));
    return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
  } catch {
    return [];
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// ORDERS
// ═══════════════════════════════════════════════════════════════════════════

/** Create a new order document. Returns the Firestore document ID. */
export async function createOrder(orderData) {
  const ref = await addDoc(ordersCol, {
    ...orderData,
    status: orderData.status || "pending",
    created_at: serverTimestamp(),
  });
  // Also patch the doc with its own firestoreId for convenience
  await updateDoc(ref, { firestoreId: ref.id });
  return ref.id;
}

/** Fetch all orders for a specific user (by uid). */
export async function getUserOrders(uid) {
  const q = query(
    ordersCol,
    where("user_uid", "==", uid),
    orderBy("created_at", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ firestoreId: d.id, ...d.data() }));
}

/**
 * Fetch ALL orders (admin).
 * Optional: pass { status, search } to filter.
 */
export async function getAllOrders({ status, search } = {}) {
  let q = query(ordersCol, orderBy("created_at", "desc"));
  if (status && status !== "all") {
    q = query(ordersCol, where("status", "==", status), orderBy("created_at", "desc"));
  }
  const snap = await getDocs(q);
  let results = snap.docs.map(d => ({ firestoreId: d.id, ...d.data() }));
  if (search) {
    const s = search.toLowerCase();
    results = results.filter(
      o =>
        o.order_id?.toLowerCase().includes(s) ||
        o.customer_name?.toLowerCase().includes(s) ||
        o.customer_phone?.includes(s) ||
        o.customer_email?.toLowerCase().includes(s)
    );
  }
  return results;
}

/** Update order status + tracking info. */
export async function updateOrderStatus(firestoreId, data) {
  await updateDoc(doc(db, "orders", firestoreId), {
    ...data,
    updated_at: serverTimestamp(),
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// PRODUCTS (Admin Managed)
// ═══════════════════════════════════════════════════════════════════════════

/** Get all products from Firestore. */
export async function getAllProducts() {
  const snap = await getDocs(query(productsCol, orderBy("created_at", "desc")));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

/** Add a new product. */
export async function addProduct(data) {
  const ref = await addDoc(productsCol, {
    ...data,
    created_at: serverTimestamp(),
  });
  return ref.id;
}

/** Update an existing product. */
export async function updateProduct(id, data) {
  await updateDoc(doc(db, "products", id), {
    ...data,
    updated_at: serverTimestamp(),
  });
}

/** Delete a product. */
export async function deleteProduct(id) {
  await deleteDoc(doc(db, "products", id));
}

// ═══════════════════════════════════════════════════════════════════════════
// CATEGORIES (Admin Managed)
// ═══════════════════════════════════════════════════════════════════════════

/** Get all categories. */
export async function getAllCategories() {
  const snap = await getDocs(query(categoriesCol, orderBy("created_at", "desc")));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

/** Add a new category. */
export async function addCategory(data) {
  const ref = await addDoc(categoriesCol, {
    ...data,
    created_at: serverTimestamp(),
  });
  return ref.id;
}

/** Delete a category. */
export async function deleteCategory(id) {
  await deleteDoc(doc(db, "categories", id));
}

// ═══════════════════════════════════════════════════════════════════════════
// ADMIN STATS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Compute dashboard stats.
 * Returns: { total_users, total_orders, total_revenue, pending_orders,
 *            total_products, total_categories, recent_users, recent_orders }
 */
export async function getAdminStats() {
  try {
    const [
      usersSnap,
      ordersSnap,
      productsSnap,
      categoriesSnap,
      pendingSnap,
    ] = await Promise.all([
      getCountFromServer(usersCol),
      getDocs(query(ordersCol, orderBy("created_at", "desc"))),
      getCountFromServer(productsCol),
      getCountFromServer(categoriesCol),
      getDocs(query(ordersCol, where("status", "==", "pending"))),
    ]);

    const allOrders = ordersSnap.docs.map(d => ({ firestoreId: d.id, ...d.data() }));
    const total_revenue = allOrders.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);

    // Recent 5
    const recent_orders = allOrders.slice(0, 5);

    const usersSnap2 = await getDocs(query(usersCol, orderBy("created_at", "desc")));
    const recent_users = usersSnap2.docs.slice(0, 5).map(d => ({ uid: d.id, ...d.data() }));

    return {
      total_users:       usersSnap.data().count,
      total_orders:      allOrders.length,
      total_revenue,
      pending_orders:    pendingSnap.docs.length,
      total_products:    productsSnap.data().count,
      total_categories:  categoriesSnap.data().count,
      recent_users,
      recent_orders,
    };
  } catch (err) {
    console.error("[getAdminStats] Error:", err);
    return {
      total_users: 0, total_orders: 0, total_revenue: 0,
      pending_orders: 0, total_products: 0, total_categories: 0,
      recent_users: [], recent_orders: [],
    };
  }
}
