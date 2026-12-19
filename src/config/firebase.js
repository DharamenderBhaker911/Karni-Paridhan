const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    !firebaseConfig.apiKey.startsWith("your-")
);

let cachedPromise = null;

/**
 * Dynamically load Firebase App + Auth only when Google Sign-In/Sign-Out is triggered,
 * keeping Firebase SDK out of the initial storefront bundle.
 */
export async function getFirebaseAuthContext() {
  if (!isFirebaseConfigured) {
    return { app: null, auth: null, googleProvider: null };
  }
  if (!cachedPromise) {
    cachedPromise = (async () => {
      const [{ getApp, getApps, initializeApp }, { getAuth, GoogleAuthProvider }] =
        await Promise.all([import("firebase/app"), import("firebase/auth")]);

      const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
      const auth = getAuth(app);
      const googleProvider = new GoogleAuthProvider();
      googleProvider.setCustomParameters({ prompt: "select_account" });
      return { app, auth, googleProvider };
    })();
  }
  return cachedPromise;
}
