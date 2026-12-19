import { Link, useNavigate } from "react-router-dom";
import WhatsAppIcon from "../common/WhatsAppIcon";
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
              <WhatsAppIcon size={17} className="shrink-0" />
              Enquiry on WhatsApp
            </a>
          </div>
        )}
      </aside>
    </>
  );
}

export default CartDrawer;
