import { useEffect, useState } from "react";
import { signInWithPopup } from "firebase/auth";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import {
  auth as firebaseAuth,
  googleProvider,
  isFirebaseConfigured,
} from "../../config/firebase";
import { useAuth } from "../../context/AuthContext";
import {
  extractApiErrorMessage,
  googleLogin,
  loginUser,
  registerUser,
  sendOtp,
} from "../../services/authService";
import OtpInput from "./OtpInput";

const INITIAL_COOLDOWN = 60;

export default function AuthModal() {
  const { authModalOpen, authModalContext, closeAuthModal, completeAuth } =
    useAuth();

  const [mode, setMode] = useState("LOGIN"); // "LOGIN" | "REGISTER"
  const [registerChannel, setRegisterChannel] = useState("EMAIL"); // "EMAIL" | "SMS"
  const [registerStep, setRegisterStep] = useState("VERIFY"); // "VERIFY" | "COMPLETE"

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
  const [accountExistsConflict, setAccountExistsConflict] = useState(false);

  useEffect(() => {
    if (authModalOpen) {
      setMode("LOGIN");
      setRegisterChannel("EMAIL");
      setRegisterStep("VERIFY");
      setOtp("");
      setError("");
      setAccountExistsConflict(false);
      setCooldown(0);
      setSubmitting(false);
      setGoogleSubmitting(false);
      setShowLoginPassword(false);
      setShowRegPassword(false);
    }
  }, [authModalOpen]);

  useEffect(() => {
    if (!authModalOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === "Escape") closeAuthModal();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [authModalOpen, closeAuthModal]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (!authModalOpen) return null;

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
    if (submitting || googleSubmitting) return;
    setMode(nextMode);
    setRegisterStep("VERIFY");
    setOtp("");
    setError("");
    setAccountExistsConflict(false);
    if (nextMode === "LOGIN" && prefillIdentifier) {
      setLoginIdentifier(prefillIdentifier);
    }
  };

  const switchRegisterChannel = (nextChannel) => {
    if (submitting || googleSubmitting) return;
    setRegisterChannel(nextChannel);
    setRegisterStep("VERIFY");
    setOtp("");
    setError("");
    setAccountExistsConflict(false);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setAccountExistsConflict(false);

    const raw = loginIdentifier.trim();
    let normalizedIdentifier;
    try {
      normalizedIdentifier = raw.includes("@")
        ? normalizeEmail(raw)
        : normalizePhoneClient(raw);
    } catch (validationErr) {
      setError(validationErr.message);
      return;
    }

    if (!loginPassword) {
      setError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await loginUser({
        identifier: normalizedIdentifier,
        password: loginPassword,
      });
      completeAuth(data);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Invalid credentials."));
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
    setAccountExistsConflict(false);

    let normalizedIdentifier;
    try {
      normalizedIdentifier = getActiveRegisterIdentifier();
    } catch (validationErr) {
      setError(validationErr.message);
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
      setError(extractApiErrorMessage(err, "Unable to send OTP."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleProceedWithExistingOtp = () => {
    setError("");
    setAccountExistsConflict(false);
    try {
      const normalizedIdentifier = getActiveRegisterIdentifier();
      setSentIdentifier(normalizedIdentifier);
      setOtp("");
      setRegisterStep("COMPLETE");
    } catch (validationErr) {
      setError(validationErr.message);
    }
  };

  const handleResendRegisterOtp = async () => {
    if (cooldown > 0 || submitting) return;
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

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }
    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }
    if (regPassword.length < 6) {
      setError("Password must be at least 6 characters.");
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
      completeAuth(data);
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
    setAccountExistsConflict(false);
    if (!isFirebaseConfigured || !firebaseAuth || !googleProvider) {
      setError(
        "Firebase Google Sign-In is not configured yet. Please set VITE_FIREBASE_* values in .env."
      );
      return;
    }

    setGoogleSubmitting(true);
    try {
      const result = await signInWithPopup(firebaseAuth, googleProvider);
      const idToken = await result.user.getIdToken();
      const data = await googleLogin(idToken);
      completeAuth(data);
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

  return (
    <div
      className="fixed inset-0 z-[9995] flex items-center justify-center bg-[#1a1015]/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#c49a3c]/40 bg-[#fdf8f2] shadow-2xl">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#7b1c3a] via-[#c49a3c] to-[#7b1c3a]" />

        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close authentication modal"
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#7a5c66] transition hover:bg-[#f5ebe0] hover:text-[#7b1c3a]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="p-6 sm:p-8">
          <div className="mb-6 text-center">
            <img
              src="/logo.png"
              alt="Karni Paridhan"
              className="mx-auto mb-3 h-20 w-20 aspect-square rounded-full object-cover bg-[#4B0E16] ring-2 ring-[#C9A227]/75 shadow-md"
            />
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7b1c3a]">
              Karni Paridhan
            </p>
            <h2
              id="auth-modal-title"
              className="serif mt-1 text-2xl font-bold text-[#1a1015] sm:text-3xl"
            >
              {mode === "LOGIN"
                ? authModalContext.title
                : "Create Your Account"}
            </h2>
            <p className="mt-1.5 text-sm text-[#7a5c66]">
              {mode === "LOGIN"
                ? authModalContext.subtitle
                : registerStep === "VERIFY"
                  ? "Verify with Email OTP, Mobile OTP, or Google."
                  : "Enter the OTP and complete your profile."}
            </p>
          </div>

          {/* Top Switcher: Sign In | Register */}
          <div className="mb-5 grid grid-cols-2 rounded-xl border border-[#c49a3c]/30 bg-[#f5ebe0]/80 p-1">
            <button
              type="button"
              onClick={() => switchMode("LOGIN")}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                mode === "LOGIN"
                  ? "bg-[#fffaf6] text-[#7b1c3a] shadow-sm"
                  : "text-[#7a5c66] hover:text-[#1a1015]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode("REGISTER")}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                mode === "REGISTER"
                  ? "bg-[#fffaf6] text-[#7b1c3a] shadow-sm"
                  : "text-[#7a5c66] hover:text-[#1a1015]"
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              <p>{error}</p>
              {accountExistsConflict && (
                <button
                  type="button"
                  onClick={() => switchMode("LOGIN", conflictPrefill)}
                  className="mt-1.5 inline-flex font-bold text-[#7b1c3a] underline hover:text-[#4e0f22]"
                >
                  Switch to Sign In →
                </button>
              )}
            </div>
          )}

          {mode === "LOGIN" ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-identifier"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#3d2430]"
                >
                  Email or Mobile Number
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a5c66]" />
                  <input
                    id="login-identifier"
                    type="text"
                    required
                    autoFocus
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="name@example.com or 9876543210"
                    className="w-full rounded-xl border border-[#c49a3c]/45 bg-[#fffaf6] py-3 pl-10 pr-4 text-sm text-[#1a1015] placeholder-[#7a5c66]/60 transition focus:border-[#7b1c3a] focus:outline-none focus:ring-2 focus:ring-[#7b1c3a]/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#3d2430]"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a5c66]" />
                  <input
                    id="login-password"
                    type={showLoginPassword ? "text" : "password"}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-[#c49a3c]/45 bg-[#fffaf6] py-3 pl-10 pr-11 text-sm text-[#1a1015] placeholder-[#7a5c66]/60 transition focus:border-[#7b1c3a] focus:outline-none focus:ring-2 focus:ring-[#7b1c3a]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={
                      showLoginPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#7a5c66] hover:text-[#7b1c3a]"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || googleSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7b1c3a] px-4 py-3 text-sm font-semibold text-[#fdf8f2] shadow-sm transition hover:bg-[#4e0f22] disabled:cursor-not-allowed disabled:opacity-65"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing In...
                  </>
                ) : (
                  "Sign In"
                )}
              </button>
            </form>
          ) : registerStep === "VERIFY" ? (
            <div className="space-y-4">
              {/* Method Toggle Pills: Email | Mobile Number */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => switchRegisterChannel("EMAIL")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition ${
                    registerChannel === "EMAIL"
                      ? "border-[#7b1c3a] bg-[#7b1c3a]/10 text-[#7b1c3a]"
                      : "border-[#c49a3c]/35 bg-[#fffaf6] text-[#7a5c66] hover:text-[#1a1015]"
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" />
                  Email
                </button>
                <button
                  type="button"
                  onClick={() => switchRegisterChannel("SMS")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition ${
                    registerChannel === "SMS"
                      ? "border-[#7b1c3a] bg-[#7b1c3a]/10 text-[#7b1c3a]"
                      : "border-[#c49a3c]/35 bg-[#fffaf6] text-[#7a5c66] hover:text-[#1a1015]"
                  }`}
                >
                  <Phone className="h-3.5 w-3.5" />
                  Mobile Number
                </button>
              </div>

              <form onSubmit={handleSendRegisterOtp} className="space-y-4">
                {registerChannel === "EMAIL" ? (
                  <div>
                    <label
                      htmlFor="register-email"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#3d2430]"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a5c66]" />
                      <input
                        id="register-email"
                        type="email"
                        required
                        autoFocus
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full rounded-xl border border-[#c49a3c]/45 bg-[#fffaf6] py-3 pl-10 pr-4 text-sm text-[#1a1015] placeholder-[#7a5c66]/60 transition focus:border-[#7b1c3a] focus:outline-none focus:ring-2 focus:ring-[#7b1c3a]/15"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="register-phone"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#3d2430]"
                    >
                      Mobile Number
                    </label>
                    <div className="flex overflow-hidden rounded-xl border border-[#c49a3c]/45 bg-[#fffaf6] focus-within:border-[#7b1c3a] focus-within:ring-2 focus-within:ring-[#7b1c3a]/15">
                      <span className="flex items-center border-r border-[#c49a3c]/30 bg-[#f5ebe0]/80 px-3.5 text-sm font-semibold text-[#7b1c3a]">
                        +91
                      </span>
                      <input
                        id="register-phone"
                        type="tel"
                        required
                        autoFocus
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="9876543210"
                        className="w-full bg-transparent px-3.5 py-3 text-sm text-[#1a1015] placeholder-[#7a5c66]/60 focus:outline-none"
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#7a5c66]">
                      Enter 10-digit Indian mobile number or international E.164 format.
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || googleSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7b1c3a] px-4 py-3 text-sm font-semibold text-[#fdf8f2] shadow-sm transition hover:bg-[#4e0f22] disabled:cursor-not-allowed disabled:opacity-65"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending OTP...
                    </>
                  ) : (
                    "Send OTP"
                  )}
                </button>

                <div className="text-center">
                  <button
                    type="button"
                    disabled={submitting || googleSubmitting}
                    onClick={handleProceedWithExistingOtp}
                    className="text-xs font-medium text-[#7b1c3a] transition hover:underline disabled:opacity-50"
                  >
                    Already received an OTP? Verify now
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-[#c49a3c]/30 bg-[#f5ebe0]/80 px-3.5 py-2.5 text-xs">
                <div className="truncate pr-2">
                  <span className="text-[#7a5c66]">OTP sent to </span>
                  <span className="font-semibold text-[#1a1015]">
                    {sentIdentifier}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRegisterStep("VERIFY");
                    setOtp("");
                    setError("");
                  }}
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#7b1c3a] hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Change
                </button>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#3d2430]">
                  6-Digit Verification OTP
                </label>
                <OtpInput
                  value={otp}
                  onChange={setOtp}
                  disabled={submitting}
                  error={Boolean(error)}
                />
                <div className="mt-2 flex items-center justify-between text-xs text-[#7a5c66]">
                  <span>Didn&apos;t receive the code?</span>
                  <button
                    type="button"
                    disabled={cooldown > 0 || submitting}
                    onClick={handleResendRegisterOtp}
                    className="font-semibold text-[#7b1c3a] transition hover:underline disabled:cursor-not-allowed disabled:text-[#7a5c66]/50 disabled:no-underline"
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="register-fullname"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#3d2430]"
                >
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a5c66]" />
                  <input
                    id="register-fullname"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ananya Sharma"
                    className="w-full rounded-xl border border-[#c49a3c]/45 bg-[#fffaf6] py-3 pl-10 pr-4 text-sm text-[#1a1015] placeholder-[#7a5c66]/60 transition focus:border-[#7b1c3a] focus:outline-none focus:ring-2 focus:ring-[#7b1c3a]/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="register-password"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#3d2430]"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a5c66]" />
                  <input
                    id="register-password"
                    type={showRegPassword ? "text" : "password"}
                    required
                    minLength={6}
                    maxLength={72}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-xl border border-[#c49a3c]/45 bg-[#fffaf6] py-3 pl-10 pr-11 text-sm text-[#1a1015] placeholder-[#7a5c66]/60 transition focus:border-[#7b1c3a] focus:outline-none focus:ring-2 focus:ring-[#7b1c3a]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    aria-label={
                      showRegPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#7a5c66] hover:text-[#7b1c3a]"
                  >
                    {showRegPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || googleSubmitting || otp.length !== 6}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7b1c3a] px-4 py-3 text-sm font-semibold text-[#fdf8f2] shadow-sm transition hover:bg-[#4e0f22] disabled:cursor-not-allowed disabled:opacity-65"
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

          {/* Shared Divider + Google Sign-In on both Sign In and Register views */}
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#c49a3c]/30" />
            <span className="text-xs font-medium uppercase tracking-wider text-[#7a5c66]">
              OR
            </span>
            <div className="h-px flex-1 bg-[#c49a3c]/30" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={submitting || googleSubmitting}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#c49a3c]/45 bg-[#fffaf6] px-4 py-3 text-sm font-semibold text-[#1a1015] shadow-sm transition hover:border-[#c49a3c] hover:bg-[#f5ebe0]/50 disabled:cursor-not-allowed disabled:opacity-65"
          >
            {googleSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#7b1c3a]" />
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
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
            {googleSubmitting
              ? "Connecting with Google..."
              : "Continue with Google"}
          </button>

          <p className="mt-5 text-center text-xs text-[#7a5c66]">
            {mode === "LOGIN" ? (
              <>
                New to Karani Paridhan?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("REGISTER")}
                  className="font-semibold text-[#7b1c3a] hover:underline"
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
                  className="font-semibold text-[#7b1c3a] hover:underline"
                >
                  Sign In
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
