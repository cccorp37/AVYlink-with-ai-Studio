import {
  Sparkles,
  CheckCircle2,
  ArrowUpRight,
  BadgeCheck,
  Users,
  Star,
  TrendingUp,
  Zap,
  Download,
  Presentation,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthModal from "@/components/AuthModal";
import PresentationViewerModal from "@/components/PresentationViewerModal";
import { useAuth } from "@/hooks/useAuth";
import heroBg from "@/assets/hero-bg.jpg";

const stats = [
  { value: "10K+", label: "Créateurs actifs", icon: Users },
  { value: "98%", label: "Satisfaction", icon: Star },
  { value: "5M+", label: "Clics générés", icon: TrendingUp },
  { value: "50+", label: "Pays couverts", icon: Zap },
];

const Hero = () => {
  const [showAuth, setShowAuth] = useState(false);
  const [showPresentation, setShowPresentation] = useState(false);
  const [handleInput, setHandleInput] = useState("");
  const { waitForAuth } = useAuth();
  const navigate = useNavigate();

  const handleClaimSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = handleInput
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "");
    if (cleaned.length >= 3) {
      localStorage.setItem("avylink_pending_username", cleaned);
    }
    setShowAuth(true);
  };

  const handleAuthSuccess = async () => {
    const authedUser = await waitForAuth();
    if (authedUser) {
      navigate("/dashboard");
    }
  };

  return (
    <>
      <section className="px-gutter-lg lg:px-gutter-xl py-section lg:py-16">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            {/* Left 7 Columns */}
            <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
              <div className="inline-flex items-center gap-gutter-xs self-start px-gutter-md py-gutter-xs rounded-full bg-cobalt-soft text-light-primary">
                <Sparkles className="w-4 h-4" />
                <span className="font-mono text-mono-sm uppercase">
                  Nouveau · Studio Créateur 2.0
                </span>
              </div>

              <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
                Un seul lien éditorial pour présenter vos créations et vendre en direct.
              </h1>

              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xl">
                Transformez votre bio en un portfolio sur-mesure, encaissez vos produits digitaux et pourboires sans friction, et suivez chaque clic en temps réel.
              </p>

              {/* Handle Claim Bar */}
              <form
                onSubmit={handleClaimSubmit}
                className="p-gutter-xs rounded-2xl sm:rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-xs max-w-xl shadow-card"
              >
                <div className="flex items-center gap-gutter-xs pl-gutter-lg pr-gutter-sm py-gutter-sm flex-1 min-w-0">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                    avylink.app/
                  </span>
                  <input
                    type="text"
                    value={handleInput}
                    onChange={(e) => setHandleInput(e.target.value)}
                    placeholder="votre-nom"
                    aria-label="Votre identifiant AvyLink"
                    className="w-full border-0 bg-transparent p-0 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:outline-none focus:ring-0"
                  />
                </div>
                <button
                  type="submit"
                  className="px-gutter-xl py-gutter-md rounded-full bg-obsidian dark:bg-dark-primary text-on-obsidian dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary hover:text-light-on-primary transition-colors duration-state-change shrink-0"
                >
                  Réserver mon lien
                </button>
              </form>

              {/* Value Points & PWA Quick Link */}
              <div className="flex flex-wrap items-center gap-gutter-lg pt-gutter-xs">
                <div className="flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <CheckCircle2 className="w-[18px] h-[18px] text-success" />
                  <span className="font-body text-body-sm">Gratuit pour démarrer</span>
                </div>
                <div className="flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <CheckCircle2 className="w-[18px] h-[18px] text-success" />
                  <span className="font-body text-body-sm">En ligne en 2 minutes</span>
                </div>
                <div className="flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <CheckCircle2 className="w-[18px] h-[18px] text-success" />
                  <span className="font-body text-body-sm">Mobile Money &amp; 0% frais Pro</span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/install")}
                  className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                >
                  <Download className="w-3.5 h-3.5" />
                  Installer la mini-app
                </button>
                <button
                  type="button"
                  onClick={() => setShowPresentation(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cobalt-soft text-light-primary dark:bg-dark-surface-container-low dark:text-dark-primary font-label text-label-sm hover:opacity-90 transition-opacity"
                >
                  <Presentation className="w-3.5 h-3.5" />
                  Voir la présentation
                </button>
              </div>
            </div>

            {/* Hero Right: Obsidian Live Portfolio Showcase Card */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-sm rounded-xl bg-obsidian text-on-obsidian p-gutter-lg flex flex-col gap-gutter-md border border-dark-outline-variant shadow-xl">
                <div className="relative rounded-lg overflow-hidden h-28 bg-dark-surface-container-low">
                  <img
                    src={heroBg}
                    alt="Couverture studio AvyLink"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex items-center gap-gutter-md -mt-8 px-gutter-sm relative z-10">
                  <div className="w-16 h-16 rounded-full bg-light-primary border-4 border-obsidian shrink-0 flex items-center justify-center font-display text-2xl text-white">
                    AD
                  </div>
                  <div className="pt-6 min-w-0">
                    <div className="flex items-center gap-gutter-xs">
                      <p className="font-title text-title-md text-on-obsidian truncate">
                        Amina Diallo
                      </p>
                      <BadgeCheck className="w-4 h-4 text-dark-primary shrink-0" />
                    </div>
                    <p className="font-mono text-mono-sm text-obsidian-muted truncate">
                      Directrice artistique · Dakar &amp; Paris
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
                  <div className="p-gutter-md rounded-lg bg-dark-surface-container-low flex flex-col gap-gutter-xs">
                    <span className="font-mono text-mono-sm text-dark-primary uppercase">
                      Boutique
                    </span>
                    <span className="font-title text-title-md text-on-obsidian">
                      Kit UI Studio
                    </span>
                    <span className="font-mono text-mono-sm text-obsidian-muted tabular-nums">
                      19 000 FCFA · 142 ventes
                    </span>
                  </div>
                  <div className="p-gutter-md rounded-lg bg-amber-soft text-on-amber-accent flex flex-col justify-between gap-gutter-xs">
                    <span className="font-mono text-mono-sm uppercase">Pourboires</span>
                    <span className="font-headline text-headline-md tabular-nums">
                      + 315 000 F
                    </span>
                    <span className="font-body text-body-sm">Ce mois-ci</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAuth(true)}
                  className="p-gutter-md rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary flex items-center justify-between transition-colors duration-state-change"
                >
                  <span className="font-label text-label-lg">
                    Créer ma vitrine maintenant
                  </span>
                  <ArrowUpRight className="w-[18px] h-[18px]" />
                </button>
              </div>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="mt-14 grid grid-cols-2 sm:grid-cols-4 gap-gutter-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded-xl border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-card">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="flex items-center gap-gutter-md px-gutter-sm py-gutter-xs"
                >
                  <div className="w-10 h-10 rounded-lg bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {stat.value}
                    </div>
                    <div className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {stat.label}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {showAuth && (
        <AuthModal
          defaultMode="signup"
          onClose={() => setShowAuth(false)}
          onSuccess={handleAuthSuccess}
        />
      )}

      <PresentationViewerModal
        open={showPresentation}
        onClose={() => setShowPresentation(false)}
      />
    </>
  );
};

export default Hero;
