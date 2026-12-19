import { Link, useNavigate } from "react-router-dom";
import SafeImage from "../common/SafeImage";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { useStore } from "../../context/StoreContext";
import { resolveImageUrl } from "../../services/storeService";
import { STORE_CONTACT_DEFAULTS } from "../../utils/brandAssets";
import { formatPrice } from "../../utils/format";

function CartDrawer() {
  const navigate = useNavigate();
  const { isAuthenticated, openAuthModal } = useAuth();
  const { settings } = useStore();
  const waNum =
    settings?.whatsapp_number || STORE_CONTACT_DEFAULTS.whatsapp_number;

  const {
    cartItems,
    cartCount,
    isCartOpen,
    closeCart,
    removeFromCart,
    updateQuantity,
    subtotal,
  } = useCart();

  if (!isCartOpen) return null;

  const shipping = 0; // Free delivery
  const total = subtotal + shipping;

  function handleProceedToCheckout() {
    if (!isAuthenticated) {
      openAuthModal({
        title: "Sign in to Checkout",
        subtitle: "Please sign in to proceed to checkout.",
        onSuccess: () => {
          closeCart();
          navigate("/checkout");
        },
      });
      return;
    }
    closeCart();
    navigate("/checkout");
  }

  return (
    <>
      {/* Overlay */}
      <button
        className="cart-overlay"
        type="button"
        onClick={closeCart}
        aria-label="Close cart"
      />

      {/* Drawer */}
      <aside className="cart-drawer" aria-label="Shopping cart">
        {/* Head */}
        <div className="cart-head">
          <div>
            <p className="cart-head-title">Your Cart</p>
            <p className="cart-head-sub">
              {cartCount > 0
                ? `${cartCount} item${cartCount !== 1 ? "s" : ""}`
                : "Empty"}
            </p>
          </div>
          <button
            type="button"
            className="cart-close-btn"
            onClick={closeCart}
            aria-label="Close cart"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="cart-body">
          {cartItems.length === 0 ? (
            <div className="empty-cart-state">
              <span className="empty-cart-icon">🛍️</span>
              <p>Your cart is ready for royal looks.</p>
              <button type="button" className="btn-ghost" onClick={closeCart}>
                Explore Collection
              </button>
            </div>
          ) : (
            cartItems.map((item) => {
              const imgSrc = resolveImageUrl(item.image_url);
              const atMax =
                item.max_stock > 0 && item.quantity >= item.max_stock;
              return (
                <div className="cart-item" key={item.variant_id}>
                  <SafeImage
                    src={imgSrc}
                    alt={item.title}
                    loading="lazy"
                    onClick={() => {
                      if (item.slug) {
                        closeCart();
                        navigate(`/product/${item.slug}`);
                      }
                    }}
                    style={item.slug ? { cursor: "pointer" } : undefined}
                  />
                  <div className="cart-item-info">
                    {item.slug ? (
                      <Link
                        to={`/product/${item.slug}`}
                        onClick={closeCart}
                        className="cart-item-name"
                        style={{ display: "block", textDecoration: "none" }}
                      >
                        {item.title}
                      </Link>
                    ) : (
                      <p className="cart-item-name">{item.title}</p>
                    )}
                    <p className="cart-item-meta">
                      {item.size ? `Size: ${item.size}` : "Size: —"}
                      {item.color ? ` · Color: ${item.color}` : ""}
                    </p>
                    <p className="cart-item-price">
                      {formatPrice(item.unit_price)}
                    </p>
                    <div className="cart-item-actions">
                      {/* Qty */}
                      <div className="qty-mini">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.variant_id, item.quantity - 1)
                          }
                          aria-label="Decrease"
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          disabled={atMax}
                          onClick={() =>
                            updateQuantity(item.variant_id, item.quantity + 1)
                          }
                          aria-label="Increase"
                          title={
                            atMax
                              ? `Max available stock (${item.max_stock})`
                              : "Increase quantity"
                          }
                          style={
                            atMax ? { opacity: 0.45, cursor: "not-allowed" } : undefined
                          }
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        className="remove-btn"
                        onClick={() => removeFromCart(item.variant_id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer (only when items exist) */}
        {cartItems.length > 0 && (
          <div className="cart-footer">
            {/* Order Summary */}
            <div className="order-summary">
              <p className="order-summary-title">Order Summary</p>
              <div className="order-summary-row">
                <span>
                  Subtotal ({cartCount} item{cartCount !== 1 ? "s" : ""})
                </span>
                <span className="order-summary-val">
                  {formatPrice(subtotal)}
                </span>
              </div>
              <div className="order-summary-row">
                <span>Delivery</span>
                <span className="order-summary-val order-free">FREE</span>
              </div>
              <div className="order-summary-divider" />
              <div className="order-summary-row order-total-row">
                <span className="order-total-label">Total Payable</span>
                <span className="order-total-amount">{formatPrice(total)}</span>
              </div>
            </div>

            {/* Trust Badge */}
            <div className="cart-trust-row">
              <span>🔒 Secure Checkout</span>
              <span className="dot-sep">·</span>
              <span>💵 COD Available</span>
            </div>

            <button
              type="button"
              className="checkout-btn"
              onClick={handleProceedToCheckout}
            >
              <span>Proceed to Checkout</span>
              <span className="checkout-amount-chip">{formatPrice(total)}</span>
            </button>

            {/* WhatsApp Enquiry Button */}
            <a
              href={`https://wa.me/${waNum}?text=${encodeURIComponent(
                `Hi! I have ${cartItems.length} item${cartItems.length !== 1 ? "s" : ""
                } in my cart worth ₹${total}. I'd like to enquire before placing my order.\n\nItems:\n${cartItems
                  .map(
                    (i) =>
                      `• ${i.title}${i.size || i.color
                        ? ` (${[i.size, i.color].filter(Boolean).join(" / ")})`
                        : ""
                      } x${i.quantity}`
                  )
                  .join("\n")}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="cart-wa-enquiry-btn"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                width="17"
                height="17"
                style={{ flexShrink: 0 }}
              >
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              Enquiry on WhatsApp
            </a>
          </div>
        )}
      </aside>
    </>
  );
}

export default CartDrawer;
