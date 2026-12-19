import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Truck,
  User,
  X,
} from "lucide-react";
import {
  getFirebaseAuthContext,
  isFirebaseConfigured,
} from "../../config/firebase";
import {
  extractApiErrorMessage,
  googleLogin,
  loginUser,
  registerUser,
  sendOtp,
} from "../../services/authService";
import OtpInput from "./OtpInput";

const INITIAL_COOLDOWN = 60;

const INPUT_BASE =
  "w-full rounded-xl border bg-white py-3 text-base text-[#1F1418] placeholder-[#9B858C] shadow-xs transition duration-150 sm:text-sm focus:outline-none focus:ring-4";

const INPUT_DEFAULT =
  "border-[#E2D6C8] hover:border-[#C49A3C]/70 focus:border-[#7A1C24] focus:ring-[#7A1C24]/10";

const INPUT_ERROR =
  "border-red-400 bg-red-50/30 focus:border-red-500 focus:ring-red-100";

const PRIMARY_BTN =
  "flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6B1525] via-[#7A1C24] to-[#560F1D] px-5 py-3 text-sm font-semibold tracking-wide text-[#FDF8F2] shadow-[0_6px_20px_rgba(107,21,37,0.28)] transition duration-150 hover:-translate-y-[1px] hover:shadow-[0_10px_26px_rgba(107,21,37,0.34)] active:translate-y-0 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-65 disabled:shadow-none focus:outline-none focus-visible:ring-4 focus-visible:ring-[#7A1C24]/25";

function getPasswordStrength(password) {
  if (!password) return { score: 0, label: "", tone: "bg-stone-200", text: "" };
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 1) {
    return { score: 1, label: "Weak", tone: "bg-red-500", text: "text-red-600" };
  }
  if (score === 2) {
    return { score: 2, label: "Fair", tone: "bg-amber-500", text: "text-amber-700" };
  }
  if (score === 3) {
    return { score: 3, label: "Good", tone: "bg-lime-600", text: "text-lime-700" };
  }
  return { score: 4, label: "Strong", tone: "bg-emerald-600", text: "text-emerald-700" };
}

