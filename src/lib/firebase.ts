import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  initializeAuth,
  browserLocalPersistence,
  browserSessionPersistence,
  inMemoryPersistence,
  browserPopupRedirectResolver,
  setPersistence,
  GoogleAuthProvider,
} from "firebase/auth";
import { doc, getDocFromServer, getFirestore, initializeFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAnalytics, isSupported, Analytics } from "firebase/analytics";
import firebaseAppletConfig from "../../firebase-applet-config.json";

function cleanEnvValue(value?: string): string {
  return String(value || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .trim();
}

const env = import.meta.env;
const appletDbId = cleanEnvValue(
  (firebaseAppletConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId,
);
const envDbId = cleanEnvValue(env.VITE_FIREBASE_DATABASE_ID);
// Always target the same Firestore database on both AI Studio and Vercel when
// VITE_FIREBASE_DATABASE_ID is omitted or accidentally left as "(default)".
const resolvedFirestoreDatabaseId =
  envDbId && envDbId !== "(default)" && envDbId !== "default"
    ? envDbId
    : appletDbId || "(default)";

const firebaseConfig = {
  ...firebaseAppletConfig,
  apiKey: cleanEnvValue(env.VITE_FIREBASE_API_KEY) || firebaseAppletConfig.apiKey,
  authDomain:
    cleanEnvValue(env.VITE_FIREBASE_AUTH_DOMAIN) || firebaseAppletConfig.authDomain,
  projectId:
    cleanEnvValue(env.VITE_FIREBASE_PROJECT_ID) || firebaseAppletConfig.projectId,
  storageBucket:
    cleanEnvValue(env.VITE_FIREBASE_STORAGE_BUCKET) || firebaseAppletConfig.storageBucket,
  messagingSenderId:
    cleanEnvValue(env.VITE_FIREBASE_MESSAGING_SENDER_ID) ||
    firebaseAppletConfig.messagingSenderId,
  appId: cleanEnvValue(env.VITE_FIREBASE_APP_ID) || firebaseAppletConfig.appId,
  firestoreDatabaseId: resolvedFirestoreDatabaseId,
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Use localStorage/session/memory persistence instead of IndexedDB so mobile browsers
// and PWAs never trigger "Database is closing/hidden" when backgrounded during OAuth popups.
export const auth = (() => {
  try {
    return initializeAuth(app, {
      persistence: [
        browserLocalPersistence,
        browserSessionPersistence,
        inMemoryPersistence,
      ],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    const existing = getAuth(app);
    setPersistence(existing, browserLocalPersistence).catch(() => {});
    return existing;
  }
})();

// Localize Firebase verification / password reset emails in French
auth.languageCode = "fr";

// Auto-detect long-polling so browsers use fast WebChannel when available and fall back
// cleanly behind restrictive proxies instead of hitting spurious [code=unavailable] errors.
export const db = (() => {
  try {
    return initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
      },
      firebaseConfig.firestoreDatabaseId,
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
})();

export const storage = getStorage(app);

// Validate connection to Firestore when the browser is online
async function testConnection() {
  if (typeof window === "undefined") return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error: any) {
    const code = error?.code || "";
    const message = error instanceof Error ? error.message : String(error || "");
    if (
      code !== "unavailable" &&
      message.includes("the client is offline") &&
      (typeof navigator === "undefined" || navigator.onLine !== false)
    ) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
void testConnection();

// Initialize Analytics conditionally
export let analytics: Analytics | null = null;
isSupported().then((supported) => {
  if (supported) {
    analytics = getAnalytics(app);
  }
});

// Standard Google Auth Provider for user sign-in/sign-up
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: "select_account",
});
