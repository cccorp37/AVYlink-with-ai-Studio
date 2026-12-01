import { useState } from "react";
import { Mail } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const Footer = () => {
  const [email, setEmail] = useState("");
  const { toast } = useToast();

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      toast({
        title: "Email invalide",
        description: "Entrez une adresse email valide pour vous abonner.",
        variant: "destructive",
      });
      return;
    }
    toast({
      title: "Inscription confirmée",
      description: `Vous recevrez nos actualités sur ${email}.`,
    });
    setEmail("");
  };

  return (
    <footer className="bg-obsidian text-on-obsidian px-gutter-lg lg:px-gutter-xl py-section border-t border-dark-outline-variant">
      <div className="max-w-6xl mx-auto flex flex-col gap-gutter-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-xl">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center gap-gutter-sm">
              <div className="w-8 h-8 rounded-lg bg-light-primary text-white flex items-center justify-center font-display text-headline-md">
                A
              </div>
              <span className="font-display text-headline-lg text-on-obsidian">
                AvyLink
              </span>
            </div>
            <p className="font-body text-body-sm text-obsidian-muted max-w-sm">
              Studio créateur, portfolio public et boutique en un seul lien.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-lg">
            <a
              href="#features"
              className="font-label text-label-sm text-obsidian-muted hover:text-on-obsidian transition-colors"
            >
              Fonctionnalités
            </a>
            <a
              href="#demo"
              className="font-label text-label-sm text-obsidian-muted hover:text-on-obsidian transition-colors"
            >
              Modèles
            </a>
            <a
              href="#pricing"
              className="font-label text-label-sm text-obsidian-muted hover:text-on-obsidian transition-colors"
            >
              Tarifs
            </a>
            <a
              href="/install"
              className="font-label text-label-sm text-obsidian-muted hover:text-on-obsidian transition-colors"
            >
              Installer PWA
            </a>
            <a
              href="/dashboard/support"
              className="font-label text-label-sm text-obsidian-muted hover:text-on-obsidian transition-colors"
            >
              Support
            </a>
            <a
              href="/dashboard/aide"
              className="font-label text-label-sm text-obsidian-muted hover:text-on-obsidian transition-colors"
            >
              Confidentialité &amp; Aide
            </a>
          </div>
        </div>

        <form
          onSubmit={handleSubscribe}
          className="p-gutter-lg rounded-xl bg-dark-surface-container-low border border-dark-outline-variant flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-gutter-md"
        >
          <div>
            <p className="font-title text-title-md text-on-obsidian">
              Restez informé des nouveautés AvyLink
            </p>
            <p className="font-body text-body-sm text-obsidian-muted">
              Nouveaux modèles, astuces créateurs et mises à jour produit.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@email.com"
              className="px-4 py-2 rounded-full bg-obsidian border border-dark-outline-variant text-on-obsidian placeholder:text-obsidian-muted font-body text-body-sm focus:outline-none focus:border-dark-primary flex-1 sm:w-56"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary font-label text-label-sm shrink-0 transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              S&apos;abonner
            </button>
          </div>
        </form>

        <div className="pt-4 border-t border-dark-outline-variant flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-mono text-mono-sm text-obsidian-muted">
            © 2026 AvyLink · Studio Créateur
          </p>
          <p className="font-mono text-mono-sm text-obsidian-muted">
            FR · EN
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
