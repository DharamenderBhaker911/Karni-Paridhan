/**
 * WishlistPage — Karni Paridhan
 * Shows all wishlisted products for the logged-in user
 */
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  buildCartItemFromProduct,
  getPrimaryProductImage,
  getProducts,
} from "../services/storeService";
import SafeImage from "../components/common/SafeImage";
import { useWishlist, useToggleWishlist } from "../hooks/useWishlist";
import { useCart } from "../context/CartContext";
import StoreLayout from "../components/layout/StoreLayout";
import { extractApiError } from "../utils/errors";

export default function WishlistPage() {
  const navigate = useNavigate();
  const { data: wishlistIds = [], isLoading: loadingIds } = useWishlist();
  const { mutate: toggleWishlist } = useToggleWishlist();
  const { addToCart } = useCart();

  const [allProducts, setAllProducts] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadCatalog = useCallback(async (signal) => {
    setLoadingCatalog(true);
    setLoadError("");
    try {
      const res = await getProducts({ page: 1, limit: 100, signal });
      if (!signal?.aborted) setAllProducts(res.items || []);
    } catch (err) {
      if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
        return;
      }
      if (!signal?.aborted) {
        setAllProducts([]);
        setLoadError(extractApiError(err, "Unable to load wishlist products."));
      }
    } finally {
      if (!signal?.aborted) setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadCatalog(controller.signal);
    return () => controller.abort();
  }, [loadCatalog]);

  const isLoading = loadingIds || loadingCatalog;
  const wishlistedProducts = allProducts.filter((p) =>
    wishlistIds.includes(p.id)
  );

  function handleAddToCart(product) {
    const firstVariant =
      product.variants?.find((v) => Number(v.stock_quantity ?? 0) > 0) ||
      product.variants?.[0];
    if (!firstVariant || Number(firstVariant.stock_quantity ?? 0) <= 0) {
      if (product.slug) navigate(`/product/${product.slug}`);
      return;
    }
    addToCart(buildCartItemFromProduct(product, firstVariant, 1), { open: true });
  }

  function handleRemove(productId) {
    toggleWishlist({ productId, isCurrentlyWishlisted: true });
  }

  return (
    <StoreLayout>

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

          {!isLoading && loadError && (
            <div className="orders-empty">
              <span>⚠️</span>
              <h3>Could not load wishlist</h3>
              <p>{loadError}</p>
              <button
                type="button"
                className="btn-primary"
                style={{ marginTop: "1.5rem" }}
                onClick={() => loadCatalog()}
              >
                Retry
              </button>
            </div>
          )}

          {!isLoading && !loadError && wishlistedProducts.length === 0 && (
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
                    <SafeImage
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
    </StoreLayout>
  );
}
