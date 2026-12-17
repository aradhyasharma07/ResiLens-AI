import { FirebaseApp, getApp, getApps, initializeApp } from "firebase/app";
import {
  Auth,
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut,
  User,
} from "firebase/auth";

export class FirebaseConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FirebaseConfigError";
  }
}

export class FirebaseAuthError extends Error {
  code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = "FirebaseAuthError";
    this.code = code;
  }
}

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() || "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || "",
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() || "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() || "",
};

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

let cachedAuth: Auth | null = null;
let persistencePromise: Promise<void> | null = null;

function getFirebaseApp(): FirebaseApp {
  if (typeof window === "undefined") {
    throw new FirebaseConfigError(
      "Firebase client authentication is only available in the browser."
    );
  }
  if (!isFirebaseConfigured()) {
    throw new FirebaseConfigError(
      "Google Sign-In is not configured. Missing Firebase environment variables."
    );
  }
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
}

export async function getFirebaseAuth(): Promise<Auth> {
  const app = getFirebaseApp();
  if (!cachedAuth) {
    cachedAuth = getAuth(app);
  }
  if (!persistencePromise) {
    persistencePromise = setPersistence(
      cachedAuth,
      browserLocalPersistence
    ).catch(() => {
      // Fallback gracefully if storage persistence is restricted
    });
  }
  await persistencePromise;
  return cachedAuth;
}

function mapFirebaseError(error: unknown): FirebaseAuthError {
  const errObj = error as { code?: string; message?: string };
  const code = errObj?.code || "";

  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return new FirebaseAuthError(
        "Google sign-in was cancelled before completion.",
        code
      );
    case "auth/popup-blocked":
      return new FirebaseAuthError(
        "Pop-up was blocked by your browser. Please allow pop-ups for this site and try again.",
        code
      );
    case "auth/unauthorized-domain":
      return new FirebaseAuthError(
        "This domain is not authorized for Google Sign-In in Firebase Console.",
        code
      );
    case "auth/network-request-failed":
      return new FirebaseAuthError(
        "Network error during Google Sign-In. Please check your connection.",
        code
      );
    case "auth/operation-not-allowed":
      return new FirebaseAuthError(
        "Google Sign-In provider is not enabled in Firebase Authentication.",
        code
      );
    case "auth/user-disabled":
      return new FirebaseAuthError(
        "This Google account has been disabled.",
        code
      );
    case "auth/user-token-expired":
    case "auth/requires-recent-login":
      return new FirebaseAuthError(
        "Your Google session expired. Please sign in again.",
        code
      );
    default:
      return new FirebaseAuthError(
        "Google authentication failed. Please try again.",
        code
      );
  }
}

export async function signInWithFirebaseGoogle(): Promise<string> {
  const auth = await getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  try {
    const credential = await signInWithPopup(auth, provider);
    return await credential.user.getIdToken();
  } catch (error) {
    if (error instanceof FirebaseConfigError) {
      throw error;
    }
    throw mapFirebaseError(error);
  }
}

function waitForAuthStateUser(auth: Auth): Promise<User | null> {
  if (auth.currentUser) {
    return Promise.resolve(auth.currentUser);
  }
  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        unsubscribe();
        resolve(user);
      },
      () => {
        unsubscribe();
        resolve(null);
      }
    );
  });
}

export async function getCurrentFirebaseIdToken(
  forceRefresh = false
): Promise<string | null> {
  if (typeof window === "undefined" || !isFirebaseConfigured()) {
    return null;
  }
  try {
    const auth = await getFirebaseAuth();
    const user = await waitForAuthStateUser(auth);
    if (!user) return null;
    return await user.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

export async function signOutFirebase(): Promise<void> {
  if (typeof window === "undefined" || !isFirebaseConfigured()) {
    return;
  }
  try {
    const auth = await getFirebaseAuth();
    await signOut(auth);
  } catch {
    // Ignore cleanup errors during sign-out
  }
}
