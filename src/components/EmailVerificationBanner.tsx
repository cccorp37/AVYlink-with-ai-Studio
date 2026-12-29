import { useState, useEffect } from "react";
import { MailWarning, RefreshCw, Send, X } from "lucide-react";
import { auth } from "@/lib/firebase";
import { resendFirebaseEmailVerification } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";

export function EmailVerificationBanner() {
  const { toast } = useToast();
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [email, setEmail] = useState("");

  useEffect(() => {
    const syncVerification = () => {
      const fbUser = auth.currentUser;
      const isPasswordProvider = fbUser?.providerData?.some(
        (p) => p.providerId === "password",
      );
      if (fbUser && isPasswordProvider && !fbUser.emailVerified) {
        setEmail(fbUser.email || "");
        setVisible(true);
      } else {
        setVisible(false);
      }
    };

    syncVerification();
    const unsub = auth.onAuthStateChanged(syncVerification);
    return () => unsub();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  if (!visible || dismissed) return null;

  const handleResend = async () => {
    if (cooldown > 0 || sending) return;
    setSending(true);
    const { error } = await resendFirebaseEmailVerification();
    setSending(false);
    if (error) {
      toast({
        title: "Impossible d'envoyer l'email",
        description: error.message,
        variant: "destructive",
      });
    } else {
      setCooldown(60);
      toast({
        title: "Lien de vérification envoyé ✉️",
        description: `Consultez ${email} (et vos spams) et cliquez sur le lien Firebase.`,
      });
    }
  };

  const handleCheckStatus = async () => {
    if (!auth.currentUser || checking) return;
    setChecking(true);
    try {
      await auth.currentUser.reload();
      if (auth.currentUser.emailVerified) {
        setVisible(false);
        toast({
          title: "Adresse email vérifiée ! ✅",
          description: "Votre compte est maintenant entièrement confirmé.",
        });
      } else {
        toast({
          title: "Pas encore confirmé",
          description:
            "Cliquez d'abord sur le lien reçu dans votre boîte mail puis réessayez.",
        });
      }
    } catch {
      toast({
        title: "Erreur",
        description: "Impossible d'actualiser le statut pour le moment.",
        variant: "destructive",
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="mx-4 mt-3 mb-1 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-950 dark:text-amber-100 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-start sm:items-center gap-2.5 min-w-0">
        <MailWarning className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
        <p className="leading-snug">
          Vérifiez votre adresse email (<strong className="font-semibold">{email}</strong>) via le lien envoyé par Firebase. S&apos;il n&apos;apparaît pas, regardez dans vos <strong>spams</strong> et marquez-le comme « Non-spam ».
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={handleResend}
          disabled={sending || cooldown > 0}
          className="inline-flex items-center gap-1.5 rounded-full bg-amber-600 hover:bg-amber-700 text-white px-3 py-1 font-semibold transition-colors disabled:opacity-50"
        >
          <Send className="w-3 h-3" />
          {cooldown > 0 ? `Renvoyer (${cooldown}s)` : sending ? "Envoi..." : "Renvoyer le lien"}
        </button>
        <button
          type="button"
          onClick={handleCheckStatus}
          disabled={checking}
          className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/30 px-3 py-1 font-semibold hover:bg-amber-500/15 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3 h-3 ${checking ? "animate-spin" : ""}`} />
          J&apos;ai confirmé
        </button>
        <button
          type="button"
          aria-label="Fermer"
          onClick={() => setDismissed(true)}
          className="p-1 rounded-full hover:bg-amber-500/20 text-amber-800 dark:text-amber-200"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
