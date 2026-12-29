import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useFirebaseAuth } from "@/hooks/useFirebaseAuth";

import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  signIn,
  signUp,
  resetPassword,
} from "@/lib/auth";
import { AvyLinkLogo } from "@/components/AvyLinkLogo";

type Mode = "login" | "signup" | "forgot";

interface AuthModalProps {
  defaultMode?: Mode;
  onClose: () => void;
  onSuccess?: () => void;
}

const AuthModal = ({
  defaultMode = "login",
  onClose,
  onSuccess,
}: AuthModalProps) => {
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (mode === "forgot") {
      const { error } = await resetPassword(email);
      setLoading(false);
      if (error) {
        toast({
          title: "Erreur",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Email envoyé",
          description:
            "Vérifiez votre boîte mail (ainsi que vos spams/courriers indésirables) pour réinitialiser votre mot de passe.",
        });
        setMode("login");
      }
      return;
    }

    if (mode === "signup") {
      if (password.length < 6) {
        setLoading(false);
        toast({
          title: "Mot de passe trop court",
          description: "Le mot de passe doit contenir au moins 6 caractères.",
          variant: "destructive",
        });
        return;
      }
      const res = await signUp(email, password, fullName);
      setLoading(false);
      if (res.error) {
        toast({
          title: "Erreur d'inscription",
          description: res.error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Compte créé !",
          description: res.data?.verificationEmailSent
            ? `Un e-mail de vérification a été envoyé à ${email}. Vérifiez aussi vos spams/courriers indésirables et marquez-le comme « Non-spam ».`
            : "Votre compte est prêt !",
        });
        onSuccess?.();
        onClose();
      }
      return;
    }

    // login
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) {
      toast({
        title: "Erreur de connexion",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Bienvenue !",
        description: "Vous êtes connecté avec succès.",
      });
      onSuccess?.();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-obsidian/50 backdrop-blur-sm" />
      <div
        className="relative bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded-xl shadow-2xl w-full max-w-md p-6 sm:p-8 border border-light-outline-variant dark:border-dark-outline-variant max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Logo */}
        <div className="flex items-center justify-between mb-6">
          <AvyLinkLogo size="md" showText />
        </div>

        {/* Title */}
        <div className="mb-6">
          <h2 className="font-display text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface">
            {mode === "login" && "Connexion"}
            {mode === "signup" && "Créer un compte"}
            {mode === "forgot" && "Mot de passe oublié"}
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            {mode === "login" && "Bon retour sur votre studio AvyLink."}
            {mode === "signup" &&
              "Un lien de confirmation sera envoyé à votre adresse e-mail."}
            {mode === "forgot" &&
              "Entrez votre email pour recevoir un lien de réinitialisation."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <Label
                htmlFor="fullName"
                className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
              >
                Nom complet
              </Label>
              <div className="relative mt-1">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-light-outline" />
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Amina Diallo"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="pl-10 rounded-lg border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low"
                />
              </div>
            </div>
          )}

          <div>
            <Label
              htmlFor="email"
              className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
            >
              Email
            </Label>
            <div className="relative mt-1">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-light-outline" />
              <Input
                id="email"
                type="email"
                placeholder="vous@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="pl-10 rounded-lg border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low"
              />
            </div>
          </div>

          {mode !== "forgot" && (
            <div>
              <Label
                htmlFor="password"
                className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
              >
                Mot de passe
              </Label>
              <div className="relative mt-1">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-light-outline" />
                <Input
                  id="password"
                  type={showPwd ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pl-10 pr-10 rounded-lg border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-light-outline hover:text-light-on-surface"
                >
                  {showPwd ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          )}

          {mode === "login" && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setMode("forgot")}
                className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
              >
                Mot de passe oublié ?
              </button>
            </div>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary font-label text-label-lg h-11 transition-colors duration-state-change"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />{" "}
                Traitement en cours...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                {mode === "login" && "Se connecter"}
                {mode === "signup" && "Créer mon compte"}
                {mode === "forgot" && "Envoyer le lien"}
                <ArrowRight className="w-4 h-4" />
              </span>
            )}
          </Button>
        </form>

        {/* Google sign-in — only other active auth method */}
        {(mode === "login" || mode === "signup") && (
          <>
            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-light-outline-variant/70 dark:bg-dark-outline-variant" />
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                ou
              </span>
              <div className="flex-1 h-px bg-light-outline-variant/70 dark:bg-dark-outline-variant" />
            </div>

            <div className="flex flex-col gap-3">
              <GoogleSignInButton onSuccess={onSuccess} onClose={onClose} />
            </div>
          </>
        )}

        {/* Switch mode */}
        <div className="mt-6 text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {mode === "login" && (
            <>
              Pas encore de compte ?{" "}
              <button
                type="button"
                onClick={() => setMode("signup")}
                className="text-light-primary dark:text-dark-primary font-semibold hover:underline"
              >
                Créer un compte
              </button>
            </>
          )}
          {mode === "signup" && (
            <>
              Déjà un compte ?{" "}
              <button
                type="button"
                onClick={() => setMode("login")}
                className="text-light-primary dark:text-dark-primary font-semibold hover:underline"
              >
                Se connecter
              </button>
            </>
          )}
          {mode === "forgot" && (
            <button
              type="button"
              onClick={() => setMode("login")}
              className="text-light-primary dark:text-dark-primary font-semibold hover:underline"
            >
              Retour à la connexion
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

function GoogleSignInButton({
  onSuccess,
  onClose,
}: {
  onSuccess?: () => void;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const { loginWithGoogle } = useFirebaseAuth();
  const { toast } = useToast();

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const signedUser = await loginWithGoogle();
      if (!signedUser) {
        return;
      }
      toast({
        title: "Bienvenue !",
        description: "Connecté avec Google.",
      });
      onSuccess?.();
      onClose();
    } catch (error: any) {
      const isIframe =
        typeof window !== "undefined" && window.self !== window.top;
      const isNetworkError =
        error?.code === "auth/network-request-failed" ||
        error?.message?.includes("network-request-failed");

      const description =
        error?.customMessage ||
        (isNetworkError && isIframe
          ? "La popup de connexion a été restreinte par l'environnement d'aperçu ou les cookies tiers. Vous pouvez ouvrir l'application dans un nouvel onglet ou vous connecter par email."
          : error?.message || "Impossible de se connecter avec Google.");

      toast({
        title: isNetworkError ? "Connexion restreinte" : "Erreur Google Sign In",
        description,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleGoogleSignIn}
      disabled={loading}
      className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-border bg-card hover:bg-secondary transition-colors font-semibold text-sm text-foreground disabled:opacity-60"
    >
      {loading ? (
        <span className="w-4 h-4 border-2 border-muted border-t-primary rounded-full animate-spin" />
      ) : (
        <svg className="w-5 h-5" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
      )}
      Continuer avec Google
    </button>
  );
}

export default AuthModal;
