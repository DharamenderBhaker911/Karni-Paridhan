// ─── Rich Product Data Enhancer ────────────────────────────────────────────
// Adds PDP-level attributes dynamically using centralized mockStoreData.

import {
  COLOR_PALETTES,
  FABRIC_CARE_MAP,
  FAQS_MAP,
  HIGHLIGHTS_MAP,
  REVIEWS_DATA,
  SIZES_ALL,
  SIZES_POSAK,
  SIZE_GUIDE,
  SPECS_MAP,
} from "./mockStoreData";

function getDeliveryDate() {
  const d = new Date();
  d.setDate(d.getDate() + 4 + Math.floor(Math.random() * 3));
  return d.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });
}

function buildColorGalleries(galleryImages) {
  const map = {};
  const allColors = Object.values(COLOR_PALETTES).flat();
  allColors.forEach((c, i) => {
    const start = i % Math.max(1, galleryImages.length);
    map[c.name] = galleryImages.slice(start).concat(galleryImages.slice(0, start));
  });
  return map;
}

export function enrichProduct(product) {
  const cat = product.category || product.category_name || "Rajputi Posak";
  const mainImage =
    product.image_url ||
    product.image ||
    "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=500";
  const galleryImages =
    product.gallery && product.gallery.length > 0 ? product.gallery : [mainImage];

  let enrichedPrice = product.price;
  let enrichedOriginalPrice = product.originalPrice;
  let discountPct = product.discount_percentage || 0;

  if (product.isFromApi) {
    enrichedPrice = Number(product.price) || 0;
    enrichedOriginalPrice =
      Number(product.original_price || product.originalPrice) || null;
    discountPct =
      product.discount_percentage ||
      (enrichedOriginalPrice && enrichedOriginalPrice > enrichedPrice
        ? Math.round(
          ((enrichedOriginalPrice - enrichedPrice) / enrichedOriginalPrice) * 100
        )
        : 0);
  } else if (!enrichedPrice) {
    let minPrice = 1000;
    let maxPrice = 3000;

    if (cat === "Rajputi Posak" || cat === "Rajputi Poshak") {
      minPrice = 2400;
      maxPrice = 4000;
    } else if (cat === "Kurta-Set" || cat === "Kurta-set") {
      minPrice = 1000;
      maxPrice = 2200;
    } else if (cat === "Anarkali") {
      minPrice = 1000;
      maxPrice = 2000;
    } else if (cat === "Suit") {
      minPrice = 1000;
      maxPrice = 3000;
    } else if (cat === "Purse" || cat === "Ladies Purse") {
      minPrice = 700;
      maxPrice = 2000;
    }

    const seed = product.id
      .toString()
      .split("")
      .reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const rand = ((seed * 9301 + 49297) % 233280) / 233280;

    enrichedPrice = Math.floor(minPrice + rand * (maxPrice - minPrice));
    enrichedOriginalPrice = enrichedPrice * 4;
    discountPct = 75;
  }

  const normalizedProduct = {
    ...product,
    category: cat,
    image: mainImage,
    gallery: galleryImages,
    price: enrichedPrice,
    originalPrice: enrichedOriginalPrice,
    discount_percentage: discountPct,
    sizes:
      product.sizes && product.sizes.length > 0
        ? product.sizes
        : cat === "Rajputi Posak"
          ? SIZES_POSAK
          : SIZES_ALL,
  };

  if (cat === "Purse" || normalizedProduct.isPurse) {
    return {
      ...normalizedProduct,
      tagline: "Style that speaks for itself.",
      rating: (4.4 + Math.random() * 0.5).toFixed(1),
      reviewCount: 40 + Math.floor(Math.random() * 200),
      colors: [],
      colorGalleries: {},
      highlights: HIGHLIGHTS_MAP.Purse,
      fabricCare: FABRIC_CARE_MAP.Purse,
      specs: SPECS_MAP.Purse,
      faqs: FAQS_MAP.Purse,
      reviews: REVIEWS_DATA,
      sizeGuide: null,
      deliveryDate: getDeliveryDate(),
      sizes: [],
    };
  }

  return {
    ...normalizedProduct,
    tagline:
      {
        Anarkali: "Wear the grace of tradition",
        "Kurta-Set": "Elegance meets everyday comfort",
        "Rajputi Posak": "Born royal. Crafted for queens.",
        Suit: "Crafted for every celebration.",
      }[cat] || "Celebrating Indian heritage",
    rating: (4.6 + Math.random() * 0.4).toFixed(1),
    reviewCount: 85 + Math.floor(Math.random() * 320),
    colors: COLOR_PALETTES[cat] || COLOR_PALETTES.Anarkali,
    highlights: HIGHLIGHTS_MAP[cat] || [],
    fabricCare: FABRIC_CARE_MAP[cat] || [],
    specs: SPECS_MAP[cat] || [],
    faqs: FAQS_MAP[cat] || [],
    reviews: REVIEWS_DATA,
    sizeGuide: SIZE_GUIDE,
    deliveryDate: getDeliveryDate(),
    sizes: cat === "Rajputi Posak" ? SIZES_POSAK : SIZES_ALL,
    colorGalleries: buildColorGalleries(
      normalizedProduct.gallery || [normalizedProduct.image]
    ),
  };
}
