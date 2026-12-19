import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import Footer from "../components/layout/Footer";
import MobileBottomNav from "../components/layout/MobileBottomNav";
import Navbar from "../components/layout/Navbar";
import CartDrawer from "../components/store/CartDrawer";
import OfferBannerSection from "../components/store/OfferBannerSection";
import ProductGrid from "../components/store/ProductGrid";
import SalePopup from "../components/store/SalePopup";
import WhatsAppFloat from "../components/store/WhatsAppFloat";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useStore } from "../context/StoreContext";
import { buildCartItemFromProduct, getProducts } from "../services/storeService";

export default function HomePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const paramCategorySlug = searchParams.get("category") || "";

  const {
    banners,
    categories,
    settings,
    featuredProducts,
    loadingStore,
  } = useStore();

  const [products, setProducts] = useState([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [activeCategorySlug, setActiveCategorySlug] = useState(paramCategorySlug);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [showSalePopup, setShowSalePopup] = useState(true);

  const { addToCart } = useCart();
  const { isAuthenticated, openAuthModal } = useAuth();
  const fetchControllerRef = useRef(null);

  // Focus shop search input if navigated with ?focus=search
  useEffect(() => {
    if (searchParams.get("focus") !== "search") return undefined;
    const timer = setTimeout(() => {
      const searchInput = document.getElementById("shop-search-input");
      if (searchInput) {
        searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
        searchInput.focus();
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [searchParams]);

  const fetchCatalog = useCallback(
    async (categorySlug, query, featuredFallback = []) => {
      fetchControllerRef.current?.abort();
      const controller = new AbortController();
      fetchControllerRef.current = controller;

      setLoadingProducts(true);
      try {
        const res = await getProducts({
          page: 1,
          limit: 20,
          signal: controller.signal,
          ...(categorySlug ? { category_slug: categorySlug } : {}),
          ...(query ? { search: query } : {}),
        });
        if (controller.signal.aborted) return;

        const latestItems = res.items || [];
        const latestTotal = res.total ?? latestItems.length;

        if (categorySlug || query) {
          setProducts(latestItems);
          setTotalProducts(latestTotal);
        } else if (featuredFallback.length > 0 && latestItems.length === 0) {
          setProducts(featuredFallback);
          setTotalProducts(featuredFallback.length);
        } else if (featuredFallback.length === 0) {
          setProducts(latestItems);
          setTotalProducts(latestTotal);
        } else {
          const featuredIds = new Set(featuredFallback.map((p) => p.id));
          const merged = [
            ...featuredFallback,
            ...latestItems.filter((p) => !featuredIds.has(p.id)),
          ];
          setProducts(merged);
          setTotalProducts(Math.max(latestTotal, merged.length));
        }
      } catch (err) {
        if (controller.signal.aborted || err?.name === "CanceledError") return;
        setProducts([]);
        setTotalProducts(0);
        toast.error("Unable to load products right now.");
      } finally {
        if (!controller.signal.aborted) {
          setLoadingProducts(false);
        }
      }
    },
    []
  );

  // Sync URL ?category= changes (including footer links and browser back/forward)
  useEffect(() => {
    setActiveCategorySlug(paramCategorySlug);
    if (!loadingStore) {
      fetchCatalog(paramCategorySlug, searchQuery, featuredProducts);
    }
  }, [paramCategorySlug, loadingStore, featuredProducts, fetchCatalog, searchQuery]);

  useEffect(() => {
    return () => {
      fetchControllerRef.current?.abort();
    };
  }, []);

  const handleCategoryChange = useCallback(
    (categorySlug) => {
      const normalized = categorySlug || "";
      setActiveCategorySlug(normalized);

      if (normalized) {
        setSearchParams({ category: normalized });
      } else {
        setSearchParams({});
      }
    },
    [setSearchParams]
  );

  const handleSearchChange = useCallback((nextSearch) => {
    setSearchQuery((nextSearch || "").trim());
  }, []);

  const handleResetFilters = useCallback(() => {
    setActiveCategorySlug("");
    setSearchQuery("");
    setSortBy("newest");
    setSearchParams({});
  }, [setSearchParams]);

  function handleNavbarCategorySelect(categoryOrSlug) {
    const slug =
      typeof categoryOrSlug === "string"
        ? categoryOrSlug
        : categoryOrSlug?.slug || "";
    handleCategoryChange(slug);
    setTimeout(() => {
      document.getElementById("products")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 60);
  }

  function handleAddToCart(productToAdd) {
    const cartItem = buildCartItemFromProduct(productToAdd);
    if (!cartItem || cartItem.max_stock <= 0) {
      if (productToAdd?.slug) navigate(`/product/${productToAdd.slug}`);
      return;
    }
    addToCart(cartItem, { open: true });
  }

  function handleBuyNow(productToBuy) {
    const cartItem = buildCartItemFromProduct(productToBuy);
    if (!cartItem || cartItem.max_stock <= 0) {
      if (productToBuy?.slug) navigate(`/product/${productToBuy.slug}`);
      return;
    }
    const added = addToCart(cartItem, { open: false });
    if (!added) return;

    if (!isAuthenticated) {
      openAuthModal({
        title: "Sign in to Checkout",
        subtitle: "Sign in to complete your order with Cash on Delivery or UPI.",
        onSuccess: () => navigate("/checkout"),
      });
      return;
    }
    navigate("/checkout");
  }

  return (
    <main id="top" className="min-h-screen overflow-x-hidden pb-20 md:pb-0">
      <Navbar onCategorySelect={handleNavbarCategorySelect} />
      <OfferBannerSection banners={banners} settings={settings} />

      <ProductGrid
        products={products}
        categories={categories}
        totalProducts={totalProducts}
        loading={loadingProducts}
        activeCategorySlug={activeCategorySlug}
        onCategoryChange={handleCategoryChange}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        sortBy={sortBy}
        onSortChange={setSortBy}
        onResetFilters={handleResetFilters}
        onAdd={handleAddToCart}
        onBuyNow={handleBuyNow}
      />

      <Footer />

      <MobileBottomNav />
      <CartDrawer />
      {showSalePopup && <SalePopup onClose={() => setShowSalePopup(false)} />}
      <WhatsAppFloat hidden={false} />
    </main>
  );
}
