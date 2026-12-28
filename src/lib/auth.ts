import { auth, googleProvider, appleProvider } from "@/lib/firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  signInWithCustomToken,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  updateProfile,
  signInWithPopup,
  signInWithRedirect,
  type ActionCodeSettings,
} from "firebase/auth";

export const EMAIL_FOR_SIGN_IN_KEY = "emailForSignIn";
export const FULLNAME_FOR_SIGN_IN_KEY = "avylink_pending_fullname";

async function safeReadJson(res: Response): Promise<{ ok: boolean; data: any }> {
  const raw = await res.text();
  try {
    return { ok: true, data: raw ? JSON.parse(raw) : {} };
  } catch {
    return { ok: false, data: null };
  }
}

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

export function getErrorMessage(error: any): string {
  if (!error) return "Une erreur est survenue.";
  const code = error.code || "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
      return "Adresse email ou mot de passe incorrect.";
    case "auth/user-not-found":
      return "Aucun compte trouvé avec cette adresse email.";
    case "auth/email-already-in-use":
      return "Cette adresse email est déjà associée à un compte.";
    case "auth/weak-password":
      return "Le mot de passe doit contenir au moins 6 caractères.";
    case "auth/invalid-email":
      return "Adresse email invalide.";
    case "auth/account-exists-with-different-credential":
      return "Un compte existe déjà avec cet email via une autre méthode de connexion (Google ou Email).";
    case "auth/unauthorized-domain": {
      const host = typeof window !== "undefined" ? window.location.hostname : "ce domaine";
      return `Le domaine exact « ${host} » n'est pas encore autorisé dans Firebase Console (Authentication → Paramètres → Domaines autorisés).`;
    }
    case "auth/operation-not-allowed":
      return "Activez la méthode « E-mail/Mot de passe » et l'option « Lien e-mail (connexion sans mot de passe) » dans Firebase Console → Authentication → Sign-in method.";
    case "auth/expired-action-code":
      return "Ce lien de vérification a expiré. Demandez un nouveau lien par e-mail.";
    case "auth/invalid-action-code":
      return "Ce lien de vérification est invalide ou a déjà été utilisé.";
    case "auth/too-many-requests":
      return "Trop de demandes envoyées. Veuillez patienter quelques instants avant de réessayer.";
    case "auth/quota-exceeded":
      return "Quota d'envoi d'e-mails Firebase atteint pour aujourd'hui. Réessayez plus tard.";
    case "auth/popup-closed-by-user":
      return "La fenêtre de connexion a été fermée.";
    case "auth/network-request-failed":
      return "Problème de connexion internet. Veuillez réessayer.";
    default: {
      const msg = String(error.message || "");
      if (msg.toLowerCase().includes("database is closing") || msg.toLowerCase().includes("closing/hidden")) {
        return "La session du navigateur a été interrompue lors de la redirection. Veuillez réessayer.";
      }
      return msg || "Une erreur est survenue.";
    }
  }
}

export function getEmailLinkActionCodeSettings(): ActionCodeSettings {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://avylink.app";
  return {
    url: `${origin}/auth/email-link`,
    handleCodeInApp: true,
  };
}

// Send passwordless sign-in & verification link via Firebase Auth (sendSignInLinkToEmail)
export const sendFirebaseSignInLink = async (
  email: string,
  fullName?: string,
): Promise<{ data: { email: string } | null; error: Error | null }> => {
  const cleanEmail = email.trim();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    return { data: null, error: new Error("Veuillez saisir une adresse email valide.") };
  }

  try {
    const actionCodeSettings = getEmailLinkActionCodeSettings();
    await sendSignInLinkToEmail(auth, cleanEmail, actionCodeSettings);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(EMAIL_FOR_SIGN_IN_KEY, cleanEmail);
      if (fullName?.trim()) {
        window.localStorage.setItem(FULLNAME_FOR_SIGN_IN_KEY, fullName.trim());
      } else {
        window.localStorage.removeItem(FULLNAME_FOR_SIGN_IN_KEY);
      }
    }
    return { data: { email: cleanEmail }, error: null };
  } catch (error: any) {
    return { data: null, error: new Error(getErrorMessage(error)) };
  }
};

