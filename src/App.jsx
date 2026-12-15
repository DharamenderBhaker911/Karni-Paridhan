import { useEffect, useState } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import AuthModal from "./components/auth/AuthModal";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { enrichProduct } from "./data/productEnricher";

import AboutPage from "./pages/AboutPage";
import AdminPage from "./pages/AdminPage";
import ContactPage from "./pages/ContactPage";
import FaqsPage from "./pages/FaqsPage";
import HomePage from "./pages/HomePage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import ProfilePage from "./pages/ProfilePage";
import ShippingReturnsPage from "./pages/ShippingReturnsPage";
import SizeGuidePage from "./pages/SizeGuidePage";
import TermsPage from "./pages/TermsPage";
import TrackOrderPage from "./pages/TrackOrderPage";
import WishlistPage from "./pages/WishlistPage";

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/" replace />;
  return children;
}

function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated || !isAdmin) return <Navigate to="/" replace />;
  return children;
}

function App() {
  const [productList, setProductList] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  useEffect(() => {
    async function loadProducts() {
      setLoadingProducts(true);
      try {
        const { getAllProducts } = await import("./services/firestoreService");
        const fsProducts = await getAllProducts();
        if (Array.isArray(fsProducts) && fsProducts.length > 0) {
          const enrichedFs = fsProducts.map((p) =>
            enrichProduct({
              ...p,
              id: p.id || String(Date.now() + Math.random()),
              category: p.category_name || p.category || "Rajputi Posak",
              image: p.image_url || p.image || "",
              gallery:
                p.gallery && p.gallery.length > 0
                  ? p.gallery
                  : p.image_url
                    ? [p.image_url]
                    : [],
              isFromApi: true,
            })
          );
          setProductList(enrichedFs);
        } else {
          setProductList([]);
        }
      } catch (e) {
        console.warn("Firestore product load failed:", e);
        setProductList([]);
      } finally {
        setLoadingProducts(false);
      }
    }

    loadProducts();
    const interval = setInterval(loadProducts, 60_000);
    return () => clearInterval(interval);
  }, []);

  return (
    <HashRouter>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route
              path="/"
              element={<HomePage products={productList} loading={loadingProducts} />}
            />

            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/size-guide" element={<SizeGuidePage />} />
            <Route path="/shipping-returns" element={<ShippingReturnsPage />} />
            <Route path="/faqs" element={<FaqsPage />} />
            <Route path="/privacy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/track-order" element={<TrackOrderPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />

            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-orders"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminPage />
                </AdminRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <AuthModal />
        </CartProvider>
      </AuthProvider>
    </HashRouter>
  );
}

export default App;
