import { useEffect, useState } from "react";
import { AnimatePresence, motion as Motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import AuthPanel from "./AuthPanel";

export default function AuthModal() {
  const { authModalOpen, authModalContext, closeAuthModal, completeAuth } =
    useAuth();
  const [panelBusy, setPanelBusy] = useState(false);

  // Prevent background scrolling while modal is open
  useEffect(() => {
    if (!authModalOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [authModalOpen]);

  // Dismiss on Escape when no auth request is in flight
  useEffect(() => {
    if (!authModalOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === "Escape" && !panelBusy) {
        closeAuthModal();
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [authModalOpen, panelBusy, closeAuthModal]);

  return (
    <AnimatePresence>
      {authModalOpen && (
        <Motion.div
          key="auth-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[9995] flex items-center justify-center overflow-y-auto bg-[#1B090E]/65 p-3 backdrop-blur-[6px] sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          aria-describedby="auth-modal-subtitle"
          onClick={(e) => {
            if (!panelBusy && e.target === e.currentTarget) {
              closeAuthModal();
            }
          }}
        >
          <Motion.div
            key="auth-modal-card"
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="my-auto w-full max-w-[440px] md:max-w-[900px]"
          >
            <AuthPanel
              variant="modal"
              initialMode={authModalContext?.mode || "LOGIN"}
              title={authModalContext?.title || "Welcome Back"}
              subtitle={
                authModalContext?.subtitle ||
                "Sign in to manage orders, wishlist, and faster checkout."
              }
              onAuthenticated={completeAuth}
              onClose={closeAuthModal}
              onBusyChange={setPanelBusy}
            />
          </Motion.div>
        </Motion.div>
      )}
    </AnimatePresence>
  );
}
