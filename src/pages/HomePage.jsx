import { useState } from "react";
import Loader from "../components/common/Loader";
import Footer from "../components/layout/Footer";
import Navbar from "../components/layout/Navbar";
import CartDrawer from "../components/store/CartDrawer";
import OfferBannerSection from "../components/store/OfferBannerSection";
import PaymentModal from "../components/store/PaymentModal";
import ProductGrid from "../components/store/ProductGrid";
import SalePopup from "../components/store/SalePopup";
import WhatsAppFloat from "../components/store/WhatsAppFloat";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import ProductDetailPage from "./ProductDetailPage";

export default function HomePage({ products, loading }) {
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [directBuyProduct, setDirectBuyProduct] = useState(null);
  const [activeCategory, setActiveCategory] = useState("All");
  const [showSalePopup, setShowSalePopup] = useState(true);

  const { addToCart } = useCart();
  const { isAuthenticated, openAuthModal } = useAuth();

  function handleCategorySelect(categoryName) {
    setActiveCategory(categoryName);
    setTimeout(() => {
      document.getElementById("products")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 50);
  }

  function handleProtectedAddToCart(productToAdd, closeSelected = false) {
    if (!isAuthenticated) {
      openAuthModal({
        title: "Sign in to Continue",
        subtitle: `Please sign in to add "${productToAdd.name}" to your cart.`,
        onSuccess: () => {
          addToCart(productToAdd);
          if (closeSelected) setSelectedProduct(null);
        },
      });
      return;
    }
    addToCart(productToAdd);
    if (closeSelected) setSelectedProduct(null);
  }

  function handleProtectedCardBuyNow(productToOpen) {
    if (!isAuthenticated) {
      openAuthModal({
        title: "Sign in to Buy Now",
        subtitle: `Please sign in to buy "${productToOpen.name}".`,
        onSuccess: () => setSelectedProduct(productToOpen),
      });
      return;
    }
    setSelectedProduct(productToOpen);
  }

  function handleProtectedDirectBuy(productToBuy) {
    if (!isAuthenticated) {
      openAuthModal({
        title: "Sign in to Checkout",
        subtitle: `Please sign in to purchase "${productToBuy.name}".`,
        onSuccess: () => {
          setDirectBuyProduct(productToBuy);
          setSelectedProduct(null);
        },
      });
      return;
    }
    setDirectBuyProduct(productToBuy);
    setSelectedProduct(null);
  }

  return (
    <main>
      <Navbar onCategorySelect={handleCategorySelect} />
      <OfferBannerSection />

      {loading ? (
        <Loader message="Loading our Royal Collection…" />
      ) : (
        <ProductGrid
          products={products}
          onOpen={setSelectedProduct}
          onAdd={(prod) => handleProtectedAddToCart(prod, false)}
          onBuyNow={handleProtectedCardBuyNow}
          activeCategory={activeCategory}
          setActiveCategory={setActiveCategory}
        />
      )}

      <Footer />

      {selectedProduct && (
        <ProductDetailPage
          product={selectedProduct}
          allProducts={products}
          onClose={() => setSelectedProduct(null)}
          onAdd={(productWithOptions) =>
            handleProtectedAddToCart(productWithOptions, true)
          }
          onBuyNow={handleProtectedDirectBuy}
        />
      )}

      {directBuyProduct && (
        <PaymentModal
          subtotal={directBuyProduct.price * (directBuyProduct.qty || 1)}
          productName={directBuyProduct.name}
          selectedSize={directBuyProduct.selectedSize}
          items={[directBuyProduct]}
          onClose={() => setDirectBuyProduct(null)}
          onSuccess={() => setDirectBuyProduct(null)}
        />
      )}

      <CartDrawer />
      {showSalePopup && <SalePopup onClose={() => setShowSalePopup(false)} />}
      <WhatsAppFloat hidden={Boolean(directBuyProduct)} />
    </main>
  );
}
