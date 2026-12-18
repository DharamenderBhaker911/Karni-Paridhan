/**
 * WishlistPage — Karni Paridhan
 * Shows all wishlisted products for the logged-in user
 */
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getPrimaryProductImage, getProducts } from "../services/storeService";
import { useWishlist, useToggleWishlist } from "../hooks/useWishlist";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import Header from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import CartDrawer from "../components/store/CartDrawer";

export default function WishlistPage() {
  const navigate = useNavigate();
  const { data: wishlistIds = [], isLoading: loadingIds } = useWishlist();
  const { mutate: toggleWishlist } = useToggleWishlist();
  const { isAuthenticated, openAuthModal } = useAuth();
  const { addToCart, setCartOpen } = useCart();

  const [allProducts, setAllProducts] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      setLoadingCatalog(true);
      try {
        const res = await getProducts({ page: 1, limit: 100 });
        if (active) setAllProducts(res.items || []);
      } catch {
        if (active) setAllProducts([]);
      } finally {
        if (active) setLoadingCatalog(false);
      }
    }
    loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  const isLoading = loadingIds || loadingCatalog;
  const wishlistedProducts = allProducts.filter((p) =>
    wishlistIds.includes(p.id)
  );

  function handleAddToCart(product) {
    const firstVariant =
      product.variants?.find((v) => (v.stock_quantity ?? 0) > 0) ||
      product.variants?.[0];
    const item = {
      ...product,
      name: product.title || product.name,
      image: product.image || getPrimaryProductImage(product),
      selectedSize: firstVariant?.size || undefined,
      selectedColor: firstVariant?.color || undefined,
      variantId: firstVariant?.id,
      sku: firstVariant?.sku,
      qty: 1,
    };
    if (!isAuthenticated) {
      openAuthModal({
        title: "Sign in to Continue",
        subtitle: `Please sign in to add "${item.name}" to your cart.`,
        onSuccess: () => {
          addToCart(item);
          setCartOpen(true);
        },
      });
      return;
    }
    addToCart(item);
    setCartOpen(true);
  }

  function handleRemove(productId) {
    toggleWishlist({ productId, isCurrentlyWishlisted: true });
  }

  return (
    <>
      <Header />
      <CartDrawer />

      <div className="inner-page-hero">
        <div className="container-narrow">
          <span className="eyebrow">Your Account</span>
          <h1 className="inner-page-title serif">My Wishlist ❤️</h1>
          <p className="inner-page-sub">
            {wishlistedProducts.length > 0
              ? `${wishlistedProducts.length} item${wishlistedProducts.length !== 1 ? "s" : ""} saved`
              : "Your wishlist is empty"}
          </p>
        </div>
      </div>

      <section className="inner-page-body section-pad">
        <div className="container-narrow">
          {isLoading && (
            <div className="orders-loading">
              <div className="orders-spinner" />
              <p>Loading your wishlist…</p>
            </div>
          )}

          {!isLoading && wishlistedProducts.length === 0 && (
            <div className="orders-empty">
              <span>💔</span>
              <h3>Nothing saved yet</h3>
              <p>Tap the heart icon on any product to save it here for later.</p>
              <Link to="/" className="btn-primary" style={{ marginTop: "1.5rem" }}>
                Browse Collection
              </Link>
            </div>
          )}

          {!isLoading && wishlistedProducts.length > 0 && (
            <div className="wishlist-grid">
              {wishlistedProducts.map((product) => {
                const imgSrc = product.image || getPrimaryProductImage(product);
                const title = product.title || product.name;
                return (
                <div className="wishlist-card" key={product.id}>
                  <div
                    className="wishlist-img-wrap"
                    onClick={() => product.slug && navigate(`/product/${product.slug}`)}
                    style={{ cursor: product.slug ? "pointer" : undefined }}
                  >
                    <img
                      src={imgSrc}
                      alt={title}
                      className="wishlist-img"
                      loading="lazy"
                    />
                    <button
                      className="wishlist-remove-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemove(product.id);
                      }}
                      title="Remove from wishlist"
                    >
                      ❌
                    </button>
                  </div>
                  <div className="wishlist-card-body">
                    <span className="wishlist-category">
                      {product.categoryName || product.category?.name || "Collection"}
                    </span>
                    <h3
                      className="wishlist-name"
                      onClick={() => product.slug && navigate(`/product/${product.slug}`)}
                      style={{ cursor: product.slug ? "pointer" : undefined }}
                    >
                      {title}
                    </h3>
                    <div className="wishlist-pricing">
                      <span className="wishlist-price">₹{Number(product.price || 0).toLocaleString("en-IN")}</span>
                      {product.originalPrice > product.price && (
                        <span className="wishlist-original">₹{Number(product.originalPrice).toLocaleString("en-IN")}</span>
                      )}
                    </div>
                    <button
                      className="btn-primary wishlist-add-btn"
                      onClick={() => handleAddToCart(product)}
                    >
                      🛍 Add to Cart
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </>
  );
}
