import { useState, useEffect } from "react";
import {
  User,
  signInWithPopup,
  signInWithRedirect,
  onAuthStateChanged,
  signOut,
  GoogleAuthProvider,
  OAuthProvider,
  AuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
} from "firebase/auth";
import { auth, googleProvider, appleProvider } from "@/lib/firebase";

let cachedAccessToken: string | null = null;

function isClosingOrBlockedError(error: any): boolean {
  const code = String(error?.code || "");
  const msg = String(error?.message || "").toLowerCase();
  return (
    code === "auth/popup-blocked" ||
    code === "auth/cancelled-popup-request" ||
    msg.includes("database is closing") ||
    msg.includes("closing/hidden") ||
    msg.includes("not been fully closed")
  );
}

function formatAuthError(error: any, providerLabel?: "Google" | "Apple" | "Email"): string {
  if (!error) return "Une erreur est survenue.";
  const code = error.code || "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
      if (providerLabel === "Apple") {
        return "La configuration Apple Sign-In dans Firebase Console ou Apple Developer est invalide ou expirée (vérifiez Services ID, Team ID, Key ID et l'URL de retour https://peerless-gateway-8lkqp.firebaseapp.com/__/auth/handler).";
      }
      return "Adresse email ou mot de passe incorrect.";
    case "auth/user-not-found":
      return "Aucun compte trouvé avec cet email.";
    case "auth/email-already-in-use":
      return "Cette adresse email est déjà utilisée.";
    case "auth/weak-password":
      return "Le mot de passe doit comporter au moins 6 caractères.";
    case "auth/invalid-email":
      return "Adresse email invalide.";
    case "auth/account-exists-with-different-credential":
      return "Un compte existe déjà avec cette adresse email via une autre méthode de connexion (Email ou Google).";
    case "auth/unauthorized-domain": {
      const host = typeof window !== "undefined" ? window.location.hostname : "ce domaine";
      return `Le domaine exact « ${host} » n'est pas autorisé dans Firebase Console (Authentication → Paramètres → Domaines autorisés). Ajoutez le sous-domaine complet, pas uniquement « vercel.app ».`;
    }
    case "auth/operation-not-allowed":
      if (providerLabel === "Apple") {
        return "Apple Sign-In n'est pas encore activé dans Firebase Console (Authentication → Sign-in method → Apple) avec l'URL de redirection https://peerless-gateway-8lkqp.firebaseapp.com/__/auth/handler.";
      }
      return "Ce mode de connexion n'est pas encore activé dans Firebase Console (Authentication > Sign-in method).";
    case "auth/popup-closed-by-user":
      return "La fenêtre de connexion a été fermée avant la finalisation.";
    case "auth/popup-blocked":
      return "La popup a été bloquée par le navigateur. Autorisez les popups pour ce site.";
    case "auth/network-request-failed":
      return "Erreur de connexion réseau. Vérifiez votre accès internet.";
    default: {
      const msg = String(error.customMessage || error.message || "");
      if (msg.toLowerCase().includes("database is closing") || msg.toLowerCase().includes("closing/hidden")) {
        return "La session du navigateur a été interrompue lors du changement d'onglet. Veuillez réessayer ou utiliser l'inscription par Email.";
      }
      return msg || "Une erreur est survenue lors de l'authentification.";
    }
  }
}

export const useFirebaseAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        cachedAccessToken = null;
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithProvider = async (
    provider: AuthProvider,
    providerLabel: "Google" | "Apple",
  ): Promise<User | null> => {
    try {
      const result = await signInWithPopup(auth, provider);
      if (providerLabel === "Google") {
        const credential = GoogleAuthProvider.credentialFromResult(result);
        if (credential?.accessToken) {
          cachedAccessToken = credential.accessToken;
        }
      } else if (providerLabel === "Apple") {
        const credential = OAuthProvider.credentialFromResult(result);
        if (credential?.accessToken) {
          cachedAccessToken = credential.accessToken;
        }
      }
      return result.user;
    } catch (error: any) {
      const isTopLevel =
        typeof window !== "undefined" && window.self === window.top;

      // On standalone mobile browsers (outside preview iframe), seamlessly fall back to top-level
      // redirect to https://peerless-gateway-8lkqp.firebaseapp.com/__/auth/handler when popup
      // storage/lifecycle triggers "Database is closing/hidden" or popup blocking.
      if (isTopLevel && isClosingOrBlockedError(error)) {
        try {
          await signInWithRedirect(auth, provider);
          return null;
        } catch (redirectErr: any) {
          console.error(`${providerLabel} redirect fallback error:`, redirectErr);
          throw new Error(formatAuthError(redirectErr, providerLabel));
        }
      }

      console.error(`${providerLabel} login error:`, error);
      if (
        error?.code === "auth/network-request-failed" ||
        error?.message?.includes("network-request-failed")
      ) {
        const isIframe =
          typeof window !== "undefined" && window.self !== window.top;
        error.customMessage = isIframe
          ? `La popup ${providerLabel} a été restreinte par l'environnement d'aperçu ou les cookies tiers de votre navigateur. Veuillez ouvrir l'application dans un nouvel onglet ou vous connecter par email.`
          : `La connexion ${providerLabel} n'a pas pu joindre les serveurs d'authentification. Vérifiez votre connexion internet ou vos bloqueurs de popups.`;
      }
      throw new Error(formatAuthError(error, providerLabel));
    }
  };

  const loginWithGoogle = async () => signInWithProvider(googleProvider, "Google");

  const loginWithApple = async () => signInWithProvider(appleProvider, "Apple");

  const loginWithEmail = async (email: string, pass: string) => {
    try {
      const result = await signInWithEmailAndPassword(auth, email, pass);
      return result.user;
    } catch (error: any) {
      console.error("Email login error:", error);
      throw new Error(formatAuthError(error, "Email"));
    }
  };

  const registerWithEmail = async (email: string, pass: string) => {
    try {
      const result = await createUserWithEmailAndPassword(auth, email, pass);
      if (result.user && !result.user.emailVerified) {
        sendEmailVerification(result.user, {
          url: typeof window !== "undefined" ? window.location.origin : "https://avylink.app",
        }).catch(() => {});
      }
      return result.user;
    } catch (error: any) {
      console.error("Email registration error:", error);
      throw new Error(formatAuthError(error, "Email"));
    }
  };

  const sendEmailLink = async (email: string, fullName?: string) => {
    const cleanEmail = email.trim();
    try {
      const origin =
        typeof window !== "undefined" ? window.location.origin : "https://avylink.app";
      const { sendSignInLinkToEmail } = await import("firebase/auth");
      await sendSignInLinkToEmail(auth, cleanEmail, {
        url: `${origin}/auth/email-link`,
        handleCodeInApp: true,
      });
      if (typeof window !== "undefined") {
        window.localStorage.setItem("emailForSignIn", cleanEmail);
        if (fullName?.trim()) {
          window.localStorage.setItem("avylink_pending_fullname", fullName.trim());
        }
      }
      return { email: cleanEmail };
    } catch (error: any) {
      console.error("Email link send error:", error);
      throw new Error(formatAuthError(error, "Email"));
    }
  };

  const logout = async () => {
    await signOut(auth);
    cachedAccessToken = null;
  };

  const getAccessToken = () => cachedAccessToken;

  return {
    user,
    loading,
    loginWithGoogle,
    loginWithApple,
    loginWithEmail,
    registerWithEmail,
    sendEmailLink,
    logout,
    getAccessToken,
  };
};
