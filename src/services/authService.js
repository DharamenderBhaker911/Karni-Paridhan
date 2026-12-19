import { signOut } from "firebase/auth";
import { auth as firebaseAuth } from "../config/firebase";
import api, { clearTokens, setTokens } from "./api";

export async function sendOtp({
  identifier,
  channel = "EMAIL",
  purpose = "REGISTER",
}) {
  const { data } = await api.post("/auth/otp/send", {
    identifier,
    channel,
    purpose,
  });
  return data;
}

export async function registerUser({
  identifier,
  channel,
  full_name,
  password,
  otp,
}) {
  const { data } = await api.post("/auth/register", {
    identifier,
    channel,
    full_name,
    password,
    otp,
  });
  setTokens(data.access_token, data.refresh_token);
  return data;
}

export async function loginUser({ identifier, password }) {
  const { data } = await api.post("/auth/login", {
    identifier,
    password,
  });
  setTokens(data.access_token, data.refresh_token);
  return data;
}

export async function verifyOtp(identifier, channel, otp) {
  const { data } = await api.post("/auth/otp/verify", {
    identifier,
    channel,
    otp,
  });
  setTokens(data.access_token, data.refresh_token);
  return data;
}

export async function googleLogin(idToken) {
  const { data } = await api.post("/auth/google", {
    id_token: idToken,
  });
  setTokens(data.access_token, data.refresh_token);
  return data;
}

export async function getMe() {
  const { data } = await api.get("/auth/me");
  return data;
}

export async function updateMe(payload) {
  const { data } = await api.put("/auth/me", payload);
  return data;
}

export async function logout() {
  clearTokens();
  if (firebaseAuth) {
    try {
      await signOut(firebaseAuth);
    } catch {
      // Ignore Firebase signOut errors if no Firebase session is active
    }
  }
}

export function extractApiErrorMessage(
  error,
  fallback = "Something went wrong. Please try again."
) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0];
    if (typeof first?.msg === "string") {
      return first.msg.replace(/^Value error,\s*/i, "");
    }
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
}
