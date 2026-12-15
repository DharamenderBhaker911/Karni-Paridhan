/**
 * useNewsletter — mutation hook for newsletter subscription
 *
 * @module hooks/useNewsletter
 */
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";

/**
 * Subscribe an email to the newsletter.
 * Saves to localStorage and shows a success toast.
 * The component just calls `mutate(email)` and checks `isSuccess`.
 */
export function useNewsletter() {
  return useMutation({
    mutationFn: async (email) => {
      // Save newsletter email to localStorage
      try {
        const existing = JSON.parse(localStorage.getItem("karni_newsletter") || "[]");
        if (!existing.includes(email)) {
          existing.push(email);
          localStorage.setItem("karni_newsletter", JSON.stringify(existing));
        }
      } catch {
        // ignore
      }
      return { email };
    },
    onSuccess: () => {
      toast.success("🎉 You're subscribed! Watch for exclusive offers.");
    },
    onError: (error) => {
      console.error("[useNewsletter] Error:", error);
      toast.error("Could not subscribe. Please try again.");
    },
  });
}
