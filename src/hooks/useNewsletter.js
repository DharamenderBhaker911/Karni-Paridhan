import { useCallback, useState } from "react";
import toast from "react-hot-toast";

const NEWSLETTER_STORAGE_KEY = "karni_newsletter";

export function useNewsletter() {
  const [isSuccess, setIsSuccess] = useState(false);

  const mutate = useCallback((rawEmail) => {
    const email = String(rawEmail || "").trim().toLowerCase();
    if (!email) return;

    try {
      const existing = JSON.parse(
        localStorage.getItem(NEWSLETTER_STORAGE_KEY) || "[]"
      );
      if (Array.isArray(existing) && !existing.includes(email)) {
        existing.push(email);
        localStorage.setItem(NEWSLETTER_STORAGE_KEY, JSON.stringify(existing));
      }
      setIsSuccess(true);
      toast.success("You're subscribed! Watch for exclusive offers.");
    } catch {
      toast.error("Could not save newsletter preference right now.");
    }
  }, []);

  return { mutate, isSuccess, isPending: false };
}
