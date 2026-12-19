/**
 * Shared Axios/FastAPI error message extractor (never exposes raw 5xx traces).
 */
export function extractApiError(
  error,
  fallback = "Something went wrong. Please try again."
) {
  const status = error?.response?.status;
  const detail = error?.response?.data?.detail;

  if (status && status >= 500) {
    return fallback;
  }
  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0];
    if (typeof first?.msg === "string") {
      return first.msg.replace(/^Value error,\s*/i, "");
    }
  }
  if (error?.code === "ECONNABORTED") {
    return "Request timed out. Please check your connection and try again.";
  }
  if (!error?.response && error?.message) {
    return "Unable to reach the store server. Please check your connection.";
  }
  return fallback;
}

/**
 * Validate hyperlink URLs so unsafe javascript:/data: protocols can never render.
 */
export function sanitizeSafeHref(url, { allowHash = true } = {}) {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("//") ||
    lower.startsWith("javascript:") ||
    lower.startsWith("vbscript:") ||
    lower.startsWith("data:")
  ) {
    return "";
  }
  if (allowHash && trimmed.startsWith("#")) return trimmed;
  if (
    trimmed.startsWith("/") ||
    lower.startsWith("http://") ||
    lower.startsWith("https://")
  ) {
    return trimmed;
  }
  return "";
}

/**
 * Validate UPI intent URLs before binding to <a href>.
 */
export function sanitizeUpiIntentUrl(url) {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  return trimmed.toLowerCase().startsWith("upi://") ? trimmed : "";
}
