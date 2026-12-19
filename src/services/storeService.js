import api from "./api";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? "http://127.0.0.1:8000/api/v1" : "/api/v1");

function getBackendOrigin() {
  if (API_BASE_URL.startsWith("/")) {
    return typeof window !== "undefined" ? window.location.origin : "";
  }
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return typeof window !== "undefined" ? window.location.origin : "";
  }
}

export const BACKEND_ORIGIN = getBackendOrigin();

/**
 * Resolves a backend-returned image URL:
 * - Relative paths like `/uploads/...` or `uploads/...` are prefixed with backend origin.
 * - Full http(s) URLs (e.g. Cloudinary) or data/blob URLs are returned as-is.
 */
export function resolveImageUrl(url) {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }
  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${BACKEND_ORIGIN}${normalizedPath}`;
}

/**
 * Picks primary image URL (or first image) from a product's images array.
 */
export function getPrimaryProductImage(product) {
  if (!product) return "";
  const images = Array.isArray(product.images) ? product.images : [];
  if (images.length > 0) {
    const sorted = [...images].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
    );
    const primary = sorted.find((img) => img.is_primary) || sorted[0];
    if (primary?.image_url) {
      return resolveImageUrl(primary.image_url);
    }
  }
  if (product.image) return resolveImageUrl(product.image);
  if (product.image_url) return resolveImageUrl(product.image_url);
  return "";
}

/**
 * Normalizes a backend ProductResponse into storefront-friendly fields
 * while preserving original backend properties.
 */
export function normalizeProduct(product) {
  if (!product) return null;
  const basePrice = Number(product.base_price ?? product.originalPrice ?? 0);
  const discountPrice =
    product.discount_price !== null && product.discount_price !== undefined
      ? Number(product.discount_price)
      : null;
  const effectivePrice =
    discountPrice !== null && discountPrice > 0 && discountPrice < basePrice
      ? discountPrice
      : basePrice || Number(product.price ?? 0);
  const originalPrice =
    discountPrice !== null && discountPrice > 0 && discountPrice < basePrice
      ? basePrice
      : Number(product.originalPrice ?? 0);
  const discountPercentage =
    originalPrice > effectivePrice && originalPrice > 0
      ? Math.round(((originalPrice - effectivePrice) / originalPrice) * 100)
      : 0;

  const variants = Array.isArray(product.variants) ? product.variants : [];
  const sizes = Array.from(
    new Set(variants.map((v) => v.size).filter(Boolean))
  );
  const colors = Array.from(
    new Set(variants.map((v) => v.color).filter(Boolean))
  );
  const primaryImage = getPrimaryProductImage(product);

  const sortedImages = Array.isArray(product.images)
    ? [...product.images]
        .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
        .map((img) => ({
          ...img,
          resolved_url: resolveImageUrl(img.image_url),
        }))
    : [];

  return {
    ...product,
    title: product.title || product.name || "",
    name: product.title || product.name || "",
    price: effectivePrice,
    base_price: basePrice,
    discount_price: discountPrice,
    originalPrice,
    discount_percentage: discountPercentage,
    image: primaryImage,
    image_url: primaryImage,
    images: sortedImages,
    variants,
    sizes,
    colors,
    categoryName:
      typeof product.category === "string"
        ? product.category
        : product.category?.name || "",
    categorySlug:
      typeof product.category === "object" ? product.category?.slug || "" : "",
  };
}

/**
 * Build a standardized cart item payload from a product and selected/default variant.
 */
export function buildCartItemFromProduct(
  product,
  variantOverride = null,
  quantity = 1
) {
  if (!product) return null;
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const chosenVariant =
    variantOverride ||
    variants.find((v) => Number(v.stock_quantity ?? 0) > 0) ||
    variants[0];
  if (!chosenVariant) return null;

  const basePrice = Number(product.base_price ?? product.originalPrice ?? 0);
  const discountPrice =
    product.discount_price !== null && product.discount_price !== undefined
      ? Number(product.discount_price)
      : null;
  const effectiveProductPrice =
    discountPrice !== null && discountPrice > 0 && discountPrice < basePrice
      ? discountPrice
      : Number(product.price ?? basePrice ?? 0);

  const unitPrice =
    chosenVariant.price_override !== null &&
    chosenVariant.price_override !== undefined
      ? Number(chosenVariant.price_override)
      : effectiveProductPrice;

  return {
    product_id: product.id,
    variant_id: chosenVariant.id,
    title: product.title || product.name || "",
    slug: product.slug || "",
    image_url: product.image || getPrimaryProductImage(product),
    size: chosenVariant.size || "",
    color: chosenVariant.color || "",
    unit_price: Number.isFinite(unitPrice) ? unitPrice : 0,
    quantity: Math.max(1, Number(quantity || 1)),
    max_stock: Number(chosenVariant.stock_quantity ?? 0),
  };
}

export async function getHomepageData({ signal } = {}) {
  const { data } = await api.get("/store/homepage", { signal });
  return {
    banners: Array.isArray(data?.banners) ? data.banners : [],
    settings: data?.settings && typeof data.settings === "object" ? data.settings : {},
    categories: Array.isArray(data?.categories) ? data.categories : [],
    featured_products: Array.isArray(data?.featured_products)
      ? data.featured_products.map(normalizeProduct)
      : [],
  };
}

export async function getCategories({ signal } = {}) {
  const { data } = await api.get("/store/categories", { signal });
  return Array.isArray(data) ? data : [];
}

export async function getProducts(params = {}) {
  const { signal, ...rest } = params;
  const cleanParams = Object.fromEntries(
    Object.entries(rest).filter(
      ([, v]) => v !== undefined && v !== null && v !== ""
    )
  );
  const { data } = await api.get("/store/products", {
    params: cleanParams,
    signal,
  });
  if (Array.isArray(data)) {
    const items = data.map(normalizeProduct);
    return { items, total: items.length, page: 1, limit: items.length || 20 };
  }
  const items = Array.isArray(data?.items)
    ? data.items.map(normalizeProduct)
    : [];
  return {
    items,
    total: Number(data?.total ?? items.length),
    page: Number(data?.page ?? cleanParams.page ?? 1),
    limit: Number(data?.limit ?? cleanParams.limit ?? 20),
  };
}

export async function getProductBySlug(slug, { signal } = {}) {
  const { data } = await api.get(`/store/products/${encodeURIComponent(slug)}`, {
    signal,
  });
  return normalizeProduct(data);
}
