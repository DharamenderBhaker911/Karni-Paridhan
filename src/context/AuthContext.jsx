import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setAuthFailureHandler,
} from "../services/api";
import * as authService from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalContext, setAuthModalContext] = useState({
    title: "Welcome to Karani Paridhan",
    subtitle: "Sign in or create an account to continue.",
  });
  const [toastMessage, setToastMessage] = useState(null);

  const pendingCallbackRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = "success") => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastMessage({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastMessage(null);
  }, []);

  // Register global handler when refresh token fails or is invalidated
  useEffect(() => {
    setAuthFailureHandler(() => {
      setUser(null);
    });
    return () => setAuthFailureHandler(null);
  }, []);

  // Restore session on mount if tokens exist
  useEffect(() => {
    let active = true;

    async function hydrateUser() {
      const hasToken = Boolean(getAccessToken() || getRefreshToken());
      if (!hasToken) {
        if (active) setLoading(false);
        return;
      }
      try {
        const profile = await authService.getMe();
        if (active) setUser(profile);
      } catch {
        clearTokens();
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    hydrateUser();
    return () => {
      active = false;
    };
  }, []);

  const openAuthModal = useCallback((options = {}) => {
    setAuthModalContext({
      title: options.title || "Welcome to Karani Paridhan",
      subtitle:
        options.subtitle ||
        "Sign in effortlessly with OTP or Google to continue.",
    });
    pendingCallbackRef.current =
      typeof options.onSuccess === "function" ? options.onSuccess : null;
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    pendingCallbackRef.current = null;
  }, []);

  const completeAuth = useCallback(
    (authResponse) => {
      const authenticatedUser = authResponse?.user || null;
      setUser(authenticatedUser);
      setAuthModalOpen(false);

      const callback = pendingCallbackRef.current;
      pendingCallbackRef.current = null;

      if (callback) {
        callback(authenticatedUser);
      } else if (authenticatedUser) {
        const displayName =
          authenticatedUser.full_name ||
          authenticatedUser.email ||
          authenticatedUser.phone ||
          "Guest";
        showToast(`Namaste, ${displayName}! You are now signed in.`);
      }
    },
    [showToast]
  );

  const refreshUser = useCallback(async () => {
    const profile = await authService.getMe();
    setUser(profile);
    return profile;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
    pendingCallbackRef.current = null;
    showToast("You have been signed out.", "info");
  }, [showToast]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isLoggedIn: Boolean(user),
        isAdmin: user?.role === "ADMIN",
        authModalOpen,
        authModalContext,
        openAuthModal,
        closeAuthModal,
        completeAuth,
        refreshUser,
        logout,
        toastMessage,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
