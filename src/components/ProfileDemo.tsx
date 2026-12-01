import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthModal from "@/components/AuthModal";
import { useAuth } from "@/hooks/useAuth";

const templates = [
  {
    id: "creatif",
    category: "Créatif",
    eyebrow: "Éditorial",
    title: "Studio Minimal",
    desc: "Idéal pour designers & photographes",
    cardClass: "bg-obsidian text-on-obsidian",
    eyebrowClass: "text-obsidian-muted",
    titleClass: "text-on-obsidian font-display",
  },
  {
    id: "boutique",
    category: "Boutique",
    eyebrow: "Conversion",
    title: "Boutique Pro",
    desc: "Idéal pour créateurs de produits",
    cardClass: "bg-cobalt-soft text-light-on-surface",
    eyebrowClass: "text-light-primary",
    titleClass: "text-light-on-surface font-headline",
  },
  {
    id: "coach",
    category: "Coach",
    eyebrow: "Rendez-vous",
    title: "Coach & Mentor",
    desc: "Idéal pour consultants & formateurs",
    cardClass: "bg-amber-soft text-on-amber-accent",
    eyebrowClass: "text-on-amber-accent",
    titleClass: "text-on-amber-accent font-headline",
  },
];

const steps = [
  { step: "01", title: "Créez votre compte", desc: "Email ou Google — en 30 secondes." },
  { step: "02", title: "Assemblez vos blocs", desc: "Liens, boutique, formulaires et médias." },
  { step: "03", title: "Partagez votre lien", desc: "avylink.app/votre-nom sur vos bios." },
  { step: "04", title: "Encaissez & analysez", desc: "Ventes Mobile Money et statistiques live." },
];

const categories = ["Tous", "Créatif", "Boutique", "Coach"] as const;

const ProfileDemo = () => {
  const [filter, setFilter] = useState<(typeof categories)[number]>("Tous");
  const [showAuth, setShowAuth] = useState(false);
  const { waitForAuth } = useAuth();
  const navigate = useNavigate();

  const visibleTemplates =
    filter === "Tous" ? templates : templates.filter((t) => t.category === filter);

  const handleAuthSuccess = async () => {
    const authedUser = await waitForAuth();
    if (authedUser) {
      navigate("/dashboard/modeles");
    }
  };

  return (
    <>
      <section id="demo" className="px-gutter-lg lg:px-gutter-xl py-section lg:py-16">
        <div className="max-w-6xl mx-auto flex flex-col gap-gutter-xl">
          <div className="flex flex-wrap items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary uppercase">
                Modèles prêts à publier
              </span>
              <h2 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
                Un design adapté à chaque métier.
              </h2>
            </div>

            <div className="flex items-center gap-gutter-sm flex-wrap">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`px-gutter-lg py-gutter-sm rounded-full font-label text-label-sm transition-colors duration-state-change ${
                    filter === cat
                      ? "bg-obsidian dark:bg-dark-primary text-on-obsidian dark:text-dark-on-primary"
                      : "bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
            {visibleTemplates.map((tpl) => (
              <div
                key={tpl.id}
                className="p-gutter-lg rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md"
              >
                <div className={`h-44 rounded-lg p-gutter-lg flex flex-col justify-between ${tpl.cardClass}`}>
                  <span className={`font-mono text-mono-sm uppercase ${tpl.eyebrowClass}`}>
                    {tpl.eyebrow}
                  </span>
                  <p className={`text-headline-lg ${tpl.titleClass}`}>{tpl.title}</p>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {tpl.desc}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAuth(true)}
                    className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline shrink-0"
                  >
                    Aperçu
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* 4-Step Compact Process Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md pt-gutter-md">
            {steps.map((s) => (
              <div
                key={s.step}
                className="p-gutter-lg rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant flex flex-col gap-gutter-xs"
              >
                <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary">
                  {s.step}
                </span>
                <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {s.title}
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {s.desc}
                </p>
              </div>
            ))}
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
    </>
  );
};

export default ProfileDemo;
