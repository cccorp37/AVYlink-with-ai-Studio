import { ArrowRight, Sparkles } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthModal from "@/components/AuthModal";
import { useAuth } from "@/hooks/useAuth";

const CTA = () => {
  const [showAuth, setShowAuth] = useState(false);
  const { waitForAuth } = useAuth();
  const navigate = useNavigate();

  const handleAuthSuccess = async () => {
    const authedUser = await waitForAuth();
    if (authedUser) {
      navigate("/dashboard");
    }
  };

  return (
    <>
      <section className="px-gutter-lg lg:px-gutter-xl pb-section lg:pb-16">
        <div className="max-w-6xl mx-auto rounded-xl bg-obsidian text-on-obsidian p-8 lg:p-14 border border-dark-outline-variant text-center flex flex-col items-center gap-gutter-lg">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-dark-surface-container-low text-dark-primary font-mono text-mono-sm uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Rejoins +10 000 créateurs</span>
          </div>

          <h2 className="font-display text-display-lg-mobile lg:text-[52px] lg:leading-[56px] text-on-obsidian max-w-2xl">
            Votre univers mérite une belle vitrine éditoriale.
          </h2>

          <p className="font-body text-body-md text-obsidian-muted max-w-lg">
            Créez votre page AvyLink gratuitement en 2 minutes. Aucune carte bancaire requise.
          </p>

          <div className="flex flex-col sm:flex-row gap-gutter-md justify-center pt-gutter-xs">
            <button
              type="button"
              onClick={() => setShowAuth(true)}
              className="inline-flex items-center justify-center gap-2 px-gutter-xl py-gutter-md rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary font-label text-label-lg transition-colors duration-state-change"
            >
              <span>Créer ma page maintenant</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="#pricing"
              className="inline-flex items-center justify-center px-gutter-xl py-gutter-md rounded-full border border-dark-outline-variant bg-dark-surface-container-low text-on-obsidian font-label text-label-lg hover:border-dark-primary transition-colors duration-state-change"
            >
              Voir les tarifs
            </a>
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

export default CTA;
