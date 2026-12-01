import { Star } from "lucide-react";

const reviews = [
  {
    quote:
      "« J'ai remplacé trois outils différents par une seule page AvyLink. Mes ventes de kits Figma ont doublé dès le premier mois. »",
    author: "Amina D. · Directrice artistique",
  },
  {
    quote:
      "« L'interface est d'une clarté rare. On retrouve enfin une vraie hiérarchie éditoriale plutôt qu'une pile de boutons identiques. »",
    author: "Lucas M. · Consultant produit",
  },
  {
    quote:
      "« Le tableau de bord mobile me permet de modifier mes liens et suivre mes pourboires en trente secondes. »",
    author: "Sarah K. · Créatrice vidéo",
  },
  {
    quote:
      "« Mes clients paient directement par Wave et Orange Money sans quitter ma page portfolio. Simple et immédiat. »",
    author: "Kwame M. · Photographe",
  },
  {
    quote:
      "« En 10 minutes ma boutique digitale était prête. Le mode sombre et les thèmes éditoriaux changent tout. »",
    author: "Marie-Claire K. · Coach bien-être",
  },
  {
    quote:
      "« Les statistiques et la heatmap m'ont montré exactement quels liens convertissent le mieux depuis Instagram. »",
    author: "Ibrahim T. · Beatmaker",
  },
];

const Reviews = () => {
  return (
    <section id="reviews" className="px-gutter-lg lg:px-gutter-xl py-section lg:py-16">
      <div className="max-w-6xl mx-auto flex flex-col gap-gutter-xl">
        <div className="flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary uppercase">
              Avis vérifiés
            </span>
            <h2 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
              Adopté par des créateurs et studios indépendants.
            </h2>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center gap-0.5">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-3.5 h-3.5 fill-amber-accent text-amber-accent" />
              ))}
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
              4.9/5 · +10 000 créateurs
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
          {reviews.map((rev) => (
            <blockquote
              key={rev.author}
              className="p-gutter-lg rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-md"
            >
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                {rev.quote}
              </p>
              <footer className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {rev.author}
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Reviews;
