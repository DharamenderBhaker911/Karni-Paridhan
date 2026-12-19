import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

const WISHLIST_STORAGE_KEY = "karni_wishlist";
const WISHLIST_SYNC_EVENT = "kp-wishlist-updated";

function readWishlistIds() {
  try {
    const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeWishlistIds(nextList) {
  try {
    localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(nextList));
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent(WISHLIST_SYNC_EVENT, { detail: nextList }));
}

export function useWishlist() {
  const [data, setData] = useState(() => readWishlistIds());

  useEffect(() => {
    const onSync = (event) => {
      if (Array.isArray(event.detail)) {
        setData(event.detail);
      } else {
        setData(readWishlistIds());
      }
    };
    const onStorage = (event) => {
      if (event.key === WISHLIST_STORAGE_KEY) {
        setData(readWishlistIds());
      }
    };
    window.addEventListener(WISHLIST_SYNC_EVENT, onSync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(WISHLIST_SYNC_EVENT, onSync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return { data, isLoading: false };
}

export function useToggleWishlist() {
  const mutate = useCallback(({ productId, isCurrentlyWishlisted }) => {
    const current = readWishlistIds();
    const nextList = isCurrentlyWishlisted
      ? current.filter((id) => id !== productId)
      : current.includes(productId)
      ? current
      : [...current, productId];

    writeWishlistIds(nextList);
    toast.success(
      isCurrentlyWishlisted ? "Removed from wishlist" : "Added to wishlist!"
    );
    return nextList;
  }, []);

  return { mutate, isPending: false };
}
