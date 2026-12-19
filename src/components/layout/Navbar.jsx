import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { useStore } from "../../context/StoreContext";
import { brandImages } from "../../utils/brandAssets";

function getCategoryIcon(name = "") {
  const lower = name.toLowerCase();
  if (lower.includes("posak")) return "👑";
  if (lower.includes("purse")) return "👜";
  if (lower.includes("anarkali")) return "🌸";
  if (lower.includes("suit")) return "👘";
  return "✨";
}

function Navbar({ onCategorySelect }) {
  const { cartCount, setCartOpen } = useCart();
  const { isAuthenticated, isAdmin, user, logout, openAuthModal } = useAuth();
  const { categories: storeCategories } = useStore();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileCategoryOpen, setMobileCategoryOpen] = useState(false);

  const dropdownRef = useRef(null);
  const accountRef = useRef(null);

  const categoriesList = useMemo(
    () =>
      (storeCategories || []).map((c) => ({
        id: c.id,
        label: c.name,
        slug: c.slug,
        icon: getCategoryIcon(c.name),
      })),
    [storeCategories]
  );

  function handleSelectCategory(catSlug) {
    if (onCategorySelect) {
      navigateHomeAndScroll("products");
      onCategorySelect(catSlug);
      return;
    }
    navigate(catSlug ? `/?category=${encodeURIComponent(catSlug)}` : "/");
    setTimeout(() => {
      document.getElementById("products")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 120);
  }

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setCategoryOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function navigateHomeAndScroll(hash) {
    if (window.location.hash.startsWith("#/") && window.location.hash !== "#/") {
      navigate("/");
      setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
      return;
    }
    document.getElementById(hash)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  const displayFirstName =
    user?.full_name?.split(" ")[0] ||
    user?.email?.split("@")[0] ||
    user?.phone ||
    "Account";

  const displayFullIdentity =
    user?.full_name || user?.email || user?.phone || "Customer";

  return (
    <>
      <header className="site-header">
        <button
          className={`mobile-menu-btn ${mobileOpen ? "open" : ""}`}
          type="button"
          aria-label="Toggle menu"
          onClick={() => setMobileOpen((v) => !v)}
        >
          <span className="mobile-menu-bars">
            <span />
            <span />
            <span />
          </span>
          <span className="mobile-menu-label">{mobileOpen ? "Close" : "Menu"}</span>
        </button>

        <Link to="/" className="brand-mark" aria-label="Karni Paridhan home">
          <img src={brandImages.logo} alt="Karni Paridhan" />
          <span>Karni Paridhan</span>
        </Link>

        <nav className="header-nav" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => navigateHomeAndScroll("top")}
            className="nav-link bg-transparent border-0 cursor-pointer"
          >
            Home
          </button>

          <div className="nav-dropdown" ref={dropdownRef}>
            <button
              type="button"
              className={`nav-link nav-dropdown-trigger ${categoryOpen ? "active" : ""}`}
              onClick={() => setCategoryOpen((v) => !v)}
              aria-expanded={categoryOpen}
              aria-haspopup="true"
            >
              Category
              <svg
                className={`dropdown-chevron ${categoryOpen ? "rotated" : ""}`}
                width="12"
                height="12"
                viewBox="0 0 12 12"
                fill="none"
              >
                <path
                  d="M2 4L6 8L10 4"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {categoryOpen && (
              <div className="dropdown-menu">
                <div className="dropdown-arrow" />
                {categoriesList.length > 0 ? (
                  categoriesList.map((cat) => (
                    <button
                      key={cat.slug || cat.label}
                      type="button"
                      className="dropdown-item w-full text-left bg-transparent border-0 cursor-pointer"
                      onClick={() => {
                        setCategoryOpen(false);
                        handleSelectCategory(cat.slug);
                      }}
                    >
                      <span className="dropdown-item-icon">{cat.icon}</span>
                      <span>{cat.label}</span>
                    </button>
                  ))
                ) : (
                  <button
                    type="button"
                    className="dropdown-item w-full text-left bg-transparent border-0 cursor-pointer"
                    onClick={() => {
                      setCategoryOpen(false);
                      handleSelectCategory("");
                    }}
                  >
                    <span className="dropdown-item-icon">🛍</span>
                    <span>All Collections</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigateHomeAndScroll("products")}
            className="nav-link bg-transparent border-0 cursor-pointer"
          >
            Shop
          </button>
          <Link to="/track-order" className="nav-link">
            Track Order
          </Link>
          <Link to="/about" className="nav-link">
            About
          </Link>
          <Link to="/contact" className="nav-link">
            Contact
          </Link>
        </nav>

        <div className="header-actions flex items-center gap-2">
          <div className="nav-dropdown relative" ref={accountRef}>
            {isAuthenticated ? (
              <button
                type="button"
                className={`nav-link nav-dropdown-trigger flex items-center gap-1.5 ${
                  accountOpen ? "active" : ""
                }`}
                onClick={() => setAccountOpen((v) => !v)}
                aria-label="Account Menu"
              >
                <span className="text-lg">👤</span>
                <span
                  className="hidden md:inline max-w-[100px] truncate"
                  style={{ fontSize: "0.8rem" }}
                >
                  {displayFirstName}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal()}
                className="header-login-btn"
                aria-label="Login or Register"
              >
                <span className="header-login-icon">👤</span>
                <span className="header-login-text">Login / Register</span>
              </button>
            )}

            {isAuthenticated && accountOpen && (
              <div
                className="dropdown-menu"
                style={{ right: 0, left: "auto", minWidth: "190px" }}
              >
                <div
                  className="dropdown-arrow"
                  style={{ right: "1rem", left: "auto" }}
                />
                <div className="dropdown-user-email">{displayFullIdentity}</div>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="dropdown-item"
                    onClick={() => setAccountOpen(false)}
                  >
                    <span>🛡️</span> Admin Panel
                  </Link>
                )}
                <Link
                  to="/orders"
                  className="dropdown-item"
                  onClick={() => setAccountOpen(false)}
                >
                  <span>🧾</span> My Orders
                </Link>
                <Link
                  to="/profile"
                  className="dropdown-item"
                  onClick={() => setAccountOpen(false)}
                >
                  <span>👤</span> My Profile
                </Link>
                <Link
                  to="/track-order"
                  className="dropdown-item"
                  onClick={() => setAccountOpen(false)}
                >
                  <span>🚚</span> Track My Order
                </Link>
                <Link
                  to="/wishlist"
                  className="dropdown-item"
                  onClick={() => setAccountOpen(false)}
                >
                  <span>❤️</span> My Wishlist
                </Link>
                <button
                  type="button"
                  className="dropdown-item dropdown-item--logout"
                  onClick={() => {
                    logout();
                    setAccountOpen(false);
                    navigate("/");
                  }}
                >
                  <span>🚪</span> Logout
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              const searchInput = document.getElementById("shop-search-input");
              if (searchInput) {
                searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
                setTimeout(() => searchInput.focus(), 250);
              } else {
                window.location.hash = "#/?focus=search";
              }
            }}
            aria-label="Search products"
            title="Search products"
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#C59D5F]/35 bg-white text-[#1F2937] hover:border-[#7A1C24] hover:text-[#7A1C24] transition ml-1"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </button>

          <button
            type="button"
            className="cart-btn ml-2"
            onClick={() => setCartOpen(true)}
            aria-label={`Open cart, ${cartCount} items`}
          >
            <span className="cart-icon">🛍</span>
            <span className="cart-text">Cart</span>
            <span className="cart-count" key={cartCount}>
              {cartCount}
            </span>
          </button>
        </div>
      </header>

      <nav
        className={`mobile-nav ${mobileOpen ? "open" : ""}`}
        aria-label="Mobile navigation"
      >
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="mobile-nav-link"
        >
          🏠 Home
        </Link>

        <div className="mobile-category">
          <button
            type="button"
            className="mobile-nav-link mobile-category-toggle bg-transparent border-0 w-full text-left"
            onClick={() => setMobileCategoryOpen((v) => !v)}
          >
            <span>🗂️ Category</span>
            <svg
              className={`dropdown-chevron ${mobileCategoryOpen ? "rotated" : ""}`}
              width="14"
              height="14"
              viewBox="0 0 12 12"
              fill="none"
            >
              <path
                d="M2 4L6 8L10 4"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          {mobileCategoryOpen && (
            <div className="mobile-category-items">
              {categoriesList.map((cat) => (
                <button
                  key={cat.slug || cat.label}
                  type="button"
                  className="mobile-category-item w-full text-left bg-transparent border-0 cursor-pointer"
                  onClick={() => {
                    setMobileOpen(false);
                    setMobileCategoryOpen(false);
                    handleSelectCategory(cat.slug);
                  }}
                >
                  <span>{cat.icon}</span> {cat.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            navigateHomeAndScroll("products");
          }}
          className="mobile-nav-link bg-transparent border-0 text-left w-full"
        >
          🛒 Shop Collection
        </button>
        <Link
          to="/track-order"
          onClick={() => setMobileOpen(false)}
          className="mobile-nav-link"
        >
          🚚 Track Order
        </Link>
        <Link
          to="/about"
          onClick={() => setMobileOpen(false)}
          className="mobile-nav-link"
        >
          🏛️ About Us
        </Link>
        <Link
          to="/contact"
          onClick={() => setMobileOpen(false)}
          className="mobile-nav-link"
        >
          📞 Contact Us
        </Link>

        {isAuthenticated ? (
          <>
            <Link
              to="/orders"
              onClick={() => setMobileOpen(false)}
              className="mobile-nav-link"
            >
              🧾 My Orders
            </Link>
            <Link
              to="/profile"
              onClick={() => setMobileOpen(false)}
              className="mobile-nav-link"
            >
              👤 My Profile
            </Link>
            <Link
              to="/wishlist"
              onClick={() => setMobileOpen(false)}
              className="mobile-nav-link"
            >
              ❤️ My Wishlist
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="mobile-nav-link"
              >
                🛡️ Admin Panel
              </Link>
            )}
            <button
              type="button"
              className="mobile-nav-link bg-transparent border-0 text-left w-full"
              style={{ color: "#ef4444" }}
              onClick={() => {
                logout();
                setMobileOpen(false);
                navigate("/");
              }}
            >
              🚪 Logout
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              openAuthModal();
            }}
            className="mobile-nav-link bg-transparent border-0 text-left w-full"
          >
            🔐 Login / Create Account
          </button>
        )}

        <button
          type="button"
          className="btn-primary"
          style={{ marginTop: "1rem", borderRadius: "999px", width: "100%" }}
          onClick={() => {
            setCartOpen(true);
            setMobileOpen(false);
          }}
        >
          🛍 View Cart ({cartCount})
        </button>
      </nav>
    </>
  );
}

export default Navbar;
