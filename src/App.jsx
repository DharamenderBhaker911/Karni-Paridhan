import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import AuthModal from "./components/auth/AuthModal";
import BrandSplash from "./components/common/BrandSplash";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { StoreProvider } from "./context/StoreContext";

import AboutPage from "./pages/AboutPage";
import AdminPage from "./pages/AdminPage";
import CheckoutPage from "./pages/CheckoutPage";
import ContactPage from "./pages/ContactPage";
import FaqsPage from "./pages/FaqsPage";
import HomePage from "./pages/HomePage";
import NotFoundPage from "./pages/NotFoundPage";
import OrdersPage from "./pages/OrdersPage";
import OrderSuccessPage from "./pages/OrderSuccessPage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import ProfilePage from "./pages/ProfilePage";
import ShippingReturnsPage from "./pages/ShippingReturnsPage";
import SizeGuidePage from "./pages/SizeGuidePage";
import TermsPage from "./pages/TermsPage";
import UpiPaymentPage from "./pages/UpiPaymentPage";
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
  return (
    <HashRouter>
      <BrandSplash />
      <AuthProvider>
        <StoreProvider>
          <CartProvider>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/shop" element={<HomePage />} />
              <Route path="/product/:slug" element={<ProductDetailPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/pay/:orderId" element={<UpiPaymentPage />} />
              <Route path="/order-success/:orderId" element={<OrderSuccessPage />} />
              <Route path="/orders" element={<OrdersPage />} />

              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/size-guide" element={<SizeGuidePage />} />
              <Route path="/shipping-returns" element={<ShippingReturnsPage />} />
              <Route path="/faqs" element={<FaqsPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/track-order" element={<Navigate to="/orders" replace />} />
              <Route path="/wishlist" element={<WishlistPage />} />

              <Route path="/profile" element={<ProfilePage />} />
              <Route
                path="/my-orders"
                element={<OrdersPage />}
              />

              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminPage />
                  </AdminRoute>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            <AuthModal />
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 3500,
                style: {
                  background: "#fdf8f2",
                  color: "#1F2937",
                  border: "1px solid rgba(197, 157, 95, 0.45)",
                  fontSize: "0.875rem",
                },
              }}
            />
          </CartProvider>
        </StoreProvider>
      </AuthProvider>
    </HashRouter>
  );
}

export default App;
