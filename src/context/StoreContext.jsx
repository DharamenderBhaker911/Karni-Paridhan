import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getCategories, getHomepageData } from "../services/storeService";
import { STORE_CONTACT_DEFAULTS } from "../utils/brandAssets";

const StoreContext = createContext(null);

function normalizeSettings(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const merged = { ...STORE_CONTACT_DEFAULTS };

  Object.entries(src).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      merged[key] = value;
    }
  });

  const enabledVal = merged.announcement_enabled;
  merged.announcement_enabled =
    enabledVal === true ||
    enabledVal === "true" ||
    enabledVal === 1 ||
    enabledVal === "1";

  merged.whatsapp_number = String(
    merged.whatsapp_number || STORE_CONTACT_DEFAULTS.whatsapp_number
  ).replace(/[^\d]/g, "");

  return merged;
}

export function StoreProvider({ children }) {
  const [homepageData, setHomepageData] = useState({
    banners: [],
    settings: STORE_CONTACT_DEFAULTS,
    categories: [],
    featured_products: [],
  });
  const [categories, setCategories] = useState([]);
  const [loadingStore, setLoadingStore] = useState(true);
  const [storeError, setStoreError] = useState(null);
  const activeControllerRef = useRef(null);

  const loadStore = useCallback(async () => {
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;

    setLoadingStore(true);
    setStoreError(null);
    try {
      const [homeRes, catRes] = await Promise.allSettled([
        getHomepageData({ signal: controller.signal }),
        getCategories({ signal: controller.signal }),
      ]);

      if (controller.signal.aborted) return;

      const nextHome =
        homeRes.status === "fulfilled"
          ? homeRes.value
          : {
              banners: [],
              settings: {},
              categories: [],
              featured_products: [],
            };

      const resolvedCategories =
        catRes.status === "fulfilled" && catRes.value.length > 0
          ? catRes.value
          : nextHome.categories || [];

      setHomepageData({
        banners: nextHome.banners || [],
        settings: normalizeSettings(nextHome.settings),
        categories: resolvedCategories,
        featured_products: nextHome.featured_products || [],
      });
      setCategories(resolvedCategories);

      if (homeRes.status === "rejected" && catRes.status === "rejected") {
        setStoreError("Unable to load storefront catalog.");
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setStoreError(err?.message || "Unable to load storefront catalog.");
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoadingStore(false);
      }
    }
  }, []);

  useEffect(() => {
    loadStore();
    return () => {
      activeControllerRef.current?.abort();
    };
  }, [loadStore]);

  const value = useMemo(
    () => ({
      banners: homepageData.banners,
      settings: homepageData.settings,
      featuredProducts: homepageData.featured_products,
      categories,
      loadingStore,
      storeError,
      refreshStore: loadStore,
    }),
    [homepageData, categories, loadingStore, storeError, loadStore]
  );

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside a StoreProvider");
  }
  return ctx;
}