export const isFirebaseEmailLink = (href?: string): boolean => {
  if (typeof window === "undefined" && !href) return false;
  try {
    return isSignInWithEmailLink(auth, href || window.location.href);
  } catch {
    return false;
  }
};

export const completeFirebaseSignInWithEmailLink = async (
  email: string,
  href?: string,
) => {
  const cleanEmail = email.trim();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    return { data: null, error: new Error("Veuillez saisir une adresse email valide.") };
  }

  try {
    const link = href || (typeof window !== "undefined" ? window.location.href : "");
    const result = await signInWithEmailLink(auth, cleanEmail, link);

    if (typeof window !== "undefined") {
      window.localStorage.removeItem(EMAIL_FOR_SIGN_IN_KEY);
      const pendingName = window.localStorage.getItem(FULLNAME_FOR_SIGN_IN_KEY);
      if (pendingName && result.user && !result.user.displayName) {
        try {
          await updateProfile(result.user, { displayName: pendingName });
        } catch (_) {}
      }
      window.localStorage.removeItem(FULLNAME_FOR_SIGN_IN_KEY);
    }

    const activeUser = { ...result.user, id: result.user.uid };
    localStorage.setItem("avylink_user_session", JSON.stringify(activeUser));
    window.dispatchEvent(new Event("avylink_auth_change"));
    return { data: { user: activeUser }, error: null };
  } catch (error: any) {
    return { data: null, error: new Error(getErrorMessage(error)) };
  }
};

export const resendFirebaseEmailVerification = async () => {
  if (!auth.currentUser) {
    return { data: null, error: new Error("Aucun utilisateur connecté.") };
  }
  try {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://avylink.app";
    await sendEmailVerification(auth.currentUser, {
      url: `${origin}/dashboard`,
    });
    return { data: { sent: true }, error: null };
  } catch (error: any) {
    return { data: null, error: new Error(getErrorMessage(error)) };
  }
};

// 1. Send 6-digit confirmation code (legacy / custom fallback when SMTP/Resend configured)
export const sendVerificationCode = async (
  email: string,
  fullName?: string,
): Promise<{ success: boolean; emailSent?: boolean; devCode?: string; error?: string }> => {
  try {
    const res = await fetch("/api/auth/send-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, fullName }),
    });
    const parsed = await safeReadJson(res);
    if (!parsed.ok) {
      return {
        success: false,
        error: "Le serveur d'authentification est momentanément indisponible. Réessayez dans quelques instants.",
      };
    }
    const data = parsed.data;
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || "Impossible d'envoyer le code." };
    }
    return {
      success: true,
      emailSent: Boolean(data.emailSent),
      devCode: data.devCode,
    };
  } catch (err: any) {
    return { success: false, error: err.message || "Erreur de connexion serveur." };
  }
};

