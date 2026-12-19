import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import toast from "react-hot-toast";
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
    mode: "LOGIN",
    title: "Welcome Back",
    subtitle: "Sign in to manage orders, wishlist, and faster checkout.",
  });

  const pendingCallbackRef = useRef(null);

  const showToast = useCallback((message, type = "success") => {
    if (type === "error") {
      toast.error(message);
    } else if (type === "info") {
      toast(message, { icon: "ℹ️" });
    } else {
      toast.success(message);
    }
  }, []);

  const dismissToast = useCallback(() => {
    toast.dismiss();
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
      mode: options.mode === "REGISTER" ? "REGISTER" : "LOGIN",
      title: options.title || "Welcome Back",
      subtitle:
        options.subtitle ||
        "Sign in to manage orders, wishlist, and faster checkout.",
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

      if (authenticatedUser) {
        const displayName =
          authenticatedUser.full_name ||
          authenticatedUser.email ||
          authenticatedUser.phone ||
          "Guest";
        showToast(`Namaste, ${displayName}! You are now signed in.`);
      }

      if (callback) {
        callback(authenticatedUser);
      }
    },
    [showToast]
  );

  const refreshUser = useCallback(async () => {
    const profile = await authService.getMe();
    setUser(profile);
    return profile;
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const updated = await authService.updateMe(payload);
    setUser(updated);
    return updated;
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
        updateProfile,
        logout,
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
