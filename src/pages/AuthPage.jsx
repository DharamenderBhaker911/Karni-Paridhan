import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import AuthPanel from "../components/auth/AuthPanel";
import { useAuth } from "../context/AuthContext";

export default function AuthPage({ initialMode = "LOGIN" }) {
  const { isAuthenticated, loading, completeAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const rawFrom = location.state?.from?.pathname;
  const redirectTo =
    typeof rawFrom === "string" &&
    rawFrom.startsWith("/") &&
    !rawFrom.startsWith("//")
      ? rawFrom
      : "/";

  useEffect(() => {
    document.title =
      initialMode === "REGISTER"
        ? "Create Account | Karni Paridhan"
        : "Sign In | Karni Paridhan";
    return () => {
      document.title = "Karani Paridhan | Authentic Rajputi Poshak & Ethnic Wear";
    };
  }, [initialMode]);

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [loading, isAuthenticated, navigate, redirectTo]);

  const handleAuthenticated = (data) => {
    completeAuth(data);
    navigate(redirectTo, { replace: true });
  };

  return (
    <div
      className="min-h-screen w-full overflow-x-hidden px-4 py-6 sm:px-6 sm:py-10"
      style={{
        background:
          "radial-gradient(ellipse 80% 55% at 15% 0%, rgba(122,28,36,0.09) 0%, transparent 55%), radial-gradient(ellipse 70% 50% at 90% 100%, rgba(196,154,60,0.12) 0%, transparent 55%), #FAF6F0",
      }}
    >
      <div className="mx-auto flex max-w-[920px] flex-col">
        <header className="mb-6 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full border border-[#E2D6C8] bg-white/90 px-4 py-2 text-xs font-semibold text-[#5A2D38] shadow-xs transition hover:border-[#C49A3C] hover:text-[#7A1C24]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Storefront
          </Link>

          <Link to="/" className="hidden items-center gap-2.5 sm:inline-flex">
            <img
              src="/logo.png"
              alt="Karni Paridhan"
              className="h-9 w-9 aspect-square rounded-full bg-[#4A0D18] object-cover ring-1 ring-[#C9A227]/70"
            />
            <span className="serif text-base font-bold tracking-wide text-[#4A0D18]">
              Karni Paridhan
            </span>
          </Link>
        </header>

        <main className="my-auto flex w-full items-center justify-center py-2 sm:py-4">
          <AuthPanel
            variant="page"
            initialMode={initialMode}
            title="Welcome Back"
            subtitle="Sign in to track your orders, saved wishlist, and faster checkout."
            onAuthenticated={handleAuthenticated}
          />
        </main>
      </div>
    </div>
  );
}
