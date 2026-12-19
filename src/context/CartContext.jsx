import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import toast from "react-hot-toast";

const CartContext = createContext(null);
const CART_STORAGE_KEY = "karni_cart";

function getCartItemKey(item) {
  if (item?.variant_id) return String(item.variant_id);
  return `${item?.product_id || item?.id || ""}-${item?.size || item?.selectedSize || ""}-${item?.color || item?.selectedColor || ""}`;
}

function normalizeCartItem(raw) {
  if (!raw || typeof raw !== "object") return null;

  const variants = Array.isArray(raw.variants) ? raw.variants : [];
  const matchedVariant =
    variants.find((v) => String(v.id) === String(raw.variant_id)) ||
    variants.find(
      (v) =>
        (!raw.size && !raw.selectedSize || v.size === (raw.size || raw.selectedSize)) &&
        (!raw.color && !raw.selectedColor || v.color === (raw.color || raw.selectedColor)) &&
        Number(v.stock_quantity ?? 0) > 0
    ) ||
    variants.find((v) => Number(v.stock_quantity ?? 0) > 0) ||
    variants[0];

  const productId = raw.product_id || raw.id;
  const variantId = raw.variant_id || raw.variantId || matchedVariant?.id || null;
  if (!productId || !variantId) return null;

  const rawMaxStock =
    raw.max_stock ?? matchedVariant?.stock_quantity ?? 99;
  const maxStock = Math.max(0, Number(rawMaxStock));
  const rawQty = Number(raw.quantity ?? raw.qty ?? 1);
  const quantity =
    maxStock > 0
      ? Math.max(1, Math.min(Number.isFinite(rawQty) ? rawQty : 1, maxStock))
      : Math.max(1, Number.isFinite(rawQty) ? rawQty : 1);

  const unitPrice = Number(
    raw.unit_price ??
      (matchedVariant?.price_override !== null &&
      matchedVariant?.price_override !== undefined
        ? matchedVariant.price_override
        : raw.price ?? raw.discount_price ?? raw.base_price ?? 0)
  );

  return {
    product_id: productId,
    variant_id: variantId,
    title: raw.title || raw.name || "Karni Paridhan Garment",
    slug: raw.slug || "",
    image_url: raw.image_url || raw.image || "",
    size: raw.size ?? raw.selectedSize ?? matchedVariant?.size ?? "",
    color: raw.color ?? raw.selectedColor ?? matchedVariant?.color ?? "",
    unit_price: Number.isFinite(unitPrice) ? unitPrice : 0,
    quantity,
    max_stock: maxStock,
  };
}

function loadStoredCart() {
  try {
    const saved = localStorage.getItem(CART_STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeCartItem).filter(Boolean);
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(loadStoredCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const cartRef = useRef(cartItems);

  useEffect(() => {
    cartRef.current = cartItems;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [cartItems]);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);
  const setCartOpen = useCallback((nextOpen) => {
    setIsCartOpen(Boolean(nextOpen));
  }, []);

  const cartCount = useMemo(
    () => cartItems.reduce((total, item) => total + Number(item.quantity || 0), 0),
    [cartItems]
  );

  const subtotal = useMemo(
    () =>
      cartItems.reduce(
        (total, item) =>
          total + Number(item.unit_price || 0) * Number(item.quantity || 0),
        0
      ),
    [cartItems]
  );

  const addToCart = useCallback((rawItem, { open = true } = {}) => {
    const normalized = normalizeCartItem(rawItem);
    if (!normalized) {
      toast.error("Please select a valid available variant first.");
      return false;
    }
    if (normalized.max_stock <= 0) {
      toast.error(`"${normalized.title}" is currently out of stock.`);
      return false;
    }

    const itemKey = getCartItemKey(normalized);
    const current = cartRef.current;
    const existing = current.find((entry) => getCartItemKey(entry) === itemKey);

    let nextItems;
    let capped = false;

    if (existing) {
      const desiredQty = existing.quantity + normalized.quantity;
      const allowedMax =
        normalized.max_stock > 0 ? normalized.max_stock : existing.max_stock;
      const finalQty = Math.min(desiredQty, allowedMax);
      capped = desiredQty > allowedMax;

      nextItems = current.map((entry) =>
        getCartItemKey(entry) === itemKey
          ? {
              ...entry,
              unit_price: normalized.unit_price,
              image_url: normalized.image_url || entry.image_url,
              max_stock: allowedMax,
              quantity: finalQty,
            }
          : entry
      );
    } else {
      capped = (rawItem?.quantity ?? rawItem?.qty ?? 1) > normalized.max_stock;
      nextItems = [...current, normalized];
    }

    cartRef.current = nextItems;
    setCartItems(nextItems);

    if (capped) {
      toast(`Adjusted quantity to maximum available stock (${normalized.max_stock}).`, {
        icon: "ℹ️",
      });
    } else if (open) {
      toast.success("Added to cart");
    }

    if (open) {
      setIsCartOpen(true);
    }
    return true;
  }, []);

  const removeFromCart = useCallback((variantIdOrProductId, legacySize) => {
    const current = cartRef.current;
    const nextItems = current.filter((item) => {
      if (String(item.variant_id) === String(variantIdOrProductId)) {
        return false;
      }
      if (
        legacySize !== undefined &&
        String(item.product_id) === String(variantIdOrProductId) &&
        item.size === legacySize
      ) {
        return false;
      }
      return true;
    });

    if (nextItems.length !== current.length) {
      cartRef.current = nextItems;
      setCartItems(nextItems);
      toast.success("Removed from cart");
    }
  }, []);

  const updateQuantity = useCallback((variantIdOrItem, nextQuantity) => {
    const targetKey =
      typeof variantIdOrItem === "object" && variantIdOrItem !== null
        ? getCartItemKey(variantIdOrItem)
        : String(variantIdOrItem);

    const parsedQty = Number(nextQuantity);
    const current = cartRef.current;

    if (!Number.isFinite(parsedQty) || parsedQty < 1) {
      const nextItems = current.filter((item) => getCartItemKey(item) !== targetKey);
      cartRef.current = nextItems;
      setCartItems(nextItems);
      return;
    }

    let cappedTo = null;
    const nextItems = current.map((item) => {
      if (getCartItemKey(item) !== targetKey) return item;
      const maxStock = item.max_stock > 0 ? item.max_stock : parsedQty;
      const finalQty = Math.min(parsedQty, maxStock);
      if (parsedQty > maxStock) cappedTo = maxStock;
      return { ...item, quantity: finalQty };
    });

    cartRef.current = nextItems;
    setCartItems(nextItems);

    if (cappedTo !== null) {
      toast(`Only ${cappedTo} unit${cappedTo === 1 ? "" : "s"} left in stock.`, {
        icon: "ℹ️",
      });
    }
  }, []);

  const clearCart = useCallback(() => {
    cartRef.current = [];
    setCartItems([]);
  }, []);

  const value = {
    cartItems,
    cartCount,
    subtotal,
    isCartOpen,
    cartOpen: isCartOpen,
    openCart,
    closeCart,
    setCartOpen,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
