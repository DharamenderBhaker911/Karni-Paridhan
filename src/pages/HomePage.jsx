import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Footer from "../components/layout/Footer";
import Navbar from "../components/layout/Navbar";
import CartDrawer from "../components/store/CartDrawer";
import OfferBannerSection from "../components/store/OfferBannerSection";
import PaymentModal from "../components/store/PaymentModal";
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
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [directBuyProduct, setDirectBuyProduct] = useState(null);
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
      } catch (err) {
        console.error("Failed to load homepage store data:", err);
        if (active) {
          setProducts([]);
          setTotalProducts(0);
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

  const handleCategoryChange = useCallback(
    async (categorySlug) => {
      const normalized = categorySlug || "";
      setActiveCategorySlug(normalized);

      if (normalized) {
        setSearchParams({ category: normalized });
      } else {
        setSearchParams({});
      }

      setLoadingProducts(true);
      try {
        const res = await getProducts({
          page: 1,
          limit: 20,
          ...(normalized ? { category_slug: normalized } : {}),
        });
        setProducts(res.items || []);
        setTotalProducts(res.total ?? (res.items || []).length);
      } catch (err) {
        console.error("Failed to filter products by category:", err);
        setProducts([]);
        setTotalProducts(0);
      } finally {
        setLoadingProducts(false);
      }
    },
    [setSearchParams]
  );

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
      variants.find((v) => (v.stock_quantity ?? 0) > 0) || variants[0];
    const unitPrice =
      inStockVariant?.price_override !== null &&
      inStockVariant?.price_override !== undefined
        ? Number(inStockVariant.price_override)
        : Number(product.price || 0);

    return {
      ...product,
      price: unitPrice,
      selectedSize: product.selectedSize || inStockVariant?.size || undefined,
      selectedColor: product.selectedColor || inStockVariant?.color || undefined,
      variantId: inStockVariant?.id,
      sku: inStockVariant?.sku,
    };
  }

  function handleProtectedAddToCart(productToAdd) {
    const cartItem = resolveDefaultCartItem(productToAdd);
    if (!isAuthenticated) {
      openAuthModal({
        title: "Sign in to Continue",
        subtitle: `Please sign in to add "${cartItem.name}" to your cart.`,
        onSuccess: () => {
          addToCart(cartItem);
        },
      });
      return;
    }
    addToCart(cartItem);
  }

  function handleProtectedCardBuyNow(productToBuy) {
    const item = resolveDefaultCartItem(productToBuy);
    if (!isAuthenticated) {
      openAuthModal({
        title: "Sign in to Buy Now",
        subtitle: `Please sign in to buy "${item.name}".`,
        onSuccess: () => {
          if (item.slug && (item.variants?.length ?? 0) > 1) {
            navigate(`/product/${item.slug}`);
          } else {
            setDirectBuyProduct(item);
          }
        },
      });
      return;
    }

    if (item.slug && (item.variants?.length ?? 0) > 1) {
      navigate(`/product/${item.slug}`);
    } else {
      setDirectBuyProduct(item);
    }
  }

  return (
    <main id="top">
      <Navbar onCategorySelect={handleNavbarCategorySelect} />
      <OfferBannerSection banners={banners} settings={settings} />

      <ProductGrid
        products={products}
        categories={categories}
        loading={loadingProducts}
        onOpen={(prod) => prod?.slug && navigate(`/product/${prod.slug}`)}
        onAdd={handleProtectedAddToCart}
        onBuyNow={handleProtectedCardBuyNow}
        activeCategorySlug={activeCategorySlug}
        onCategoryChange={handleCategoryChange}
        totalCount={totalProducts}
      />

      <Footer />

      {directBuyProduct && (
        <PaymentModal
          subtotal={directBuyProduct.price * (directBuyProduct.qty || 1)}
          productName={directBuyProduct.name}
          selectedSize={directBuyProduct.selectedSize}
          items={[directBuyProduct]}
          onClose={() => setDirectBuyProduct(null)}
          onSuccess={() => setDirectBuyProduct(null)}
        />
      )}

      <CartDrawer />
      {showSalePopup && <SalePopup onClose={() => setShowSalePopup(false)} />}
      <WhatsAppFloat hidden={Boolean(directBuyProduct)} />
    </main>
  );
}
