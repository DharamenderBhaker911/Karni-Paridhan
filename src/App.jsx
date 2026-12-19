import { Suspense, lazy, useEffect } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import AuthModal from "./components/auth/AuthModal";
import BrandSplash from "./components/common/BrandSplash";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { StoreProvider } from "./context/StoreContext";

const HomePage = lazy(() => import("./pages/HomePage"));
const ProductDetailPage = lazy(() => import("./pages/ProductDetailPage"));
const CheckoutPage = lazy(() => import("./pages/CheckoutPage"));
const UpiPaymentPage = lazy(() => import("./pages/UpiPaymentPage"));
const OrderSuccessPage = lazy(() => import("./pages/OrderSuccessPage"));
const OrdersPage = lazy(() => import("./pages/OrdersPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const WishlistPage = lazy(() => import("./pages/WishlistPage"));
const AuthPage = lazy(() => import("./pages/AuthPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const SizeGuidePage = lazy(() => import("./pages/SizeGuidePage"));
const ShippingReturnsPage = lazy(() => import("./pages/ShippingReturnsPage"));
const FaqsPage = lazy(() => import("./pages/FaqsPage"));
const PrivacyPolicyPage = lazy(() => import("./pages/PrivacyPolicyPage"));
const TermsPage = lazy(() => import("./pages/TermsPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

const ADMIN_CONSOLE_URL =
  import.meta.env.VITE_ADMIN_URL ||
  (import.meta.env.DEV ? "http://localhost:5174" : "");

function PageFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-[#FAF8F5]">
      <div className="flex flex-col items-center gap-3">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-[#7A1C24] border-t-transparent" />
        <p className="text-xs font-medium text-stone-500">
          Loading Karani Paridhan...
        </p>
      </div>
    </div>
  );
}

function AdminPortalRedirect() {
  const { isAuthenticated, isAdmin, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (isAuthenticated && isAdmin && ADMIN_CONSOLE_URL) {
      window.location.replace(ADMIN_CONSOLE_URL);
    }
  }, [loading, isAuthenticated, isAdmin]);

  if (loading) return <PageFallback />;
  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/" replace />;
  }
  if (!ADMIN_CONSOLE_URL) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F5] px-4 text-center">
      <p className="text-sm font-medium text-stone-700">
        Redirecting to the Karani Paridhan Admin Console...
      </p>
      <a
        href={ADMIN_CONSOLE_URL}
        className="mt-4 rounded-xl bg-[#7A1C24] px-5 py-2.5 text-sm font-semibold text-white"
      >
        Open Admin Console
      </a>
    </div>
  );
}

function App() {
  return (
    <HashRouter>
      <BrandSplash />
      <AuthProvider>
        <StoreProvider>
          <CartProvider>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/shop" element={<HomePage />} />
                <Route path="/product/:slug" element={<ProductDetailPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/pay/:orderId" element={<UpiPaymentPage />} />
                <Route path="/order-success/:orderId" element={<OrderSuccessPage />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/my-orders" element={<Navigate to="/orders" replace />} />

                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/size-guide" element={<SizeGuidePage />} />
                <Route path="/shipping-returns" element={<ShippingReturnsPage />} />
                <Route path="/faqs" element={<FaqsPage />} />
                <Route path="/privacy" element={<PrivacyPolicyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/track-order" element={<Navigate to="/orders" replace />} />
                <Route path="/wishlist" element={<WishlistPage />} />
                <Route path="/login" element={<AuthPage initialMode="LOGIN" />} />
                <Route path="/register" element={<AuthPage initialMode="REGISTER" />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/admin" element={<AdminPortalRedirect />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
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
