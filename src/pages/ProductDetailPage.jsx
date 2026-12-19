import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import SafeImage from "../components/common/SafeImage";
import CartDrawer from "../components/store/CartDrawer";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useStore } from "../context/StoreContext";
import { useToggleWishlist, useWishlist } from "../hooks/useWishlist";
import {
  getProductBySlug,
  getProducts,
  normalizeProduct,
  resolveImageUrl,
} from "../services/storeService";
import { SIZE_GUIDE_DATA, STORE_CONTACT_DEFAULTS } from "../utils/brandAssets";
import { formatPrice } from "../utils/format";

const COLOR_HEX_MAP = {
  maroon: "#7A1F2B",
  crimson: "#9B1B2A",
  red: "#B91C1C",
  navy: "#1B2A4A",
  blue: "#1D4ED8",
  cobalt: "#1F3A8A",
  royal: "#2D1B69",
  teal: "#2C7873",
  emerald: "#1A5C3A",
  green: "#166534",
  sage: "#6B8F71",
  gold: "#C8A96A",
  yellow: "#EAB308",
  mustard: "#CA8A04",
  orange: "#C2410C",
  ivory: "#F5F0E8",
  white: "#FFFFFF",
  cream: "#F5EDE0",
  beige: "#D4C5A9",
  natural: "#D4C5A9",
  rose: "#C8737A",
  pink: "#EC4899",
  blush: "#E8B4B8",
  magenta: "#A21CAF",
  purple: "#6B21A8",
  wine: "#581C3C",
  black: "#1F2937",
  brown: "#78350F",
};

function resolveColorHex(colorName) {
  if (!colorName) return "#7A1C24";
  const lower = String(colorName).trim().toLowerCase();
  if (lower.startsWith("#") || lower.startsWith("rgb")) return colorName;
  for (const [key, hex] of Object.entries(COLOR_HEX_MAP)) {
    if (lower.includes(key)) return hex;
  }
  return "#7A1C24";
}

/* ─── Icon helpers (inline SVG for zero-dep) ──────────────────────────── */
const Ico = {
  Close: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12" /></svg>,
  Back: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5m0 0 7 7m-7-7 7-7" /></svg>,
  Heart: ({ filled }) => <svg viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>,
  Zoom: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35M11 8v6M8 11h6" /></svg>,
  Share: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98" /></svg>,
  Truck: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="3" width="15" height="13" /><path d="M16 8h4l3 5v3h-7V8zM5.5 21a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM18.5 21a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" /></svg>,
  Return: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></svg>,
  Lock: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>,
  Star: () => <svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>,
  Chevron: ({ dir = "down" }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ transform: dir === "up" ? "rotate(180deg)" : dir === "left" ? "rotate(90deg)" : dir === "right" ? "rotate(-90deg)" : "none" }}><path d="m6 9 6 6 6-6" /></svg>,
  Ruler: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21.3 8.7 8.7 21.3c-.4.4-.9.6-1.4.6H4a2 2 0 0 1-2-2v-3.3c0-.5.2-1 .6-1.4L15.3 2.7a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4z" /><path d="m7.5 10.5 2 2m.5-4.5 2 2m.5-4.5 2 2" /></svg>,
  ChevronRight: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m9 18 6-6-6-6" /></svg>,
};

