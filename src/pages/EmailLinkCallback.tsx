import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, MailCheck, MailWarning, Mail, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AvyLinkLogo } from "@/components/AvyLinkLogo";
import { useToast } from "@/hooks/use-toast";
import {
  EMAIL_FOR_SIGN_IN_KEY,
  isFirebaseEmailLink,
  completeFirebaseSignInWithEmailLink,
} from "@/lib/auth";

type Status = "checking" | "needs_email" | "verifying" | "success" | "invalid";

export default function EmailLinkCallback() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [status, setStatus] = useState<Status>("checking");
  const [emailInput, setEmailInput] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const finalizeWithEmail = async (email: string) => {
    setStatus("verifying");
    setErrorMessage(null);
    const { data, error } = await completeFirebaseSignInWithEmailLink(
      email,
      window.location.href,
    );

    if (error || !data?.user) {
      const msg =
        error?.message || "Impossible de valider ce lien de vérification Firebase.";
      setErrorMessage(msg);
      setStatus("needs_email");
      toast({
        title: "Échec de vérification",
        description: msg,
        variant: "destructive",
      });
      return;
    }

    setStatus("success");
    toast({
      title: "Email vérifié & connecté ! 🎉",
      description: "Bienvenue sur votre studio AvyLink.",
    });
    setTimeout(() => {
      navigate("/dashboard", { replace: true });
    }, 600);
  };

  useEffect(() => {
    if (!isFirebaseEmailLink(window.location.href)) {
      setStatus("invalid");
      return;
    }

    const storedEmail = window.localStorage.getItem(EMAIL_FOR_SIGN_IN_KEY);
    if (storedEmail) {
      setEmailInput(storedEmail);
      finalizeWithEmail(storedEmail);
    } else {
      setStatus("needs_email");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleConfirmEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    await finalizeWithEmail(emailInput.trim());
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <div className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <AvyLinkLogo size="md" showText />
        </div>

        {(status === "checking" || status === "verifying") && (
          <div className="py-8 text-center space-y-3">
            <Loader2 className="w-10 h-10 text-light-primary animate-spin mx-auto" />
            <h1 className="font-display text-xl font-bold">
              Vérification de votre e-mail en cours...
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Validation sécurisée auprès de Firebase Authentication.
            </p>
          </div>
        )}

        {status === "success" && (
          <div className="py-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <MailCheck className="w-7 h-7" />
            </div>
            <h1 className="font-display text-xl font-bold">
              Adresse e-mail confirmée !
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Redirection vers votre tableau de bord AvyLink...
            </p>
          </div>
        )}

        {status === "needs_email" && (
          <form onSubmit={handleConfirmEmail} className="space-y-4">
            <div className="space-y-1.5">
              <h1 className="font-display text-xl font-bold">
                Confirmez votre adresse e-mail
              </h1>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Pour finaliser la connexion par lien e-mail (notamment depuis un autre appareil ou navigateur), confirmez l&apos;adresse utilisée :
              </p>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs font-medium">
                {errorMessage}
              </div>
            )}

            <div>
              <Label htmlFor="confirm-email">Adresse e-mail</Label>
              <div className="relative mt-1.5">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-light-outline" />
                <Input
                  id="confirm-email"
                  type="email"
                  placeholder="vous@email.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  required
                  autoFocus
                  className="pl-10 rounded-lg"
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary h-11 font-label gap-2"
            >
              Valider et me connecter
              <ArrowRight className="w-4 h-4" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              className="w-full rounded-full text-xs"
              onClick={() => navigate("/", { replace: true })}
            >
              Retour à l&apos;accueil
            </Button>
          </form>
        )}

        {status === "invalid" && (
          <div className="py-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-amber-500/10 text-amber-600 flex items-center justify-center mx-auto">
              <MailWarning className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-xl font-bold">
                Lien invalide ou expiré
              </h1>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Ce lien de vérification Firebase n&apos;est plus valide ou a déjà été utilisé. Demandez un nouveau lien depuis l&apos;écran de connexion.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => navigate("/", { replace: true })}
              className="w-full rounded-full bg-light-primary text-light-on-primary h-11"
            >
              Retour à l&apos;accueil
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
