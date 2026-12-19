import { useState } from "react";
import { useNavigate } from "react-router-dom";
import SafeImage from "../common/SafeImage";
import { useToggleWishlist, useWishlist } from "../../hooks/useWishlist";
import {
  getPrimaryProductImage,
  normalizeProduct,
} from "../../services/storeService";
import { formatPrice } from "../../utils/format";

function ProductCard({ product: rawProduct, onOpen, onAdd, onBuyNow }) {
  const navigate = useNavigate();
  const [imgLoaded, setImgLoaded] = useState(false);
  const { data: wishlistIds = [] } = useWishlist();
  const { mutate: toggleWishlist } = useToggleWishlist();

  const product = normalizeProduct(rawProduct);
  if (!product) return null;

  const wishlisted = wishlistIds.includes(product.id);
  const displayName = product.title || product.name;
  const primaryImage = getPrimaryProductImage(product);
  const basePrice = Number(product.base_price ?? product.originalPrice ?? 0);
  const discountPrice =
    product.discount_price !== null &&
    product.discount_price !== undefined &&
    Number(product.discount_price) > 0 &&
    Number(product.discount_price) < basePrice
      ? Number(product.discount_price)
      : null;

  const displayPrice = discountPrice !== null ? discountPrice : product.price || basePrice;
  const strikePrice = discountPrice !== null ? basePrice : product.originalPrice > displayPrice ? product.originalPrice : 0;
  const discountPct =
    strikePrice > displayPrice && strikePrice > 0
      ? Math.round(((strikePrice - displayPrice) / strikePrice) * 100)
      : 0;

  const categoryLabel =
    product.categoryName ||
    (typeof product.category === "string" ? product.category : product.category?.name) ||
    "Ethnic Wear";

  const cartPayload = {
    ...product,
    name: displayName,
    title: displayName,
    price: displayPrice,
    originalPrice: strikePrice || null,
    image: primaryImage,
    category: categoryLabel,
  };

  function handleCardClick() {
    if (product.slug) {
      navigate(`/product/${product.slug}`);
      return;
    }
    if (onOpen) onOpen(cartPayload);
  }

  return (
    <article
      className="pc min-w-0"
      onClick={handleCardClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && handleCardClick()}
      aria-label={`View ${displayName}`}
    >
      {/* Image */}
      <div className="pc__img-wrap">
        {!imgLoaded && <div className="pc__skeleton" />}
        <SafeImage
          src={primaryImage}
          alt={displayName}
          loading="lazy"
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgLoaded(true)}
          className={`pc__img ${imgLoaded ? "pc__img--loaded" : ""}`}
        />

        {/* Wishlist */}
        <button
          type="button"
          className={`pc__wish ${wishlisted ? "pc__wish--active" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist({
              productId: product.id,
              isCurrentlyWishlisted: wishlisted,
            });
          }}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
        >
          {wishlisted ? "❤️" : "🤍"}
        </button>

        {/* Category label */}
        <span className="pc__cat-pill">{categoryLabel}</span>

        {discountPct > 0 && (
          <span
            className="pc__sale-badge"
            style={{
              position: "absolute",
              top: "10px",
              left: "10px",
              background: "#d32f2f",
              color: "white",
              padding: "4px 8px",
              fontSize: "0.75rem",
              fontWeight: "bold",
              borderRadius: "4px",
              zIndex: 2,
            }}
          >
            {discountPct}% OFF
          </span>
        )}
      </div>

      {/* Info */}
      <div className="pc__info">
        <h3 className="pc__name">{displayName}</h3>

        {/* Star rating (static) */}
        <div className="pc__stars" aria-label="4.5 stars">
          {"★★★★☆"}
          <span className="pc__rating-count">(48)</span>
        </div>

        <div className="pc__price-row">
          <span className="pc__price">{formatPrice(displayPrice)}</span>
          {strikePrice > 0 && (
            <>
              <span className="pc__orig">{formatPrice(strikePrice)}</span>
              {discountPct > 0 && (
                <span
                  className="pc__discount"
                  style={{
                    color: "#d32f2f",
                    fontWeight: 600,
                    fontSize: "0.85rem",
                    marginLeft: "6px",
                  }}
                >
                  ({discountPct}% OFF)
                </span>
              )}
            </>
          )}
        </div>

        <div
          className="pc__delivery"
          style={{
            fontSize: "0.75rem",
            color: "#666",
            marginTop: "4px",
            marginBottom: "8px",
          }}
        >
          <span style={{ fontWeight: 600, color: "#1A5C3A" }}>
            Free Delivery &amp; 7 Days Replacement
          </span>
        </div>

        {/* Sizes strip */}
        <div className="pc__sizes">
          {product.sizes?.slice(0, 5).map((s) => (
            <span key={s} className="pc__size">
              {s}
            </span>
          ))}
        </div>

        {/* CTA Buttons */}
        <div className="pc__actions" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="pc__btn pc__btn--cart"
            onClick={() => onAdd && onAdd(cartPayload)}
          >
            Add to Cart
          </button>
          <button
            type="button"
            className="pc__btn pc__btn--buy"
            onClick={() => onBuyNow && onBuyNow(cartPayload)}
          >
            Buy Now
          </button>
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