// 2. Verify 6-digit code and create user in Firebase Auth + Firestore
export const verifyCodeAndSignUp = async (
  email: string,
  code: string,
  password: string,
  fullName?: string,
) => {
  try {
    const res = await fetch("/api/auth/verify-and-register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, code, password, fullName }),
    });
    const parsed = await safeReadJson(res);
    if (!parsed.ok) {
      return {
        data: null,
        error: new Error("Le serveur d'inscription n'a pas répondu correctement. Réessayez."),
      };
    }
    const data = parsed.data;
    if (!res.ok || !data.success) {
      return { data: null, error: new Error(data.error || "Code invalide ou expiré.") };
    }

    if (data.customToken) {
      try {
        const userCred = await signInWithCustomToken(auth, data.customToken);
        if (fullName && userCred.user) {
          try {
            await updateProfile(userCred.user, { displayName: fullName });
          } catch (_) {}
        }
        const activeUser = { ...userCred.user, id: userCred.user.uid };
        localStorage.setItem("avylink_user_session", JSON.stringify(activeUser));
        window.dispatchEvent(new Event("avylink_auth_change"));
        return { data: { user: activeUser, firebaseVerificationSent: false }, error: null };
      } catch (tokenErr: any) {
        console.warn("signInWithCustomToken error, fallback to client SDK:", tokenErr.message);
      }
    }

    try {
      let userCred;
      let firebaseVerificationSent = false;
      try {
        userCred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      } catch (createErr: any) {
        if (createErr?.code === "auth/email-already-in-use") {
          userCred = await signInWithEmailAndPassword(auth, email.trim(), password);
        } else {
          throw createErr;
        }
      }

      if (fullName && userCred.user) {
        try {
          await updateProfile(userCred.user, { displayName: fullName.trim() });
        } catch (_) {}
      }

      if (userCred.user && !userCred.user.emailVerified) {
        try {
          await sendEmailVerification(userCred.user, {
            url: typeof window !== "undefined" ? `${window.location.origin}/dashboard` : "https://avylink.app",
          });
          firebaseVerificationSent = true;
        } catch (verifErr: any) {
          console.warn("Firebase sendEmailVerification warning:", verifErr?.message);
        }
      }

      const activeUser = { ...userCred.user, id: userCred.user.uid };
      localStorage.setItem("avylink_user_session", JSON.stringify(activeUser));
      window.dispatchEvent(new Event("avylink_auth_change"));
      return { data: { user: activeUser, firebaseVerificationSent }, error: null };
    } catch (clientAuthErr: any) {
      if (clientAuthErr?.code === "auth/weak-password" || clientAuthErr?.code === "auth/invalid-email") {
        return { data: null, error: new Error(getErrorMessage(clientAuthErr)) };
      }
      if (clientAuthErr?.code === "auth/wrong-password" || clientAuthErr?.code === "auth/invalid-credential") {
        return {
          data: null,
          error: new Error("Un compte Firebase existe déjà avec cet email mais avec un autre mot de passe."),
        };
      }

      const activeUser = {
        uid: data.user?.uid || "usr_" + Date.now(),
        id: data.user?.uid || "usr_" + Date.now(),
        email,
        displayName: fullName,
      } as any;
      localStorage.setItem("avylink_user_session", JSON.stringify(activeUser));
      window.dispatchEvent(new Event("avylink_auth_change"));
      return { data: { user: activeUser, firebaseVerificationSent: false }, error: null };
    }
  } catch (err: any) {
    return { data: null, error: new Error(err.message || "Erreur lors de la validation du code.") };
  }
};

// Native Firebase Email/Password sign-up with native Firebase verification email
export const signUp = async (
  email: string,
  password: string,
  fullName?: string,
) => {
  const cleanEmail = email.trim();
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    if (fullName?.trim()) {
      try {
        await updateProfile(userCredential.user, { displayName: fullName.trim() });
      } catch (_) {}
    }

    let verificationEmailSent = false;
    try {
      await sendEmailVerification(userCredential.user, {
        url: typeof window !== "undefined" ? `${window.location.origin}/dashboard` : "https://avylink.app",
      });
      verificationEmailSent = true;
    } catch (verifErr: any) {
      console.warn("Firebase sendEmailVerification warning:", verifErr?.message);
    }

    const activeUser = { ...userCredential.user, id: userCredential.user.uid };
    localStorage.setItem("avylink_user_session", JSON.stringify(activeUser));
    window.dispatchEvent(new Event("avylink_auth_change"));

    return {
      data: {
        user: activeUser,
        verificationEmailSent,
      },
      error: null,
    };
  } catch (error: any) {
    return { data: null, error: new Error(getErrorMessage(error)) };
  }
};

