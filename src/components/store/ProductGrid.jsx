import { useMemo, useState } from "react";
import ProductCard from "./ProductCard";

const ALL_SLUG = "";
const PAGE_SIZE = 8;

function ProductGridSkeleton() {
  return (
    <div className="shop-grid" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: 8 }, (_, idx) => (
        <article key={idx} className="pc">
          <div className="pc__img-wrap">
            <div className="pc__skeleton" />
          </div>
          <div className="pc__info">
            <div
              className="pc__skeleton"
              style={{ height: "16px", width: "80%", borderRadius: "4px", marginBottom: "8px" }}
            />
            <div
              className="pc__skeleton"
              style={{ height: "14px", width: "45%", borderRadius: "4px", marginBottom: "10px" }}
            />
            <div
              className="pc__skeleton"
              style={{ height: "34px", width: "100%", borderRadius: "6px" }}
            />
          </div>
        </article>
      ))}
    </div>
  );
}

function ProductGrid({
  products = [],
  categories: apiCategories = [],
  loading = false,
  onOpen,
  onAdd,
  onBuyNow,
  activeCategorySlug = ALL_SLUG,
  onCategoryChange,
  totalCount,
  headingLabel,
}) {
  const [page, setPage] = useState(1);

  const filterTabs = useMemo(() => {
    const base = [{ name: "All", slug: ALL_SLUG }];
    if (Array.isArray(apiCategories) && apiCategories.length > 0) {
      apiCategories.forEach((cat) => {
        if (cat?.slug && cat?.name) {
          base.push({ name: cat.name, slug: cat.slug });
        }
      });
      return base;
    }

    const seen = new Set();
    products.forEach((p) => {
      const name = p.categoryName || p.category?.name || (typeof p.category === "string" ? p.category : "");
      const slug = p.categorySlug || p.category?.slug || name.toLowerCase().replace(/\s+/g, "-");
      if (name && slug && !seen.has(slug)) {
        seen.add(slug);
        base.push({ name, slug });
      }
    });
    return base;
  }, [apiCategories, products]);

  const activeTab =
    filterTabs.find((t) => t.slug === activeCategorySlug) || filterTabs[0];

  const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = products.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );
  const displayedCount =
    totalCount !== undefined && totalCount !== null ? totalCount : products.length;

  function handleFilter(slug) {
    setPage(1);
    if (onCategoryChange) {
      onCategoryChange(slug);
    }
    setTimeout(() => {
      document
        .getElementById("products")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  function goToPage(p) {
    setPage(p);
    setTimeout(() => {
      document
        .getElementById("products")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  return (
    <section className="shop-section" id="products">
      {/* Section header */}
      <div className="shop-header">
        <div className="shop-header__left">
          <p className="shop-eyebrow">Our Collection</p>
          <h2 className="shop-title serif">
            {headingLabel ||
              (activeTab.slug === ALL_SLUG ? "Shop All Products" : activeTab.name)}
          </h2>
          {!loading && (
            <p className="shop-count">
              {displayedCount} item{displayedCount !== 1 ? "s" : ""} found
            </p>
          )}
        </div>
        <div className="shop-header__right">
          <span className="shop-sale-badge">🔥 SALE — Limited Time</span>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="shop-filters" role="group" aria-label="Filter by category">
        {filterTabs.map((cat) => (
          <button
            key={cat.slug || "all"}
            type="button"
            className={`shop-filter-btn ${
              activeCategorySlug === cat.slug ? "shop-filter-btn--active" : ""
            }`}
            onClick={() => handleFilter(cat.slug)}
            aria-pressed={activeCategorySlug === cat.slug}
          >
            {cat.slug === ALL_SLUG ? "🛍 All" : cat.name}
          </button>
        ))}
      </div>

      {/* Product Grid */}
      {loading ? (
        <ProductGridSkeleton />
      ) : paginated.length > 0 ? (
        <div className="shop-grid">
          {paginated.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onOpen={onOpen}
              onAdd={onAdd}
              onBuyNow={onBuyNow}
            />
          ))}
        </div>
      ) : (
        <div className="shop-empty">
          <p className="shop-empty__icon">🛍️</p>
          <p className="shop-empty__text">
            {activeCategorySlug === ALL_SLUG
              ? "No products available yet. Products added from the Admin Panel will appear here."
              : `No products in the "${activeTab.name}" category yet.`}
          </p>
        </div>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="shop-pagination">
          <button
            className="shop-pg-btn"
            onClick={() => goToPage(safePage - 1)}
            disabled={safePage === 1}
            aria-label="Previous page"
          >
            ← Prev
          </button>

          <div className="shop-pg-nums">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                className={`shop-pg-num ${
                  n === safePage ? "shop-pg-num--active" : ""
                }`}
                onClick={() => goToPage(n)}
                aria-label={`Page ${n}`}
                aria-current={n === safePage ? "page" : undefined}
              >
                {n}
              </button>
            ))}
          </div>

          <button
            className="shop-pg-btn"
            onClick={() => goToPage(safePage + 1)}
            disabled={safePage === totalPages}
            aria-label="Next page"
          >
            Next →
          </button>
        </div>
      )}
    </section>
  );
}

export default ProductGrid;
