import { useEffect, useMemo, useState } from "react";
import { ArrowUpDown, Search, ShoppingBag, X } from "lucide-react";
import ProductCard from "./ProductCard";

const ALL_SLUG = "";
const PAGE_SIZE = 8;

function ProductGridSkeleton() {
  return (
    <div
      className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6"
      aria-busy="true"
      aria-label="Loading products"
    >
      {Array.from({ length: 8 }, (_, idx) => (
        <article key={idx} className="pc animate-pulse">
          <div className="pc__img-wrap">
            <div className="pc__skeleton" />
          </div>
          <div className="pc__info">
            <div
              className="pc__skeleton"
              style={{
                height: "16px",
                width: "80%",
                borderRadius: "4px",
                marginBottom: "8px",
              }}
            />
            <div
              className="pc__skeleton"
              style={{
                height: "14px",
                width: "45%",
                borderRadius: "4px",
                marginBottom: "10px",
              }}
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

function getEffectivePrice(product) {
  const base = Number(product?.base_price ?? product?.originalPrice ?? 0);
  const disc =
    product?.discount_price !== null && product?.discount_price !== undefined
      ? Number(product.discount_price)
      : null;
  if (disc !== null && disc > 0 && disc < base) return disc;
  return Number(product?.price ?? base ?? 0);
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
  searchQuery = "",
  onSearchChange,
  sortBy: externalSortBy,
  onSortChange,
  onResetFilters,
  totalCount,
  headingLabel,
}) {
  const [page, setPage] = useState(1);
  const [searchDraft, setSearchDraft] = useState(searchQuery);
  const [internalSort, setInternalSort] = useState("newest");

  const sortBy = externalSortBy ?? internalSort;

  useEffect(() => {
    setSearchDraft(searchQuery);
  }, [searchQuery]);

  // 350ms debounced search trigger
  useEffect(() => {
    if (!onSearchChange) return undefined;
    const timer = setTimeout(() => {
      if (searchDraft.trim() !== searchQuery.trim()) {
        setPage(1);
        onSearchChange(searchDraft.trim());
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchDraft, searchQuery, onSearchChange]);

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
      const name =
        p.categoryName ||
        p.category?.name ||
        (typeof p.category === "string" ? p.category : "");
      const slug =
        p.categorySlug ||
        p.category?.slug ||
        name.toLowerCase().replace(/\s+/g, "-");
      if (name && slug && !seen.has(slug)) {
        seen.add(slug);
        base.push({ name, slug });
      }
    });
    return base;
  }, [apiCategories, products]);

  const activeTab =
    filterTabs.find((t) => t.slug === activeCategorySlug) || filterTabs[0];

  const sortedProducts = useMemo(() => {
    let list = [...products];
    if (!onSearchChange && searchDraft.trim()) {
      const q = searchDraft.trim().toLowerCase();
      list = list.filter((p) =>
        String(p.title || p.name || "").toLowerCase().includes(q)
      );
    }

    if (sortBy === "price_asc") {
      list.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    } else if (sortBy === "price_desc") {
      list.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    }
    return list;
  }, [products, sortBy, onSearchChange, searchDraft]);

  const totalPages = Math.max(1, Math.ceil(sortedProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = sortedProducts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );
  const displayedCount =
    totalCount !== undefined && totalCount !== null
      ? totalCount
      : sortedProducts.length;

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

  function handleSortSelect(nextSort) {
    setPage(1);
    if (onSortChange) {
      onSortChange(nextSort);
    } else {
      setInternalSort(nextSort);
    }
  }

  function handleClearAll() {
    setSearchDraft("");
    setPage(1);
    if (onResetFilters) {
      onResetFilters();
    } else {
      if (onSearchChange) onSearchChange("");
      if (onCategoryChange) onCategoryChange(ALL_SLUG);
      if (onSortChange) onSortChange("newest");
      else setInternalSort("newest");
    }
  }

  function goToPage(p) {
    setPage(p);
    setTimeout(() => {
      document
        .getElementById("products")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  const hasActiveFilters =
    activeCategorySlug !== ALL_SLUG || Boolean(searchDraft.trim());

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

      {/* Search & Sort Controls */}
      <div className="mx-auto mb-5 flex w-full max-w-[1200px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A1C24]/70" />
          <input
            id="shop-search-input"
            type="search"
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
            placeholder="Search Rajputi Poshak, Anarkali, Kurta Set..."
            aria-label="Search products"
            className="w-full rounded-full border border-[#C59D5F]/45 bg-white py-2.5 pl-10 pr-9 text-sm text-[#1F2937] placeholder-gray-400 shadow-sm outline-none transition focus:border-[#7A1C24]"
          />
          {searchDraft && (
            <button
              type="button"
              onClick={() => {
                setSearchDraft("");
                if (onSearchChange) {
                  setPage(1);
                  onSearchChange("");
                }
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <ArrowUpDown className="h-4 w-4 text-[#7A1C24]" />
          <label
            htmlFor="shop-sort-select"
            className="text-xs font-semibold uppercase tracking-wide text-gray-600"
          >
            Sort:
          </label>
          <select
            id="shop-sort-select"
            value={sortBy}
            onChange={(e) => handleSortSelect(e.target.value)}
            className="rounded-full border border-[#C59D5F]/45 bg-white px-3.5 py-2 text-xs font-semibold text-[#1F2937] shadow-sm outline-none transition focus:border-[#7A1C24]"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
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
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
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
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#7A1C24]/10 text-[#7A1C24]">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <p className="shop-empty__text">
            {searchDraft.trim()
              ? `No products matched "${searchDraft.trim()}".`
              : activeCategorySlug === ALL_SLUG
              ? "No products available yet. Products added from the Admin Panel will appear here."
              : `No products in the "${activeTab.name}" category yet.`}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearAll}
              className="btn-primary mt-4"
            >
              Explore Collection
            </button>
          )}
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