export const signIn = async (email: string, password: string) => {
  const cleanEmail = email.trim();
  try {
    const userCredential = await signInWithEmailAndPassword(
      auth,
      cleanEmail,
      password,
    );
    const activeUser = { ...userCredential.user, id: userCredential.user.uid };
    localStorage.setItem("avylink_user_session", JSON.stringify(activeUser));
    window.dispatchEvent(new Event("avylink_auth_change"));
    return { data: { user: activeUser }, error: null };
  } catch (error: any) {
    try {
      const res = await fetch("/api/auth/login-credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const parsed = await safeReadJson(res);
      if (!parsed.ok) {
        return {
          data: null,
          error: new Error(getErrorMessage(error)),
        };
      }
      const data = parsed.data;
      if (res.ok && data.success) {
        if (data.customToken) {
          try {
            const userCred = await signInWithCustomToken(auth, data.customToken);
            const activeUser = { ...userCred.user, id: userCred.user.uid };
            localStorage.setItem("avylink_user_session", JSON.stringify(activeUser));
            window.dispatchEvent(new Event("avylink_auth_change"));
            return { data: { user: activeUser }, error: null };
          } catch (tokenErr: any) {
            console.warn("Custom token sign in failed:", tokenErr);
          }
        }

        if (error?.code === "auth/user-not-found" || error?.code === "auth/invalid-credential") {
          try {
            const created = await createUserWithEmailAndPassword(auth, cleanEmail, password);
            if (data.user?.displayName) {
              await updateProfile(created.user, { displayName: data.user.displayName }).catch(() => {});
            }
            const activeUser = { ...created.user, id: created.user.uid };
            localStorage.setItem("avylink_user_session", JSON.stringify(activeUser));
            window.dispatchEvent(new Event("avylink_auth_change"));
            return { data: { user: activeUser }, error: null };
          } catch (_) {}
        }

        const activeUser = {
          uid: data.user?.uid || "usr_admin",
          id: data.user?.uid || "usr_admin",
          email: cleanEmail,
          displayName: data.user?.displayName || "Utilisateur",
        } as any;
        localStorage.setItem("avylink_user_session", JSON.stringify(activeUser));
        window.dispatchEvent(new Event("avylink_auth_change"));
        return { data: { user: activeUser }, error: null };
      }

      if (error?.code === "auth/operation-not-allowed") {
        return {
          data: null,
          error: new Error("Activez la méthode « E-mail/Mot de passe » dans Firebase Console → Authentication → Sign-in method."),
        };
      }

      if (data && data.error) {
        return { data: null, error: new Error(data.error) };
      }
    } catch (serverErr) {
      console.warn("Server login fallback failed:", serverErr);
    }

    return { data: null, error: new Error(getErrorMessage(error)) };
  }
};

export const signInWithGoogle = async () => {
  try {
    const userCredential = await signInWithPopup(auth, googleProvider);
    return { data: { user: userCredential.user }, error: null };
  } catch (error: any) {
    if (typeof window !== "undefined" && window.self === window.top && isClosingOrBlockedError(error)) {
      await signInWithRedirect(auth, googleProvider);
      return { data: { redirecting: true }, error: null };
    }
    return { data: null, error: new Error(getErrorMessage(error)) };
  }
};

export const signInWithApple = async () => {
  try {
    const userCredential = await signInWithPopup(auth, appleProvider);
    return { data: { user: userCredential.user }, error: null };
  } catch (error: any) {
    if (typeof window !== "undefined" && window.self === window.top && isClosingOrBlockedError(error)) {
      await signInWithRedirect(auth, appleProvider);
      return { data: { redirecting: true }, error: null };
    }
    return { data: null, error: new Error(getErrorMessage(error)) };
  }
};

export const signOut = async () => {
  localStorage.removeItem("avylink_user_session");
  try {
    await firebaseSignOut(auth);
    window.dispatchEvent(new Event("avylink_auth_change"));
    return { error: null };
  } catch (error: any) {
    window.dispatchEvent(new Event("avylink_auth_change"));
    return { error: new Error(getErrorMessage(error)) };
  }
};

export const resetPassword = async (email: string) => {
  try {
    await sendPasswordResetEmail(auth, email.trim());
    return { data: {}, error: null };
  } catch (error: any) {
    return { data: null, error: new Error(getErrorMessage(error)) };
  }
};
