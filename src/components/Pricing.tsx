import { Check, X, Star, Zap, Crown, Building2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthModal from "@/components/AuthModal";
import { useAuth } from "@/hooks/useAuth";

const plans = [
  {
    id: "free",
    name: "Gratuit",
    icon: Star,
    price: { usd: 0, fcfa: 0 },
    priceAnnual: { usd: 0, fcfa: 0 },
    description: "Pour découvrir AvyLink",
    popular: false,
    cta: "Démarrer gratuitement",
    features: [
      { label: "10 liens maximum", included: true },
      { label: "5 thèmes basiques", included: true },
      { label: "3 miniatures vidéo", included: true },
      { label: "Analytics 7 jours", included: true },
      { label: "URL : avylink.app/u/nom", included: true },
      { label: "Domaine personnalisé", included: false },
    ],
  },
  {
    id: "starter",
    name: "Starter",
    icon: Zap,
    price: { usd: 2.99, fcfa: 1750 },
    priceAnnual: { usd: 2.24, fcfa: 1313 },
    description: "Pour créateurs débutants",
    popular: false,
    cta: "Choisir Starter",
    features: [
      { label: "25 liens & 3 pages", included: true },
      { label: "15 thèmes & 1 formulaire", included: true },
      { label: "Logo AvyLink supprimé", included: true },
      { label: "Analytics 30 jours", included: true },
      { label: "1 GB de stockage", included: true },
      { label: "Domaine personnalisé", included: false },
    ],
  },
  {
    id: "premium",
    name: "AvyLink Pro",
    icon: Crown,
    price: { usd: 4.99, fcfa: 2900 },
    priceAnnual: { usd: 3.74, fcfa: 2175 },
    description: "Pour créateurs sérieux",
    popular: true,
    cta: "Passer à Pro",
    features: [
      { label: "Liens & pages illimités", included: true },
      { label: "50+ thèmes pro & modèles", included: true },
      { label: "Boutique digitale & pourboires", included: true },
      { label: "Domaine personnalisé & Badge ✓", included: true },
      { label: "Analytics 12 mois + Export", included: true },
      { label: "Support prioritaire 12h", included: true },
    ],
  },
  {
    id: "business",
    name: "Business",
    icon: Building2,
    price: { usd: 9.99, fcfa: 5850 },
    priceAnnual: { usd: 7.49, fcfa: 4388 },
    description: "Pour studios & entreprises",
    popular: false,
    cta: "Choisir Business",
    features: [
      { label: "Tout Pro inclus", included: true },
      { label: "Boutique e-commerce ∞ (2% frais)", included: true },
      { label: "Heatmap + Équipe multi-accès", included: true },
      { label: "API Access + Webhooks", included: true },
      { label: "Tous les Pixels (Meta, TikTok)", included: true },
      { label: "Stockage illimité", included: true },
    ],
  },
];

const Pricing = () => {
  const [annual, setAnnual] = useState(false);
  const [currency, setCurrency] = useState<"usd" | "fcfa">("fcfa");
  const [showAuth, setShowAuth] = useState(false);
  const { waitForAuth } = useAuth();
  const navigate = useNavigate();

  const handleSelectPlan = () => {
    setShowAuth(true);
  };

  const handleAuthSuccess = async () => {
    const authedUser = await waitForAuth();
    if (authedUser) {
      navigate("/dashboard/abonnement");
    }
  };

  return (
    <>
      <section
        id="pricing"
        className="px-gutter-lg lg:px-gutter-xl py-section lg:py-16 bg-light-surface-container-low dark:bg-dark-surface-container-lowest border-y border-light-outline-variant/60 dark:border-dark-outline-variant"
      >
        <div id="tarifs" className="max-w-6xl mx-auto flex flex-col gap-gutter-xl">
          <div className="text-center flex flex-col items-center gap-gutter-sm">
            <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary uppercase">
              Tarifs transparents
            </span>
            <h2 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
              Commencez gratuitement, évoluez sans limite.
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-lg">
              Des tarifs pensés pour l&apos;Afrique et le monde entier, avec paiement Mobile Money &amp; carte bancaire.
            </p>
          </div>

          {/* Toggles */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-gutter-md">
            <div className="p-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-1">
              <button
                type="button"
                onClick={() => setAnnual(false)}
                className={`px-5 py-2 rounded-full font-label text-label-sm transition-colors duration-state-change ${
                  !annual
                    ? "bg-obsidian dark:bg-dark-primary text-on-obsidian dark:text-dark-on-primary"
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                }`}
              >
                Mensuel
              </button>
              <button
                type="button"
                onClick={() => setAnnual(true)}
                className={`px-5 py-2 rounded-full font-label text-label-sm transition-colors duration-state-change flex items-center gap-1.5 ${
                  annual
                    ? "bg-obsidian dark:bg-dark-primary text-on-obsidian dark:text-dark-on-primary"
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                }`}
              >
                Annuel
                <span className="px-2 py-0.5 rounded-full bg-amber-soft text-on-amber-accent font-mono text-[10px]">
                  -25%
                </span>
              </button>
            </div>

            <div className="p-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-1">
              {(["fcfa", "usd"] as const).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => setCurrency(cur)}
                  className={`px-4 py-2 rounded-full font-mono text-mono-sm uppercase transition-colors duration-state-change ${
                    currency === cur
                      ? "bg-light-primary text-light-on-primary"
                      : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  }`}
                >
                  {cur === "fcfa" ? "FCFA" : "USD ($)"}
                </button>
              ))}
            </div>
          </div>

          {/* 4-Plan Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            {plans.map((plan) => {
              const price = annual ? plan.priceAnnual : plan.price;
              const displayPrice = currency === "fcfa" ? price.fcfa : price.usd;
              const suffix = currency === "fcfa" ? "FCFA" : "$";
              const Icon = plan.icon;
              const isObsidian = plan.popular;

              return (
                <div
                  key={plan.id}
                  className={`p-gutter-xl rounded-xl flex flex-col justify-between gap-gutter-xl ${
                    isObsidian
                      ? "bg-obsidian text-on-obsidian border border-dark-outline-variant shadow-xl"
                      : "bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                  }`}
                >
                  <div className="flex flex-col gap-gutter-md">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Icon
                          className={`w-5 h-5 ${
                            isObsidian
                              ? "text-amber-accent"
                              : "text-light-primary dark:text-dark-primary"
                          }`}
                        />
                        <h3
                          className={`font-headline text-headline-md ${
                            isObsidian
                              ? "text-on-obsidian"
                              : "text-light-on-surface dark:text-dark-on-surface"
                          }`}
                        >
                          {plan.name}
                        </h3>
                      </div>
                      {isObsidian && (
                        <span className="px-gutter-sm py-gutter-xs rounded-full bg-amber-accent text-on-amber-accent font-mono text-[11px] uppercase">
                          Populaire
                        </span>
                      )}
                    </div>

                    <p
                      className={`font-body text-body-sm ${
                        isObsidian
                          ? "text-obsidian-muted"
                          : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                      }`}
                    >
                      {plan.description}
                    </p>

                    <div className="pt-1">
                      <p
                        className={`font-headline text-headline-lg tabular-nums ${
                          isObsidian
                            ? "text-on-obsidian"
                            : "text-light-on-surface dark:text-dark-on-surface"
                        }`}
                      >
                        {displayPrice === 0
                          ? "0 FCFA"
                          : currency === "fcfa"
                            ? `${displayPrice.toLocaleString()} ${suffix}`
                            : `${suffix}${displayPrice}`}
                        <span
                          className={`font-body text-body-sm ml-1 ${
                            isObsidian
                              ? "text-obsidian-muted"
                              : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                          }`}
                        >
                          / mois
                        </span>
                      </p>
                      {annual && displayPrice > 0 && (
                        <p className="font-mono text-[11px] text-obsidian-muted mt-0.5">
                          Facturé annuellement (-25%)
                        </p>
                      )}
                    </div>

                    <ul className="flex flex-col gap-gutter-sm pt-gutter-sm">
                      {plan.features.map((feat) => (
                        <li key={feat.label} className="flex items-start gap-gutter-sm">
                          {feat.included ? (
                            <Check
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                isObsidian ? "text-success-soft" : "text-success"
                              }`}
                            />
                          ) : (
                            <X className="w-4 h-4 shrink-0 mt-0.5 text-light-outline opacity-50" />
                          )}
                          <span
                            className={`font-body text-body-sm ${
                              feat.included
                                ? isObsidian
                                  ? "text-on-obsidian"
                                  : "text-light-on-surface dark:text-dark-on-surface"
                                : "text-light-on-surface-variant/50 line-through"
                            }`}
                          >
                            {feat.label}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={handleSelectPlan}
                    className={`w-full py-gutter-md rounded-full font-label text-label-lg text-center transition-colors duration-state-change ${
                      isObsidian
                        ? "bg-light-primary hover:bg-light-primary-container text-light-on-primary"
                        : "bg-light-surface-container-low dark:bg-dark-surface-container hover:bg-light-surface-container text-light-on-surface dark:text-dark-on-surface"
                    }`}
                  >
                    {plan.cta}
                  </button>
                </div>
              );
            })}
          </div>

          <p className="text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Pas de carte bancaire requise pour le plan gratuit · Annulez à tout moment · Support en français
          </p>
        </div>
      </section>

      {showAuth && (
        <AuthModal
          defaultMode="signup"
          onClose={() => setShowAuth(false)}
          onSuccess={handleAuthSuccess}
        />
      )}
    </>
  );
};

export default Pricing;
