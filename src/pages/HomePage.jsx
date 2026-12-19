import { useCallback, useEffect, useState } from "react";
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
import { getHomepageData, getProducts } from "../services/storeService";

export default function HomePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategorySlug = searchParams.get("category") || "";

  const {
    banners: ctxBanners,
    categories: ctxCategories,
    settings: ctxSettings,
    featuredProducts: ctxFeatured,
  } = useStore();

  const [banners, setBanners] = useState(ctxBanners || []);
  const [categories, setCategories] = useState(ctxCategories || []);
  const [settings, setSettings] = useState(ctxSettings || {});
  const [products, setProducts] = useState([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [activeCategorySlug, setActiveCategorySlug] = useState(initialCategorySlug);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [showSalePopup, setShowSalePopup] = useState(true);

  const { addToCart } = useCart();
  const { isAuthenticated, openAuthModal } = useAuth();

  // Sync URL query param if navigated with ?category=slug
  useEffect(() => {
    const paramSlug = searchParams.get("category") || "";
    if (paramSlug !== activeCategorySlug) {
      setActiveCategorySlug(paramSlug);
    }
  }, [searchParams]);

  // Focus shop search input if navigated with ?focus=search
  useEffect(() => {
    if (searchParams.get("focus") !== "search") return;
    const timer = setTimeout(() => {
      const searchInput = document.getElementById("shop-search-input");
      if (searchInput) {
        searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
        searchInput.focus();
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [searchParams]);

  // Fetch homepage data and initial products on mount
  useEffect(() => {
    let active = true;

    async function loadInitialStore() {
      setLoadingProducts(true);
      try {
        const [homeRes, prodRes] = await Promise.allSettled([
          getHomepageData(),
          getProducts({
            page: 1,
            limit: 20,
            ...(initialCategorySlug ? { category_slug: initialCategorySlug } : {}),
          }),
        ]);

        if (!active) return;

        let featured = ctxFeatured || [];
        if (homeRes.status === "fulfilled" && homeRes.value) {
          setBanners(homeRes.value.banners || []);
          setCategories(homeRes.value.categories || []);
          setSettings((prev) => ({ ...prev, ...(homeRes.value.settings || {}) }));
          featured = homeRes.value.featured_products || [];
        }

        const latestItems =
          prodRes.status === "fulfilled" && prodRes.value?.items
            ? prodRes.value.items
            : [];
        const latestTotal =
          prodRes.status === "fulfilled"
            ? prodRes.value?.total ?? latestItems.length
            : 0;

        if (initialCategorySlug) {
          setProducts(latestItems);
          setTotalProducts(latestTotal);
        } else if (featured.length > 0 && latestItems.length === 0) {
          setProducts(featured);
          setTotalProducts(featured.length);
        } else if (featured.length === 0) {
          // Fallback: if no featured products exist, display latest products immediately
          setProducts(latestItems);
          setTotalProducts(latestTotal);
        } else {
          // Promote featured products first while keeping all active products visible
          const featuredIds = new Set(featured.map((p) => p.id));
          const merged = [
            ...featured,
            ...latestItems.filter((p) => !featuredIds.has(p.id)),
          ];
          setProducts(merged);
          setTotalProducts(Math.max(latestTotal, merged.length));
        }
      } catch {
        if (active) {
          setProducts([]);
          setTotalProducts(0);
          toast.error("Unable to load storefront catalog. Please refresh.");
        }
      } finally {
        if (active) setLoadingProducts(false);
      }
    }

    loadInitialStore();
    return () => {
      active = false;
    };
  }, []);

  const fetchFilteredCatalog = useCallback(async (categorySlug, query) => {
    setLoadingProducts(true);
    try {
      const res = await getProducts({
        page: 1,
        limit: 20,
        ...(categorySlug ? { category_slug: categorySlug } : {}),
        ...(query ? { search: query } : {}),
      });
      setProducts(res.items || []);
      setTotalProducts(res.total ?? (res.items || []).length);
    } catch {
      setProducts([]);
      setTotalProducts(0);
      toast.error("Failed to fetch matching products.");
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const handleCategoryChange = useCallback(
    async (categorySlug) => {
      const normalized = categorySlug || "";
      setActiveCategorySlug(normalized);

      if (normalized) {
        setSearchParams({ category: normalized });
      } else {
        setSearchParams({});
      }

      await fetchFilteredCatalog(normalized, searchQuery);
    },
    [setSearchParams, fetchFilteredCatalog, searchQuery]
  );

  const handleSearchChange = useCallback(
    async (nextSearch) => {
      const cleaned = (nextSearch || "").trim();
      setSearchQuery(cleaned);
      await fetchFilteredCatalog(activeCategorySlug, cleaned);
    },
    [activeCategorySlug, fetchFilteredCatalog]
  );

  const handleResetFilters = useCallback(async () => {
    setActiveCategorySlug("");
    setSearchQuery("");
    setSortBy("newest");
    setSearchParams({});
    await fetchFilteredCatalog("", "");
  }, [setSearchParams, fetchFilteredCatalog]);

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

  function resolveDefaultCartItem(product) {
    const variants = Array.isArray(product?.variants) ? product.variants : [];
    const inStockVariant =
      variants.find((v) => Number(v.stock_quantity ?? 0) > 0) || variants[0];
    if (!inStockVariant) return null;

    const unitPrice =
      inStockVariant.price_override !== null &&
      inStockVariant.price_override !== undefined
        ? Number(inStockVariant.price_override)
        : Number(product.price || 0);

    return {
      product_id: product.id,
      variant_id: inStockVariant.id,
      title: product.title || product.name,
      slug: product.slug || "",
      image_url: product.image || product.image_url || "",
      size: inStockVariant.size || "",
      color: inStockVariant.color || "",
      unit_price: unitPrice,
      quantity: 1,
      max_stock: Number(inStockVariant.stock_quantity ?? 0),
    };
  }

  function handleAddToCart(productToAdd) {
    const cartItem = resolveDefaultCartItem(productToAdd);
    if (!cartItem || cartItem.max_stock <= 0) {
      if (productToAdd?.slug) navigate(`/product/${productToAdd.slug}`);
      return;
    }
    addToCart(cartItem, { open: true });
  }

  function handleCardBuyNow(productToBuy) {
    const variants = Array.isArray(productToBuy?.variants)
      ? productToBuy.variants
      : [];
    if (productToBuy?.slug && variants.length > 1) {
      navigate(`/product/${productToBuy.slug}`);
      return;
    }
    const item = resolveDefaultCartItem(productToBuy);
    if (!item || item.max_stock <= 0) {
      if (productToBuy?.slug) navigate(`/product/${productToBuy.slug}`);
      return;
    }
    const added = addToCart(item, { open: false });
    if (!added) return;
    if (!isAuthenticated) {
      openAuthModal({
        title: "Sign in to Buy Now",
        subtitle: `Please sign in to buy "${item.title}".`,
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
        loading={loadingProducts}
        onOpen={(prod) => prod?.slug && navigate(`/product/${prod.slug}`)}
        onAdd={handleAddToCart}
        onBuyNow={handleCardBuyNow}
        activeCategorySlug={activeCategorySlug}
        onCategoryChange={handleCategoryChange}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        sortBy={sortBy}
        onSortChange={setSortBy}
        onResetFilters={handleResetFilters}
        totalCount={totalProducts}
      />

      <Footer />

      <MobileBottomNav />
      <CartDrawer />
      {showSalePopup && <SalePopup onClose={() => setShowSalePopup(false)} />}
      <WhatsAppFloat hidden={false} />
    </main>
  );
}
