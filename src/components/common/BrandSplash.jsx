import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const SPLASH_SESSION_KEY = "kp_splash_seen";

function shouldDisplaySplash() {
  if (typeof window === "undefined") return false;
  try {
    return !window.sessionStorage.getItem(SPLASH_SESSION_KEY);
  } catch {
    return false;
  }
}

export default function BrandSplash() {
  const [unmounted, setUnmounted] = useState(() => !shouldDisplaySplash());
  const [visible, setVisible] = useState(() => shouldDisplaySplash());

  useEffect(() => {
    if (unmounted) return undefined;

    try {
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, "1");
    } catch {
      // Ignore storage access errors in restricted browsing modes
    }

    const fadeTimer = window.setTimeout(() => {
      setVisible(false);
    }, 1350);

    // Fallback safety timer guarantees complete unmount after exit transition
    const unmountTimer = window.setTimeout(() => {
      setUnmounted(true);
    }, 1950);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(unmountTimer);
    };
  }, [unmounted]);

  if (unmounted) return null;

  return (
    <AnimatePresence onExitComplete={() => setUnmounted(true)}>
      {visible && (
        <motion.div
          key="kp-brand-splash"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: "easeOut" } }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#2A080C] px-6 select-none overflow-hidden"
          aria-label="Karni Paridhan brand introduction"
        >
          {/* Warm radial gold ambiance */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at center, rgba(212, 175, 55, 0.24) 0%, rgba(122, 28, 36, 0.16) 38%, rgba(42, 8, 12, 0.98) 74%)",
            }}
          />

          <div className="relative flex flex-col items-center text-center">
            {/* Soft golden halo shimmer */}
            <motion.div
              aria-hidden="true"
              initial={{ scale: 0.75, opacity: 0 }}
              animate={{
                scale: [0.95, 1.08, 0.98],
                opacity: [0.35, 0.75, 0.4],
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="pointer-events-none absolute -top-3 h-38 w-38 sm:h-46 sm:w-46 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 blur-md"
            />

            {/* Circular emblem */}
            <motion.div
              initial={{ scale: 0.75, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              <img
                src="/logo.png"
                alt="Karni Paridhan"
                className="h-32 w-32 sm:h-40 sm:w-40 aspect-square rounded-full object-cover bg-[#4B0E16] ring-2 ring-[#D4AF37] shadow-2xl"
              />
            </motion.div>

            {/* Brand Title + Subtitle */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.22, duration: 0.55, ease: "easeOut" }}
              className="mt-5"
            >
              <h1 className="serif text-3xl sm:text-4xl font-bold tracking-wide text-[#FAF0DC]">
                Karni Paridhan
              </h1>
              <div className="mt-2 flex items-center justify-center gap-2.5">
                <span className="h-px w-7 bg-[#D4AF37]/50" />
                <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.28em] text-[#D4AF37]">
                  Indian Ethnic Wear
                </p>
                <span className="h-px w-7 bg-[#D4AF37]/50" />
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