/* ── Breadcrumb ─────────────────────────────────────────────────────────── */
function Breadcrumb({ category, name, onBack }) {
  const crumbs = ["Home", category || "Collection", name].filter(Boolean);
  return (
    <nav className="pdp-breadcrumb" aria-label="Breadcrumb">
      <button className="pdp-back-btn" onClick={onBack} aria-label="Go back">
        <Ico.Back />
      </button>
      <ol>
        {crumbs.map((c, i) => (
          <li key={i}>
            {i < crumbs.length - 1 ? (
              <>
                <span className="pdp-crumb-link" onClick={i === 0 ? onBack : undefined} style={i === 0 ? { cursor: "pointer" } : undefined}>
                  {c}
                </span>
                <span className="pdp-crumb-sep">›</span>
              </>
            ) : (
              <span className="pdp-crumb-active">{c.length > 28 ? `${c.slice(0, 28)}…` : c}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/* ── Product Gallery ────────────────────────────────────────────────────── */
function ProductGallery({ images, productName }) {
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [loaded, setLoaded] = useState({});
  const touchStart = useRef(null);
  const touchEnd = useRef(null);

  useEffect(() => {
    setActive(0);
    setLoaded({});
  }, [images]);

  const safeImages = images && images.length > 0 ? images : [];

  const go = useCallback(
    (dir) => {
      if (safeImages.length <= 1) return;
      setActive((p) => (p + dir + safeImages.length) % safeImages.length);
    },
    [safeImages.length]
  );

  function onTouchStart(e) {
    touchStart.current = e.targetTouches[0].clientX;
  }
  function onTouchMove(e) {
    touchEnd.current = e.targetTouches[0].clientX;
  }
  function onTouchEnd() {
    if (!touchStart.current || !touchEnd.current) return;
    const dist = touchStart.current - touchEnd.current;
    if (Math.abs(dist) > 40) go(dist > 0 ? 1 : -1);
    touchStart.current = touchEnd.current = null;
  }

  function onImgLoad(i) {
    setLoaded((p) => ({ ...p, [i]: true }));
  }

  return (
    <>
      <div className="pdp-gallery">
        {safeImages.length > 1 && (
          <div className="pdp-thumbs !flex !flex-row md:!flex-col !w-full md:!w-[72px] !overflow-x-auto md:!overflow-visible !flex-nowrap">
            {safeImages.map((img, i) => (
              <button
                key={`${img}-${i}`}
                type="button"
                className={`pdp-thumb ${i === active ? "pdp-thumb--active" : ""}`}
                onClick={() => setActive(i)}
                aria-label={`View image ${i + 1}`}
              >
                {!loaded[i] && <div className="pdp-thumb-skel" />}
                <SafeImage
                  src={img}
                  alt=""
                  loading="lazy"
                  onLoad={() => onImgLoad(i)}
                  onError={() => onImgLoad(i)}
                  style={{ opacity: loaded[i] ? 1 : 0 }}
                />
              </button>
            ))}
          </div>
        )}

        <div
          className="pdp-main-img-wrap"
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        >
          {safeImages.length > 0 ? (
            <>
              {!loaded[active] && <div className="pdp-img-skel" />}
              <SafeImage
                key={safeImages[active]}
                src={safeImages[active]}
                alt={productName}
                loading="lazy"
                className={`pdp-main-img ${loaded[active] ? "pdp-main-img--loaded" : ""}`}
                onLoad={() => onImgLoad(active)}
                onError={() => onImgLoad(active)}
                onClick={() => setZoomed(true)}
              />
            </>
          ) : (
            <div className="pdp-img-skel" />
          )}

          {safeImages.length > 1 && (
            <>
              <span className="pdp-img-counter">
                {active + 1} / {safeImages.length}
              </span>
              <button
                type="button"
                className="pdp-gallery-arrow pdp-gallery-arrow--prev"
                onClick={() => go(-1)}
                aria-label="Previous"
              >
                <Ico.Chevron dir="left" />
              </button>
              <button
                type="button"
                className="pdp-gallery-arrow pdp-gallery-arrow--next"
                onClick={() => go(1)}
                aria-label="Next"
              >
                <Ico.Chevron dir="right" />
              </button>
            </>
          )}
          {safeImages.length > 0 && (
            <button
              type="button"
              className="pdp-zoom-btn"
              onClick={() => setZoomed(true)}
              aria-label="Zoom"
            >
              <Ico.Zoom />
            </button>
          )}
        </div>

        {safeImages.length > 1 && (
          <div className="pdp-gallery-dots">
            {safeImages.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`pdp-dot ${i === active ? "pdp-dot--active" : ""}`}
                onClick={() => setActive(i)}
                aria-label={`Go to image ${i + 1}`}
              />
            ))}
          </div>
        )}
      </div>

      {zoomed && safeImages[active] && (
        <div className="pdp-lightbox" onClick={() => setZoomed(false)}>
          <button
            type="button"
            className="pdp-lightbox-close"
            onClick={() => setZoomed(false)}
          >
            <Ico.Close />
          </button>
          <img
            src={safeImages[active]}
            alt={productName}
            onClick={(e) => e.stopPropagation()}
          />
          {safeImages.length > 1 && (
            <>
              <button
                type="button"
                className="pdp-lightbox-arrow pdp-lightbox-arrow--prev"
                onClick={(e) => {
                  e.stopPropagation();
                  go(-1);
                }}
              >
                <Ico.Chevron dir="left" />
              </button>
              <button
                type="button"
                className="pdp-lightbox-arrow pdp-lightbox-arrow--next"
                onClick={(e) => {
                  e.stopPropagation();
                  go(1);
                }}
              >
                <Ico.Chevron dir="right" />
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}

/* ── Stars ──────────────────────────────────────────────────────────────── */
function Stars({ rating }) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  return (
    <span className="pdp-stars" aria-label={`${rating} stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span
          key={i}
          className={`pdp-star ${
            i < full ? "pdp-star--full" : i === full && half ? "pdp-star--half" : ""
          }`}
        >
          <Ico.Star />
        </span>
      ))}
    </span>
  );
}

/* ── Color Selector ─────────────────────────────────────────────────────── */
function ColorSelector({ colors, selected, onSelect }) {
  if (!colors || colors.length === 0) return null;
  return (
    <div className="pdp-section">
      <div className="pdp-section-label">
        Color: <strong>{selected?.name}</strong>
      </div>
      <div className="pdp-color-row">
        {colors.map((c) => (
          <button
            key={c.name}
            type="button"
            className={`pdp-color-swatch ${
              selected?.name === c.name ? "pdp-color-swatch--active" : ""
            }`}
            style={{ "--swatch-bg": c.hex }}
            onClick={() => onSelect(c)}
            aria-label={c.name}
            title={c.name}
          />
        ))}
      </div>
    </div>
  );
}

/* ── Size Selector ──────────────────────────────────────────────────────── */
function SizeSelector({
  sizes,
  selected,
  onSelect,
  inStockSizes,
  sizeError,
  onGuideOpen,
}) {
  if (!sizes || sizes.length === 0) return null;
  return (
    <div className="pdp-section">
      <div className="pdp-section-label">
        <span>
          Size: {selected && <strong>{selected}</strong>}
        </span>
        <button
          type="button"
          className="pdp-size-guide-link"
          onClick={onGuideOpen}
        >
          <Ico.Ruler /> Size Guide
        </button>
      </div>
      <div className={`pdp-size-row ${sizeError ? "pdp-size-row--shake" : ""}`}>
        {sizes.map((s) => {
          const avail = !inStockSizes || inStockSizes.includes(s);
          return (
            <button
              key={s}
              type="button"
              className={`pdp-size-btn ${
                selected === s ? "pdp-size-btn--selected" : ""
              } ${!avail ? "pdp-size-btn--disabled" : ""}`}
              onClick={() => onSelect(s)}
              aria-pressed={selected === s}
              title={avail ? `${s} — In Stock` : `${s} — Out of Stock`}
            >
              {s}
            </button>
          );
        })}
      </div>
      {sizeError && (
        <p className="pdp-size-error">⚠ Please select a size to continue</p>
      )}
    </div>
  );
}

/* ── Quantity Selector ──────────────────────────────────────────────────── */
function QuantitySelector({ qty, setQty, maxQty = 10, disabled = false }) {
  return (
    <div className="pdp-qty-wrap">
      <span className="pdp-section-label" style={{ marginBottom: 0 }}>
        Qty
      </span>
      <div className="pdp-qty">
        <button
          type="button"
          onClick={() => setQty((q) => Math.max(1, q - 1))}
          disabled={disabled || qty <= 1}
          aria-label="Decrease"
        >
          −
        </button>
        <span>{qty}</span>
        <button
          type="button"
          onClick={() => setQty((q) => Math.min(Math.max(1, maxQty), q + 1))}
          disabled={disabled || qty >= maxQty}
          aria-label="Increase"
        >
          +
        </button>
      </div>
    </div>
  );
}

/* ── Trust Badges ───────────────────────────────────────────────────────── */
function TrustBadges() {
  const badges = [
    { icon: <Ico.Truck />, label: "Free Shipping", sub: "On orders ₹999+" },
    { icon: <Ico.Return />, label: "Easy Returns", sub: "7-day policy" },
    { icon: <Ico.Lock />, label: "Secure Payment", sub: "100% encrypted" },
  ];
  return (
    <div className="pdp-trust">
      {badges.map((b) => (
        <div key={b.label} className="pdp-trust-item">
          <span className="pdp-trust-icon">{b.icon}</span>
          <span className="pdp-trust-title">{b.label}</span>
          <span className="pdp-trust-sub">{b.sub}</span>
        </div>
      ))}
    </div>
  );
}

/* ── Description ────────────────────────────────────────────────────────── */
function Description({ product }) {
  const [expanded, setExpanded] = useState(true);
  const text =
    product.description ||
    product.details ||
    "Handcrafted ethnic attire curated by Karani Paridhan using authentic Rajasthani textiles and finishing.";
  return (
    <div className="pdp-block pdp-accordion-block">
      <button
        type="button"
        className="pdp-accordion-header"
        onClick={() => setExpanded((v) => !v)}
      >
        <span>Description &amp; Fabric Details</span>
        <Ico.Chevron dir={expanded ? "up" : "down"} />
      </button>
      {expanded && (
        <div className="pdp-accordion-body pdp-fade-in">
          <p>{text}</p>
          {product.fabric_details && (
            <p style={{ marginTop: "8px" }}>
              <strong>Fabric &amp; Craft:</strong> {product.fabric_details}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Specifications ─────────────────────────────────────────────────────── */
function Specifications({ product, selectedVariant }) {
  const [expanded, setExpanded] = useState(false);
  const specs = [
    ["Category", product.categoryName || "Ethnic Wear"],
    ...(product.fabric_details ? [["Fabric Details", product.fabric_details]] : []),
    ...(selectedVariant?.sku ? [["SKU", selectedVariant.sku]] : []),
    ...(selectedVariant?.color ? [["Color", selectedVariant.color]] : []),
    ...(selectedVariant?.size ? [["Size", selectedVariant.size]] : []),
  ];

  return (
    <div className="pdp-block pdp-accordion-block">
      <button
        type="button"
        className="pdp-accordion-header"
        onClick={() => setExpanded((v) => !v)}
      >
        <span>Specifications</span>
        <Ico.Chevron dir={expanded ? "up" : "down"} />
      </button>
      {expanded && (
        <div className="pdp-accordion-body pdp-fade-in">
          <table className="pdp-spec-table">
            <tbody>
              {specs.map(([k, v]) => (
                <tr key={k}>
                  <td className="pdp-spec-key">{k}</td>
                  <td className="pdp-spec-val">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ── Size Guide Modal ───────────────────────────────────────────────────── */
function SizeGuideModal({ guide, onClose }) {
  return (
    <div className="pdp-lightbox pdp-sg-modal" onClick={onClose}>
      <div className="pdp-sg-panel" onClick={(e) => e.stopPropagation()}>
        <div className="pdp-sg-header">
          <h3>Size Guide</h3>
          <button type="button" onClick={onClose}>
            <Ico.Close />
          </button>
        </div>
        <div className="pdp-sg-model-info">
          <span>
            📏 Model: {guide.modelInfo.height} • Wearing size {guide.modelInfo.size}
          </span>
        </div>
        <div className="pdp-sg-table-wrap">
          <table className="pdp-sg-table">
            <thead>
              <tr>
                {guide.headers.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {guide.rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, i) => (
                    <td key={i}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="pdp-sg-note">
          All measurements are approximate. For best fit, compare with a garment you own.
        </p>
      </div>
    </div>
  );
}

/* ── Similar Products Carousel ──────────────────────────────────────────── */
function SimilarProducts({ products, currentId, onSelectProduct }) {
  const similar = (products || []).filter((p) => p.id !== currentId).slice(0, 8);
  const scrollRef = useRef(null);
  const scroll = (dir) => {
    if (scrollRef.current)
      scrollRef.current.scrollBy({ left: dir * 200, behavior: "smooth" });
  };
  if (!similar.length) return null;
  return (
    <div className="pdp-block">
      <div className="pdp-block-header">
        <h3 className="pdp-block-title" style={{ marginBottom: 0 }}>
          Similar Products
        </h3>
        <div className="pdp-carousel-btns">
          <button type="button" onClick={() => scroll(-1)}>
            <Ico.Chevron dir="left" />
          </button>
          <button type="button" onClick={() => scroll(1)}>
            <Ico.ChevronRight />
          </button>
        </div>
      </div>
      <div className="pdp-similar-scroll" ref={scrollRef}>
        {similar.map((p) => (
          <div
            key={p.id}
            className="pdp-similar-card"
            onClick={() => onSelectProduct(p)}
          >
            <div className="pdp-similar-img-wrap">
              <SafeImage src={p.image} alt={p.title || p.name} loading="lazy" />
            </div>
            <div className="pdp-similar-info">
              <p className="pdp-similar-name">{p.title || p.name}</p>
              <div className="pdp-similar-price">
                <span>{formatPrice(p.price)}</span>
                {p.originalPrice > p.price && <s>{formatPrice(p.originalPrice)}</s>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Sticky Buy Bar (Mobile) ────────────────────────────────────────────── */
function StickyBuyBar({
  price,
  originalPrice,
  discountPct,
  inStock,
  onAdd,
  onBuy,
  productName,
  selectedSize,
  whatsappNumber,
}) {
  const waNum = whatsappNumber || STORE_CONTACT_DEFAULTS.whatsapp_number;
  return (
    <div className="pdp-sticky-bar !bottom-[58px] md:!bottom-0 !z-30">
      <div className="pdp-sticky-price">
        <span className="pdp-sticky-current">{formatPrice(price)}</span>
        {originalPrice > price && (
          <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <s className="pdp-sticky-orig">{formatPrice(originalPrice)}</s>
            {discountPct > 0 && (
              <span
                style={{
                  fontSize: "0.7rem",
                  color: "#d32f2f",
                  fontWeight: "bold",
                }}
              >
                ({discountPct}%)
              </span>
            )}
          </div>
        )}
      </div>
      <div className="pdp-sticky-actions">
        <button
          type="button"
          className="pdp-sticky-cart min-h-[46px]"
          onClick={onAdd}
          disabled={!inStock}
        >
          🛍 {inStock ? "Add to Cart" : "Out of Stock"}
        </button>
        <button
          type="button"
          className="pdp-sticky-buy min-h-[46px]"
          onClick={onBuy}
          disabled={!inStock}
        >
          ⚡ Buy Now
        </button>
        <a
          href={`https://wa.me/${waNum}?text=${encodeURIComponent(
            `Hi! I'm interested in:\n*${productName || ""}*${
              selectedSize ? `\nSize: ${selectedSize}` : ""
            }\n\nPlease share more details.`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="pdp-sticky-wa"
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            width="15"
            height="15"
            style={{ flexShrink: 0 }}
          >
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
          WhatsApp
        </a>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN PRODUCT DETAIL PAGE
   ═══════════════════════════════════════════════════════════════════════════ */
export default function ProductDetailPage({
  product: propProduct,
  allProducts: propAllProducts,
  onClose,
  onAdd: propOnAdd,
  onBuyNow: propOnBuyNow,
}) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { settings } = useStore();
  const { addToCart } = useCart();
  const { isAuthenticated, openAuthModal } = useAuth();

  const [fetchedProduct, setFetchedProduct] = useState(
    propProduct ? normalizeProduct(propProduct) : null
  );
  const [similarList, setSimilarList] = useState(propAllProducts || []);
  const [loading, setLoading] = useState(!propProduct);
  const [errorMsg, setErrorMsg] = useState("");

  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);
  const [qty, setQty] = useState(1);
  const [sizeError, setSizeError] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const sizeRef = useRef(null);

  const { data: wishlist = [] } = useWishlist();
  const { mutate: toggleWishlist } = useToggleWishlist();

  useEffect(() => {
    if (propProduct) {
      setFetchedProduct(normalizeProduct(propProduct));
      setLoading(false);
      return undefined;
    }

    if (!slug) {
      setLoading(false);
      setErrorMsg("Product not found.");
      return undefined;
    }

    let active = true;
    async function loadDetail() {
      setLoading(true);
      setErrorMsg("");
      try {
        const data = await getProductBySlug(slug);
        if (!active) return;
        setFetchedProduct(data);

        // Fetch related products in the same category (or latest products)
        const relRes = await getProducts({
          page: 1,
          limit: 10,
          ...(data?.categorySlug ? { category_slug: data.categorySlug } : {}),
        });
        if (active) {
          setSimilarList(relRes.items || []);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(
            err?.response?.status === 404
              ? "This product could not be found."
              : "Could not load product details."
          );
          setFetchedProduct(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDetail();
    return () => {
      active = false;
    };
  }, [slug, propProduct]);

  const product = fetchedProduct;
  const variants = Array.isArray(product?.variants) ? product.variants : [];

  const colorOptions = useMemo(() => {
    const unique = Array.from(
      new Set(variants.map((v) => v.color).filter(Boolean))
    );
    return unique.map((name) => ({ name, hex: resolveColorHex(name) }));
  }, [variants]);

  const sizeOptions = useMemo(() => {
    return Array.from(new Set(variants.map((v) => v.size).filter(Boolean)));
  }, [variants]);

  // Initialize default Color & Size when product loads
  useEffect(() => {
    if (!product) return;
    const inStock =
      variants.find((v) => (v.stock_quantity ?? 0) > 0) || variants[0];
    setSelectedColor(
      inStock?.color
        ? { name: inStock.color, hex: resolveColorHex(inStock.color) }
        : colorOptions[0] || null
    );
    setSelectedSize(inStock?.size || sizeOptions[0] || null);
    setQty(1);
  }, [product?.id]);

  // Sizes available in stock for the currently selected color
  const inStockSizesForColor = useMemo(() => {
    if (variants.length === 0) return null;
    const relevant = selectedColor
      ? variants.filter((v) => v.color === selectedColor.name)
      : variants;
    return relevant
      .filter((v) => Number(v.stock_quantity ?? 0) > 0)
      .map((v) => v.size)
      .filter(Boolean);
  }, [variants, selectedColor]);

  // Active matched variant for selected Color & Size
  const activeVariant = useMemo(() => {
    if (variants.length === 0) return null;
    return (
      variants.find((v) => {
        const colorMatch =
          colorOptions.length === 0 || v.color === selectedColor?.name;
        const sizeMatch = sizeOptions.length === 0 || v.size === selectedSize;
        return colorMatch && sizeMatch;
      }) || null
    );
  }, [variants, colorOptions.length, sizeOptions.length, selectedColor, selectedSize]);

  // Calculate stock & price dynamically from active variant
  const stockCount = useMemo(() => {
    if (variants.length === 0) return product?.is_active === false ? 0 : 10;
    if (activeVariant) return Number(activeVariant.stock_quantity ?? 0);
    return variants.reduce(
      (sum, v) => sum + Math.max(0, Number(v.stock_quantity ?? 0)),
      0
    );
  }, [variants, activeVariant, product?.is_active]);

  const inStock = stockCount > 0;

  const basePrice = Number(product?.base_price ?? 0);
  const discountPrice =
    product?.discount_price !== null &&
    product?.discount_price !== undefined &&
    Number(product.discount_price) > 0 &&
    Number(product.discount_price) < basePrice
      ? Number(product.discount_price)
      : null;

  const unitPrice =
    activeVariant?.price_override !== null &&
    activeVariant?.price_override !== undefined
      ? Number(activeVariant.price_override)
      : discountPrice !== null
      ? discountPrice
      : Number(product?.price ?? basePrice);

  const strikePrice =
    basePrice > unitPrice ? basePrice : product?.originalPrice > unitPrice ? product.originalPrice : 0;
  const disc =
    strikePrice > unitPrice && strikePrice > 0
      ? Math.round(((strikePrice - unitPrice) / strikePrice) * 100)
      : 0;

  const gallery = useMemo(() => {
    if (!product) return [];
    const list = (product.images || [])
      .map((img) => img.resolved_url || resolveImageUrl(img.image_url))
      .filter(Boolean);
    if (list.length > 0) return list;
    return product.image ? [product.image] : [];
  }, [product]);

  useEffect(() => {
    if (product?.title) {
      document.title = `${product.title} | Karani Paridhan`;
    }
    return () => {
      document.title = "Karani Paridhan | Authentic Rajputi Poshak & Ethnic Wear";
    };
  }, [product?.title]);

  const handleBack = useCallback(() => {
    if (onClose) {
      onClose();
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/");
    }
  }, [onClose, navigate]);

  useEffect(() => {
    const fn = (e) => {
      if (e.key === "Escape") handleBack();
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [handleBack]);

  function validate() {
    if (sizeOptions.length > 0 && !selectedSize) {
      setSizeError(true);
      sizeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => setSizeError(false), 800);
      return false;
    }
    if (!activeVariant || Number(activeVariant.stock_quantity ?? 0) <= 0) {
      setSizeError(true);
      sizeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => setSizeError(false), 800);
      return false;
    }
    return true;
  }

  function buildOrderItem() {
    return {
      product_id: product.id,
      variant_id: activeVariant.id,
      title: product.title || product.name,
      slug: product.slug || "",
      image_url: gallery[0] || product.image || "",
      size: activeVariant.size || selectedSize || "",
      color: activeVariant.color || selectedColor?.name || "",
      unit_price: unitPrice,
      quantity: qty,
      max_stock: Number(activeVariant.stock_quantity ?? 0),
    };
  }

  function handleAdd() {
    if (!validate()) return;
    const item = buildOrderItem();
    if (propOnAdd) {
      propOnAdd(item);
      return;
    }
    addToCart(item, { open: true });
  }

  function handleBuy() {
    if (!validate()) return;
    const item = buildOrderItem();
    if (propOnBuyNow) {
      propOnBuyNow(item);
      return;
    }
    const added = addToCart(item, { open: false });
    if (!added) return;
    if (!isAuthenticated) {
      openAuthModal({
        title: "Sign in to Checkout",
        subtitle: `Please sign in to buy "${item.title}".`,
        onSuccess: () => navigate("/checkout"),
      });
      return;
    }
    navigate("/checkout");
  }

  function handleShare() {
    const shareUrl = window.location.href;
    if (navigator.share) {
      navigator.share({ title: product?.title, url: shareUrl }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
  }

  if (loading) {
    return (
      <div className="pdp-shell">
        <div className="pdp-topbar">
          <button
            type="button"
            className="pdp-topbar-back"
            onClick={handleBack}
            aria-label="Back"
          >
            <Ico.Back />
          </button>
          <span className="pdp-topbar-title serif">Karni Paridhan</span>
          <div className="pdp-topbar-actions" />
        </div>
        <div className="pdp-body">
          <div className="mx-auto max-w-6xl animate-pulse px-4 py-6">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              <div className="aspect-[3/4] w-full rounded-2xl bg-[#efe9df]" />
              <div className="space-y-4 py-2">
                <div className="h-4 w-28 rounded bg-[#efe9df]" />
                <div className="h-8 w-3/4 rounded bg-[#efe9df]" />
                <div className="h-6 w-40 rounded bg-[#efe9df]" />
                <div className="h-12 w-full rounded-xl bg-[#efe9df]" />
                <div className="h-12 w-full rounded-xl bg-[#efe9df]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product || errorMsg) {
    return (
      <div className="pdp-shell">
        <div className="pdp-topbar">
          <button
            type="button"
            className="pdp-topbar-back"
            onClick={() => navigate("/")}
            aria-label="Back"
          >
            <Ico.Back />
          </button>
          <span className="pdp-topbar-title serif">Karni Paridhan</span>
          <div className="pdp-topbar-actions" />
        </div>
        <div className="pdp-body">
          <div className="shop-empty" style={{ marginTop: "3rem" }}>
            <p className="shop-empty__icon">🛍️</p>
            <p className="shop-empty__text">{errorMsg || "Product not found."}</p>
            <button
              type="button"
              className="btn-primary"
              style={{ marginTop: "1rem" }}
              onClick={() => navigate("/")}
            >
              Browse Collection
            </button>
          </div>
        </div>
      </div>
    );
  }

  const wishlisted = wishlist.includes(product.id);
  const waNum =
    settings?.whatsapp_number || STORE_CONTACT_DEFAULTS.whatsapp_number;

  return (
    <div className="pdp-shell">
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="pdp-topbar">
        <button
          type="button"
          className="pdp-topbar-back"
          onClick={handleBack}
          aria-label="Back"
        >
          <Ico.Back />
        </button>
        <span className="pdp-topbar-title serif">Karni Paridhan</span>
        <div className="pdp-topbar-actions">
          <button
            type="button"
            className={`pdp-topbar-btn ${wishlisted ? "pdp-topbar-btn--active" : ""}`}
            onClick={() =>
              toggleWishlist({
                productId: product.id,
                isCurrentlyWishlisted: wishlisted,
              })
            }
            aria-label="Wishlist"
          >
            <Ico.Heart filled={wishlisted} />
          </button>
          <button
            type="button"
            className="pdp-topbar-btn"
            onClick={handleShare}
            aria-label="Share"
          >
            <Ico.Share />
          </button>
        </div>
      </div>

      {/* ── Scrollable Body ──────────────────────────────────────────────── */}
      <div className="pdp-body">
        <Breadcrumb
          category={product.categoryName}
          name={product.title}
          onBack={handleBack}
        />

        <div className="pdp-main-grid">
          {/* LEFT: Gallery */}
          <div className="pdp-left">
            <ProductGallery images={gallery} productName={product.title} />
          </div>

          {/* RIGHT: Info */}
          <div className="pdp-right">
            <div className="pdp-title-block">
              <p className="pdp-eyebrow">{product.categoryName || "Ethnic Wear"}</p>
              <h1 className="pdp-name serif">{product.title}</h1>
              {product.fabric_details && (
                <p className="pdp-tagline">{product.fabric_details}</p>
              )}

              <div className="pdp-rating-row">
                <Stars rating={4.8} />
                <span className="pdp-rating-num">4.8</span>
                <span className="pdp-rating-ct">(Verified Quality)</span>
              </div>

              <div className="pdp-price-row">
                <span className="pdp-price">{formatPrice(unitPrice)}</span>
                {strikePrice > unitPrice && (
                  <>
                    <span className="pdp-mrp">
                      MRP <s>{formatPrice(strikePrice)}</s>
                    </span>
                    {disc > 0 && (
                      <span
                        className="savings-tag"
                        style={{
                          backgroundColor: "#d32f2f",
                          color: "#fff",
                          marginLeft: "12px",
                          padding: "4px 8px",
                          borderRadius: "4px",
                          fontSize: "0.85rem",
                          fontWeight: "bold",
                        }}
                      >
                        {disc}% OFF
                      </span>
                    )}
                  </>
                )}
              </div>
              <p className="pdp-tax-note">Inclusive of all taxes</p>

              {/* Stock + Delivery */}
              <div
                className="pdp-availability"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  marginTop: "10px",
                }}
              >
                {inStock ? (
                  <span className="pdp-in-stock">
                    ● In Stock
                    {variants.length > 0 && stockCount <= 5
                      ? ` (Only ${stockCount} left)`
                      : ""}
                  </span>
                ) : (
                  <span
                    className="pdp-in-stock"
                    style={{ color: "#b91c1c" }}
                  >
                    ● Out of Stock
                  </span>
                )}

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      backgroundColor: "#fafafa",
                      border: "1px solid #e0e0e0",
                      padding: "8px 14px",
                      borderRadius: "6px",
                      color: "#263f22ff",
                      boxShadow: "0 1px 2px rgba(63, 105, 57, 0.03)",
                    }}
                  >
                    <div style={{ width: "18px", height: "18px", color: "#555" }}>
                      <Ico.Truck />
                    </div>
                    <span style={{ fontSize: "0.85rem", fontWeight: "600" }}>
                      Free Delivery
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      backgroundColor: "#fafafa",
                      border: "1px solid #e0e0e0",
                      padding: "8px 14px",
                      borderRadius: "6px",
                      color: "#30492fff",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
                    }}
                  >
                    <div style={{ width: "18px", height: "18px", color: "#555" }}>
                      <Ico.Return />
                    </div>
                    <span style={{ fontSize: "0.85rem", fontWeight: "600" }}>
                      7 Days Replacement
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <ColorSelector
              colors={colorOptions}
              selected={selectedColor}
              onSelect={(c) => {
                setSelectedColor(c);
                const matching = variants.filter(
                  (v) => v.color === c.name && Number(v.stock_quantity ?? 0) > 0
                );
                if (
                  matching.length > 0 &&
                  !matching.some((v) => v.size === selectedSize)
                ) {
                  setSelectedSize(matching[0].size || selectedSize);
                }
              }}
            />

            {sizeOptions.length > 0 && (
              <div ref={sizeRef}>
                <SizeSelector
                  sizes={sizeOptions}
                  selected={selectedSize}
                  onSelect={(s) => {
                    setSelectedSize(s);
                    setSizeError(false);
                  }}
                  inStockSizes={inStockSizesForColor}
                  sizeError={sizeError}
                  onGuideOpen={() => setShowSizeGuide(true)}
                />
              </div>
            )}

            <QuantitySelector
              qty={qty}
              setQty={setQty}
              maxQty={Math.min(10, Math.max(1, stockCount))}
              disabled={!inStock}
            />

            <div className="pdp-cta-row">
              <button
                type="button"
                className="pdp-btn-cart"
                onClick={handleAdd}
                disabled={!inStock}
                style={!inStock ? { opacity: 0.5, cursor: "not-allowed" } : undefined}
              >
                🛍 {inStock ? "Add to Cart" : "Out of Stock"}
              </button>
              <button
                type="button"
                className="pdp-btn-buy"
                onClick={handleBuy}
                disabled={!inStock}
                style={!inStock ? { opacity: 0.5, cursor: "not-allowed" } : undefined}
              >
                ⚡ Buy Now
              </button>
              <a
                href={`https://wa.me/${waNum}?text=${encodeURIComponent(
                  `Hi! I'm interested in:\n*${product.title}*${
                    selectedColor ? `\nColor: ${selectedColor.name}` : ""
                  }${selectedSize ? `\nSize: ${selectedSize}` : ""}\n\nPlease share more details.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="pdp-btn-wa"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  width="18"
                  height="18"
                  style={{ flexShrink: 0 }}
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
                Enquiry on WhatsApp
              </a>
            </div>

            <TrustBadges />
          </div>
        </div>

        <div className="pdp-sections-wrap">
          <Description product={product} />
          <Specifications product={product} selectedVariant={activeVariant} />
          <SimilarProducts
            products={similarList}
            currentId={product.id}
            onSelectProduct={(p) => p?.slug && navigate(`/product/${p.slug}`)}
          />
        </div>
      </div>

      <StickyBuyBar
        price={unitPrice}
        originalPrice={strikePrice}
        discountPct={disc}
        inStock={inStock}
        onAdd={handleAdd}
        onBuy={handleBuy}
        productName={product.title}
        selectedSize={selectedSize}
        whatsappNumber={waNum}
      />

      {showSizeGuide && (
        <SizeGuideModal
          guide={SIZE_GUIDE_DATA}
          onClose={() => setShowSizeGuide(false)}
        />
      )}

      <CartDrawer />
    </div>
  );
}
