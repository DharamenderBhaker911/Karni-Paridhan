import { getFirebaseAuthContext, isFirebaseConfigured } from "../config/firebase";
import { extractApiError } from "../utils/errors";
import api, { clearTokens, setTokens } from "./api";

export const extractApiErrorMessage = extractApiError;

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
  if (!isFirebaseConfigured) return;
  try {
    const [{ signOut }, { auth: firebaseAuth }] = await Promise.all([
      import("firebase/auth"),
      getFirebaseAuthContext(),
    ]);
    if (firebaseAuth) {
      await signOut(firebaseAuth);
    }
  } catch {
    // Ignore Firebase signOut errors if no Firebase session is active
  }
}