function HeritageBrandPanel() {
  return (
    <aside
      className="relative hidden w-[43%] shrink-0 flex-col justify-between overflow-hidden p-8 text-[#FDF8F2] md:flex lg:p-10"
      style={{
        background:
          "linear-gradient(155deg, #3A0A14 0%, #56101F 48%, #26060D 100%)",
      }}
      aria-label="Karni Paridhan brand highlights"
    >
      {/* Subtle radial gold glow behind the emblem */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full opacity-35 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(212,175,55,0.65) 0%, rgba(212,175,55,0) 70%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -right-12 h-56 w-56 rounded-full opacity-20 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(212,175,55,0.75) 0%, rgba(212,175,55,0) 72%)",
        }}
      />

      {/* Restrained double-hairline ornamental frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3.5 rounded-xl border border-[#D4AF37]/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[18px] rounded-[10px] border border-[#D4AF37]/12"
      />

      {/* Top Emblem & Tagline */}
      <div className="relative z-10 flex flex-col items-center pt-3 text-center">
        <div className="relative mb-5">
          <div
            aria-hidden="true"
            className="absolute -inset-2 rounded-full border border-[#D4AF37]/30"
          />
          <img
            src="/logo.png"
            alt="Karni Paridhan Royal Emblem"
            className="h-28 w-28 aspect-square rounded-full bg-[#4A0D18] object-cover ring-2 ring-[#D4AF37]/80 shadow-[0_14px_38px_rgba(0,0,0,0.48)] lg:h-32 lg:w-32"
          />
        </div>

        <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#E5C76B]">
          Royal Rajputana Heritage
        </span>
        <h3 className="serif mt-2.5 text-2xl font-bold leading-tight text-[#FFF8EC] lg:text-[1.72rem]">
          Timeless Grace,
          <br />
          <span className="italic text-[#E8CD79]">Woven for You</span>
        </h3>
        <p className="mt-3 max-w-[16rem] text-xs leading-relaxed text-[#EEDFD9]/80">
          Authentic Rajputi poshaks, festive anarkalis, and handcrafted ethnic
          silhouettes delivered across India.
        </p>
      </div>

      {/* Subtle gold divider */}
      <div
        aria-hidden="true"
        className="relative z-10 my-5 flex items-center gap-3 px-2"
      >
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#D4AF37]/40 to-transparent" />
        <span className="h-1.5 w-1.5 rotate-45 bg-[#D4AF37]/70" />
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#D4AF37]/40 to-transparent" />
      </div>

      {/* Trust Pillars */}
      <div className="relative z-10 space-y-3.5 px-1">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/30 bg-[#D4AF37]/12 text-[#E8CD79]">
            <Award className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#FFF8EC]">
              Handcrafted Quality
            </p>
            <p className="text-[11px] leading-snug text-[#EEDFD9]/70">
              Artisan-finished fabrics &amp; rich zari detailing
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/30 bg-[#D4AF37]/12 text-[#E8CD79]">
            <Truck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#FFF8EC]">
              Pan-India Insured Delivery
            </p>
            <p className="text-[11px] leading-snug text-[#EEDFD9]/70">
              Free standard shipping on orders ₹999+
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/30 bg-[#D4AF37]/12 text-[#E8CD79]">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#FFF8EC]">
              Protected Checkout
            </p>
            <p className="text-[11px] leading-snug text-[#EEDFD9]/70">
              Verified OTP onboarding, instant UPI &amp; COD
            </p>
          </div>
        </div>
      </div>

      {/* Bottom heritage signature */}
      <div className="relative z-10 mt-6 text-center">
        <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#D4AF37]/65">
          Surat, Gujarat &middot; Est. 2010
        </p>
      </div>
    </aside>
  );
}

export default function AuthPanel({
  variant = "modal",
  initialMode = "LOGIN",
  title = "Welcome Back",
  subtitle = "Sign in to manage orders, wishlist, and faster checkout.",
  onAuthenticated,
  onClose,
  onBusyChange,
}) {
  const [mode, setMode] = useState(initialMode);
  const [registerChannel, setRegisterChannel] = useState("EMAIL");
  const [registerStep, setRegisterStep] = useState("VERIFY");

  // Sign In state
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register state
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [sentIdentifier, setSentIdentifier] = useState("");
  const [otp, setOtp] = useState("");
  const [fullName, setFullName] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Shared UI state
  const [cooldown, setCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [accountExistsConflict, setAccountExistsConflict] = useState(false);

  const loginPasswordRef = useRef(null);

  const isBusy = submitting || googleSubmitting;

  useEffect(() => {
    onBusyChange?.(isBusy);
  }, [isBusy, onBusyChange]);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const clearFeedback = (fieldKey) => {
    if (error) setError("");
    if (accountExistsConflict) setAccountExistsConflict(false);
    if (fieldKey && fieldErrors[fieldKey]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[fieldKey];
        return next;
      });
    }
  };

  const normalizeEmail = (value) => {
    const cleaned = value.trim().toLowerCase();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      throw new Error("Please enter a valid email address.");
    }
    return cleaned;
  };

  const normalizePhoneClient = (value) => {
    const cleaned = value.replace(/[\s\-()]/g, "");
    if (/^[6-9]\d{9}$/.test(cleaned)) {
      return `+91${cleaned}`;
    }
    if (/^\+[1-9]\d{7,14}$/.test(cleaned) && cleaned.length <= 15) {
      return cleaned;
    }
    throw new Error(
      "Enter a valid 10-digit Indian mobile number or E.164 format (e.g. +919876543210)."
    );
  };

  const switchMode = (nextMode, prefillIdentifier = "") => {
    if (isBusy) return;
    setMode(nextMode);
    setRegisterStep("VERIFY");
    setOtp("");
    setError("");
    setFieldErrors({});
    setAccountExistsConflict(false);
    if (nextMode === "LOGIN" && prefillIdentifier) {
      setLoginIdentifier(prefillIdentifier);
      setTimeout(() => loginPasswordRef.current?.focus(), 60);
    }
  };

  const switchRegisterChannel = (nextChannel) => {
    if (isBusy) return;
    setRegisterChannel(nextChannel);
    setRegisterStep("VERIFY");
    setOtp("");
    setError("");
    setFieldErrors({});
    setAccountExistsConflict(false);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setAccountExistsConflict(false);

    const raw = loginIdentifier.trim();
    const nextFieldErrors = {};
    let normalizedIdentifier = "";

    try {
      normalizedIdentifier = raw.includes("@")
        ? normalizeEmail(raw)
        : normalizePhoneClient(raw);
    } catch (validationErr) {
      nextFieldErrors.loginIdentifier = validationErr.message;
    }

    if (!loginPassword) {
      nextFieldErrors.loginPassword = "Please enter your password.";
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      const data = await loginUser({
        identifier: normalizedIdentifier,
        password: loginPassword,
      });
      onAuthenticated?.(data);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Invalid email/mobile or password."));
    } finally {
      setSubmitting(false);
    }
  };

  const getActiveRegisterIdentifier = () => {
    if (registerChannel === "EMAIL") {
      return normalizeEmail(regEmail);
    }
    return normalizePhoneClient(regPhone);
  };

  const handleSendRegisterOtp = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setAccountExistsConflict(false);

    let normalizedIdentifier;
    try {
      normalizedIdentifier = getActiveRegisterIdentifier();
    } catch (validationErr) {
      setFieldErrors({
        [registerChannel === "EMAIL" ? "regEmail" : "regPhone"]:
          validationErr.message,
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await sendOtp({
        identifier: normalizedIdentifier,
        channel: registerChannel,
        purpose: "REGISTER",
      });
      setSentIdentifier(res.identifier || normalizedIdentifier);
      setOtp("");
      setRegisterStep("COMPLETE");
      setCooldown(INITIAL_COOLDOWN);
    } catch (err) {
      if (err?.response?.status === 409) {
        setAccountExistsConflict(true);
      }
      setError(extractApiErrorMessage(err, "Unable to send verification OTP."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleProceedWithExistingOtp = () => {
    setError("");
    setFieldErrors({});
    setAccountExistsConflict(false);
    try {
      const normalizedIdentifier = getActiveRegisterIdentifier();
      setSentIdentifier(normalizedIdentifier);
      setOtp("");
      setRegisterStep("COMPLETE");
    } catch (validationErr) {
      setFieldErrors({
        [registerChannel === "EMAIL" ? "regEmail" : "regPhone"]:
          validationErr.message,
      });
    }
  };

  const handleResendRegisterOtp = async () => {
    if (cooldown > 0 || isBusy) return;
    setError("");
    setAccountExistsConflict(false);
    setSubmitting(true);
    try {
      await sendOtp({
        identifier: sentIdentifier,
        channel: registerChannel,
        purpose: "REGISTER",
      });
      setOtp("");
      setCooldown(INITIAL_COOLDOWN);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Unable to resend OTP right now."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    const nextFieldErrors = {};
    if (!/^\d{6}$/.test(otp)) {
      nextFieldErrors.otp = "Please enter all 6 digits of your OTP.";
    }
    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      nextFieldErrors.fullName = "Full name must be at least 2 characters.";
    }
    if (regPassword.length < 6) {
      nextFieldErrors.regPassword = "Password must be at least 6 characters.";
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      const data = await registerUser({
        identifier: sentIdentifier,
        channel: registerChannel,
        full_name: trimmedName,
        password: regPassword,
        otp,
      });
      onAuthenticated?.(data);
    } catch (err) {
      if (err?.response?.status === 409) {
        setAccountExistsConflict(true);
      }
      setError(
        extractApiErrorMessage(err, "Registration failed. Please check your OTP.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setFieldErrors({});
    setAccountExistsConflict(false);
    if (!isFirebaseConfigured) {
      setError(
        "Google Sign-In is not configured yet. Please set VITE_FIREBASE_* keys in .env."
      );
      return;
    }

    setGoogleSubmitting(true);
    try {
      const [{ signInWithPopup }, { auth: firebaseAuth, googleProvider }] =
        await Promise.all([import("firebase/auth"), getFirebaseAuthContext()]);
      if (!firebaseAuth || !googleProvider) {
        throw new Error("Google authentication is unavailable.");
      }
      const result = await signInWithPopup(firebaseAuth, googleProvider);
      const idToken = await result.user.getIdToken();
      const data = await googleLogin(idToken);
      onAuthenticated?.(data);
    } catch (err) {
      if (err?.code === "auth/popup-closed-by-user") {
        setError("Google sign-in popup was closed before completing.");
      } else if (err?.code !== "auth/cancelled-popup-request") {
        setError(
          extractApiErrorMessage(err, "Google sign-in failed. Please try again.")
        );
      }
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const conflictPrefill =
    registerChannel === "EMAIL" ? regEmail.trim().toLowerCase() : regPhone.trim();

  const detectedLoginKind = (() => {
    const trimmed = loginIdentifier.trim();
    if (!trimmed) return null;
    if (trimmed.includes("@")) return "EMAIL";
    if (/^[+\d][\d\s\-()]*$/.test(trimmed)) return "PHONE";
    return null;
  })();

  const passwordStrength = getPasswordStrength(regPassword);
  const headingId = variant === "modal" ? "auth-modal-title" : "auth-page-title";
  const subtitleId =
    variant === "modal" ? "auth-modal-subtitle" : "auth-page-subtitle";

  const activeTitle =
    mode === "LOGIN"
      ? title
      : registerStep === "VERIFY"
        ? "Create Your Account"
        : "Complete Registration";

  const activeSubtitle =
    mode === "LOGIN"
      ? subtitle
      : registerStep === "VERIFY"
        ? "Verify your email or mobile number in one quick step."
        : "Enter the 6-digit OTP and set a secure password.";

  return (
    <div className="relative flex w-full overflow-hidden rounded-3xl border border-[#DFCEBA] bg-[#FFFCF8] shadow-[0_28px_80px_rgba(40,8,16,0.28)]">
      <HeritageBrandPanel />

      {/* Right Form Column */}
      <div className="relative flex min-w-0 flex-1 flex-col justify-center bg-[#FFFCF8] p-6 sm:p-8 lg:p-10">
        {/* Top accent hairline for mobile only */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#5B1120] via-[#D4AF37] to-[#5B1120] md:hidden"
        />

        {onClose && (
          <button
            type="button"
            onClick={() => !isBusy && onClose()}
            disabled={isBusy}
            aria-label="Close sign-in window"
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-[#E7DACB] bg-white text-[#6E565E] shadow-xs transition hover:border-[#C49A3C]/60 hover:bg-[#F8F1E7] hover:text-[#7A1C24] disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]/30"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {/* Mobile Brand Emblem Header */}
        <div className="mb-5 flex flex-col items-center text-center md:hidden">
          <img
            src="/logo.png"
            alt="Karni Paridhan"
            className="mb-2.5 h-16 w-16 aspect-square rounded-full bg-[#4A0D18] object-cover ring-2 ring-[#C9A227]/70 shadow-md"
          />
          <span className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#7A1C24]">
            Karni Paridhan
          </span>
        </div>

        {/* Heading */}
        <div className="mb-5 text-center md:pr-8 md:text-left">
          <h2
            id={headingId}
            className="serif text-2xl font-bold tracking-tight text-[#1F1418] sm:text-[1.85rem]"
          >
            {activeTitle}
          </h2>
          <p
            id={subtitleId}
            className="mt-1.5 text-sm leading-relaxed text-[#6E565E]"
          >
            {activeSubtitle}
          </p>
        </div>

        {/* Segmented Tab Switcher */}
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="mb-5 grid grid-cols-2 rounded-xl border border-[#E6D9CA] bg-[#F4ECE1] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "LOGIN"}
            onClick={() => switchMode("LOGIN")}
            className={`rounded-lg py-2.5 text-sm font-semibold transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]/30 ${
              mode === "LOGIN"
                ? "bg-white text-[#7A1C24] shadow-sm ring-1 ring-[#DFCEBA]/80"
                : "text-[#6E565E] hover:text-[#1F1418]"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "REGISTER"}
            onClick={() => switchMode("REGISTER")}
            className={`rounded-lg py-2.5 text-sm font-semibold transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]/30 ${
              mode === "REGISTER"
                ? "bg-white text-[#7A1C24] shadow-sm ring-1 ring-[#DFCEBA]/80"
                : "text-[#6E565E] hover:text-[#1F1418]"
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-3 text-xs leading-relaxed text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{error}</p>
              {accountExistsConflict && (
                <button
                  type="button"
                  onClick={() => switchMode("LOGIN", conflictPrefill)}
                  className="mt-1.5 inline-flex items-center gap-1 font-bold text-[#7A1C24] underline decoration-[#7A1C24]/50 underline-offset-2 hover:text-[#4E0F22]"
                >
                  Sign in with this account
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* ── SIGN IN VIEW ── */}
        {mode === "LOGIN" ? (
          <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor={`${variant}-login-identifier`}
                  className="text-xs font-semibold uppercase tracking-wider text-[#3F2A32]"
                >
                  Email or Mobile Number
                </label>
                {detectedLoginKind && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F4ECE1] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#7A1C24]">
                    {detectedLoginKind === "EMAIL" ? "Email" : "Mobile (+91)"}
                  </span>
                )}
              </div>
              <div className="group relative">
                {detectedLoginKind === "EMAIL" ? (
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C747C] transition group-focus-within:text-[#7A1C24]" />
                ) : detectedLoginKind === "PHONE" ? (
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C747C] transition group-focus-within:text-[#7A1C24]" />
                ) : (
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C747C] transition group-focus-within:text-[#7A1C24]" />
                )}
                <input
                  id={`${variant}-login-identifier`}
                  type="text"
                  autoComplete="username"
                  autoFocus={variant === "modal"}
                  value={loginIdentifier}
                  onChange={(e) => {
                    setLoginIdentifier(e.target.value);
                    clearFeedback("loginIdentifier");
                  }}
                  placeholder="name@example.com or 9876543210"
                  aria-invalid={Boolean(fieldErrors.loginIdentifier)}
                  className={`${INPUT_BASE} pl-10 pr-4 ${
                    fieldErrors.loginIdentifier ? INPUT_ERROR : INPUT_DEFAULT
                  }`}
                />
              </div>
              {fieldErrors.loginIdentifier && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {fieldErrors.loginIdentifier}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${variant}-login-password`}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#3F2A32]"
              >
                Password
              </label>
              <div className="group relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C747C] transition group-focus-within:text-[#7A1C24]" />
                <input
                  ref={loginPasswordRef}
                  id={`${variant}-login-password`}
                  type={showLoginPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    clearFeedback("loginPassword");
                  }}
                  placeholder="Enter your password"
                  aria-invalid={Boolean(fieldErrors.loginPassword)}
                  className={`${INPUT_BASE} pl-10 pr-11 ${
                    fieldErrors.loginPassword ? INPUT_ERROR : INPUT_DEFAULT
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword((prev) => !prev)}
                  aria-label={showLoginPassword ? "Hide password" : "Show password"}
                  aria-pressed={showLoginPassword}
                  className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#7A6169] transition hover:bg-[#F4ECE1] hover:text-[#7A1C24] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]/30"
                >
                  {showLoginPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {fieldErrors.loginPassword && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {fieldErrors.loginPassword}
                </p>
              )}
            </div>

            <button type="submit" disabled={isBusy} className={PRIMARY_BTN}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        ) : (
          /* ── REGISTER VIEW ── */
          <div className="space-y-4">
            {/* 2-Step Progress Indicator */}
            <div className="flex items-center gap-2 rounded-xl border border-[#EDE2D4] bg-[#FBF6EF] px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition ${
                    registerStep === "COMPLETE"
                      ? "bg-emerald-600 text-white"
                      : "bg-[#7A1C24] text-white"
                  }`}
                >
                  {registerStep === "COMPLETE" ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    "1"
                  )}
                </span>
                <span
                  className={`text-xs font-semibold ${
                    registerStep === "VERIFY"
                      ? "text-[#1F1418]"
                      : "text-emerald-700"
                  }`}
                >
                  Verify
                </span>
              </div>

              <div
                className={`h-0.5 flex-1 rounded-full transition ${
                  registerStep === "COMPLETE" ? "bg-[#7A1C24]" : "bg-[#DFCEBA]"
                }`}
              />

              <div className="flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition ${
                    registerStep === "COMPLETE"
                      ? "bg-[#7A1C24] text-white"
                      : "bg-[#E7DACB] text-[#6E565E]"
                  }`}
                >
                  2
                </span>
                <span
                  className={`text-xs font-semibold ${
                    registerStep === "COMPLETE"
                      ? "text-[#1F1418]"
                      : "text-[#8C747C]"
                  }`}
                >
                  Account Details
                </span>
              </div>
            </div>

            {registerStep === "VERIFY" ? (
              <div className="space-y-4">
                {/* Method Toggle Pills */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => switchRegisterChannel("EMAIL")}
                    className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]/25 ${
                      registerChannel === "EMAIL"
                        ? "border-[#7A1C24] bg-[#7A1C24]/8 text-[#7A1C24] shadow-xs"
                        : "border-[#E2D6C8] bg-white text-[#6E565E] hover:border-[#C49A3C]/60 hover:text-[#1F1418]"
                    }`}
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Email OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => switchRegisterChannel("SMS")}
                    className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]/25 ${
                      registerChannel === "SMS"
                        ? "border-[#7A1C24] bg-[#7A1C24]/8 text-[#7A1C24] shadow-xs"
                        : "border-[#E2D6C8] bg-white text-[#6E565E] hover:border-[#C49A3C]/60 hover:text-[#1F1418]"
                    }`}
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Mobile OTP
                  </button>
                </div>

                <form
                  onSubmit={handleSendRegisterOtp}
                  noValidate
                  className="space-y-4"
                >
                  {registerChannel === "EMAIL" ? (
                    <div>
                      <label
                        htmlFor={`${variant}-register-email`}
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#3F2A32]"
                      >
                        Email Address
                      </label>
                      <div className="group relative">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C747C] transition group-focus-within:text-[#7A1C24]" />
                        <input
                          id={`${variant}-register-email`}
                          type="email"
                          autoComplete="email"
                          autoFocus={variant === "modal"}
                          value={regEmail}
                          onChange={(e) => {
                            setRegEmail(e.target.value);
                            clearFeedback("regEmail");
                          }}
                          placeholder="name@example.com"
                          aria-invalid={Boolean(fieldErrors.regEmail)}
                          className={`${INPUT_BASE} pl-10 pr-4 ${
                            fieldErrors.regEmail ? INPUT_ERROR : INPUT_DEFAULT
                          }`}
                        />
                      </div>
                      {fieldErrors.regEmail && (
                        <p className="mt-1.5 text-xs font-medium text-red-600">
                          {fieldErrors.regEmail}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <label
                        htmlFor={`${variant}-register-phone`}
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#3F2A32]"
                      >
                        Mobile Number
                      </label>
                      <div
                        className={`flex overflow-hidden rounded-xl border bg-white shadow-xs transition duration-150 focus-within:ring-4 ${
                          fieldErrors.regPhone
                            ? "border-red-400 bg-red-50/30 focus-within:border-red-500 focus-within:ring-red-100"
                            : "border-[#E2D6C8] hover:border-[#C49A3C]/70 focus-within:border-[#7A1C24] focus-within:ring-[#7A1C24]/10"
                        }`}
                      >
                        <span className="flex items-center border-r border-[#E7DACB] bg-[#F4ECE1] px-3.5 text-sm font-bold text-[#7A1C24]">
                          +91
                        </span>
                        <input
                          id={`${variant}-register-phone`}
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          autoFocus={variant === "modal"}
                          value={regPhone}
                          onChange={(e) => {
                            setRegPhone(e.target.value);
                            clearFeedback("regPhone");
                          }}
                          placeholder="9876543210"
                          aria-invalid={Boolean(fieldErrors.regPhone)}
                          className="w-full bg-transparent px-3.5 py-3 text-base text-[#1F1418] placeholder-[#9B858C] focus:outline-none sm:text-sm"
                        />
                      </div>
                      {fieldErrors.regPhone ? (
                        <p className="mt-1.5 text-xs font-medium text-red-600">
                          {fieldErrors.regPhone}
                        </p>
                      ) : (
                        <p className="mt-1.5 text-[11px] text-[#7A6169]">
                          Enter a 10-digit Indian mobile number or international E.164 format.
                        </p>
                      )}
                    </div>
                  )}

                  <button type="submit" disabled={isBusy} className={PRIMARY_BTN}>
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Sending OTP...
                      </>
                    ) : (
                      <>
                        Send Verification OTP
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>

                  <div className="text-center">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={handleProceedWithExistingOtp}
                      className="text-xs font-semibold text-[#7A1C24] transition hover:underline disabled:opacity-50"
                    >
                      Already received an OTP? Verify now
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <form
                onSubmit={handleRegisterSubmit}
                noValidate
                className="space-y-4"
              >
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E5D5C1] bg-[#F8F1E7] px-3.5 py-2.5 text-xs">
                  <div className="min-w-0 truncate">
                    <span className="text-[#6E565E]">Sent to </span>
                    <span className="font-bold text-[#1F1418]">
                      {sentIdentifier}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setRegisterStep("VERIFY");
                      setOtp("");
                      setError("");
                      setFieldErrors({});
                    }}
                    className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#7A1C24] hover:underline disabled:opacity-50"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Change
                  </button>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#3F2A32]">
                    6-Digit Verification Code
                  </label>
                  <OtpInput
                    value={otp}
                    onChange={(nextOtp) => {
                      setOtp(nextOtp);
                      clearFeedback("otp");
                    }}
                    disabled={isBusy}
                    error={Boolean(fieldErrors.otp || error)}
                  />
                  {fieldErrors.otp && (
                    <p className="mt-1.5 text-xs font-medium text-red-600">
                      {fieldErrors.otp}
                    </p>
                  )}
                  <div className="mt-2 flex items-center justify-between text-xs text-[#6E565E]">
                    <span>Didn&apos;t receive the code?</span>
                    <button
                      type="button"
                      disabled={cooldown > 0 || isBusy}
                      onClick={handleResendRegisterOtp}
                      className="font-semibold text-[#7A1C24] transition hover:underline disabled:cursor-not-allowed disabled:text-[#9B858C] disabled:no-underline"
                    >
                      {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor={`${variant}-register-fullname`}
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#3F2A32]"
                  >
                    Full Name
                  </label>
                  <div className="group relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C747C] transition group-focus-within:text-[#7A1C24]" />
                    <input
                      id={`${variant}-register-fullname`}
                      type="text"
                      autoComplete="name"
                      maxLength={100}
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        clearFeedback("fullName");
                      }}
                      placeholder="Ananya Sharma"
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      className={`${INPUT_BASE} pl-10 pr-4 ${
                        fieldErrors.fullName ? INPUT_ERROR : INPUT_DEFAULT
                      }`}
                    />
                  </div>
                  {fieldErrors.fullName && (
                    <p className="mt-1.5 text-xs font-medium text-red-600">
                      {fieldErrors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={`${variant}-register-password`}
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#3F2A32]"
                  >
                    Create Password
                  </label>
                  <div className="group relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C747C] transition group-focus-within:text-[#7A1C24]" />
                    <input
                      id={`${variant}-register-password`}
                      type={showRegPassword ? "text" : "password"}
                      autoComplete="new-password"
                      maxLength={72}
                      value={regPassword}
                      onChange={(e) => {
                        setRegPassword(e.target.value);
                        clearFeedback("regPassword");
                      }}
                      placeholder="At least 6 characters"
                      aria-invalid={Boolean(fieldErrors.regPassword)}
                      className={`${INPUT_BASE} pl-10 pr-11 ${
                        fieldErrors.regPassword ? INPUT_ERROR : INPUT_DEFAULT
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword((prev) => !prev)}
                      aria-label={showRegPassword ? "Hide password" : "Show password"}
                      aria-pressed={showRegPassword}
                      className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#7A6169] transition hover:bg-[#F4ECE1] hover:text-[#7A1C24] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C24]/30"
                    >
                      {showRegPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {regPassword && (
                    <div className="mt-2">
                      <div className="grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((segment) => (
                          <div
                            key={segment}
                            className={`h-1 rounded-full transition-colors ${
                              segment <= passwordStrength.score
                                ? passwordStrength.tone
                                : "bg-[#E6D9CA]"
                            }`}
                          />
                        ))}
                      </div>
                      <p
                        className={`mt-1 text-[11px] font-semibold ${passwordStrength.text}`}
                      >
                        Password strength: {passwordStrength.label}
                      </p>
                    </div>
                  )}

                  {fieldErrors.regPassword && (
                    <p className="mt-1.5 text-xs font-medium text-red-600">
                      {fieldErrors.regPassword}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isBusy || otp.length !== 6}
                  className={PRIMARY_BTN}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating Account...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      Create Account
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Divider */}
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E7DACB]" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8C747C]">
            or continue with
          </span>
          <div className="h-px flex-1 bg-[#E7DACB]" />
        </div>

        {/* Google Sign-In */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isBusy}
          className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-xl border border-[#DFD2C3] bg-white px-4 py-2.5 text-sm font-semibold text-[#1F1418] shadow-xs transition duration-150 hover:border-[#C49A3C] hover:bg-[#FBF5EC] disabled:cursor-not-allowed disabled:opacity-65 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#C49A3C]/20"
        >
          {googleSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#7A1C24]" />
          ) : (
            <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
          )}
          {googleSubmitting ? "Connecting to Google..." : "Continue with Google"}
        </button>

        {/* Bottom Switch & Legal */}
        <div className="mt-5 space-y-2.5 text-center">
          <p className="text-xs text-[#6E565E]">
            {mode === "LOGIN" ? (
              <>
                New to Karni Paridhan?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("REGISTER")}
                  className="font-bold text-[#7A1C24] hover:underline"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("LOGIN", sentIdentifier)}
                  className="font-bold text-[#7A1C24] hover:underline"
                >
                  Sign In
                </button>
              </>
            )}
          </p>

          <p className="text-[11px] leading-relaxed text-[#8C747C]">
            By continuing, you agree to our{" "}
            <Link
              to="/terms"
              onClick={() => onClose?.()}
              className="font-medium text-[#5A3F48] underline decoration-[#C49A3C]/60 underline-offset-2 hover:text-[#7A1C24]"
            >
              Terms
            </Link>{" "}
            and{" "}
            <Link
              to="/privacy"
              onClick={() => onClose?.()}
              className="font-medium text-[#5A3F48] underline decoration-[#C49A3C]/60 underline-offset-2 hover:text-[#7A1C24]"
            >
              Privacy Policy
            </Link>
            .
          </p>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F4ECE1]/80 px-3 py-1 text-[10px] font-medium text-[#6E565E]">
            <Lock className="h-3 w-3 text-[#7A1C24]" />
            <span>Encrypted authentication &middot; Private &amp; secure</span>
          </div>
        </div>
      </div>
    </div>
  );
}
