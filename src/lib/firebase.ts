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
import { doc, getDocFromServer, initializeFirestore } from "firebase/firestore";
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

// Use initializeFirestore with experimentalForceLongPolling for better stability in proxy environments
export const db = initializeFirestore(
  app,
  {
    experimentalForceLongPolling: true,
  },
  firebaseConfig.firestoreDatabaseId,
);

export const storage = getStorage(app);

// Validate connection to Firestore
async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
testConnection();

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
