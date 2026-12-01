import {
  LayoutGrid,
  Store,
  BarChart3,
  Palette,
  Globe,
  Plug,
  Smartphone,
  Share2,
  Zap,
} from "lucide-react";

const features = [
  {
    icon: LayoutGrid,
    iconStyle: "bg-cobalt-soft text-light-primary",
    title: "Blocs éditoriaux modulaires",
    description:
      "Assemblez vidéos, galeries, formulaires de contact, boutons WhatsApp et liens sociaux dans une grille claire.",
  },
  {
    icon: Store,
    iconStyle: "bg-amber-soft text-on-amber-accent",
    title: "Boutique & Pourboires intégrés",
    description:
      "Vendez vos ebooks, presets, séances de coaching ou recevez des pourboires via Mobile Money directement depuis votre page.",
  },
  {
    icon: BarChart3,
    iconStyle: "bg-success-soft text-success",
    title: "Analytics & Heatmap",
    description:
      "Mesurez les vues, les taux de conversion par bloc et identifiez les zones les plus cliquées sur mobile et desktop.",
  },
  {
    icon: Palette,
    iconStyle: "bg-rose-soft text-rose-accent",
    title: "Modèles & Identité sur-mesure",
    description:
      "Choisissez votre typographie, la forme de vos boutons, vos couleurs et votre mise en page en un clic.",
  },
  {
    icon: Globe,
    iconStyle: "bg-light-surface-container-low text-light-on-surface dark:bg-dark-surface-container-low dark:text-dark-on-surface",
    title: "Domaine personnalisé",
    description:
      "Connectez votre propre nom de domaine avec certificat SSL automatique et masquez la signature AvyLink.",
  },
  {
    icon: Plug,
    iconStyle: "bg-cobalt-soft text-light-primary",
    title: "Équipe, API & Intégrations",
    description:
      "Collaborez à plusieurs sur vos pages, connectez vos pixels Meta/TikTok et automatisez vos flux via webhooks.",
  },
];

const Features = () => {
  return (
    <section
      id="features"
      className="px-gutter-lg lg:px-gutter-xl py-section lg:py-16 bg-light-surface-container-low dark:bg-dark-surface-container-lowest border-y border-light-outline-variant/60 dark:border-dark-outline-variant"
    >
      <div id="fonctionnalites" className="max-w-6xl mx-auto flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm max-w-2xl">
          <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary uppercase">
            Tout-en-un
          </span>
          <h2 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            Conçu pour les créateurs exigeants, pas pour les listes de liens génériques.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <article
                key={feat.title}
                className="p-gutter-xl rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant flex flex-col gap-gutter-md"
              >
                <div
                  className={`w-11 h-11 rounded-lg flex items-center justify-center ${feat.iconStyle}`}
                >
                  <Icon className="w-[22px] h-[22px]" />
                </div>
                <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {feat.title}
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {feat.description}
                </p>
              </article>
            );
          })}
        </div>

        {/* Africa & Mobile-First Obsidian Showcase Banner */}
        <div className="rounded-xl bg-obsidian text-on-obsidian p-gutter-xl lg:p-10 border border-dark-outline-variant flex flex-col md:flex-row items-start md:items-center gap-gutter-xl">
          <div className="flex-1 flex flex-col gap-gutter-md">
            <div className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-dark-surface-container-low text-dark-primary font-mono text-mono-sm uppercase">
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile-First · PWA</span>
            </div>
            <h3 className="font-display text-display-lg-mobile lg:text-display-lg text-on-obsidian">
              Conçu pour l&apos;Afrique, optimisé pour la 3G/4G.
            </h3>
            <p className="font-body text-body-md text-obsidian-muted max-w-lg">
              Pages ultra-légères, encaissements Wave / Orange Money / MTN MoMo intégrés et interface disponible en français et en anglais.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                "Côte d'Ivoire",
                "Sénégal",
                "Cameroun",
                "Bénin",
                "Mali",
                "France",
              ].map((country) => (
                <span
                  key={country}
                  className="px-3 py-1 rounded-full bg-dark-surface-container-low border border-dark-outline-variant font-mono text-mono-sm text-obsidian-muted"
                >
                  {country}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md w-full md:w-auto shrink-0">
            {[
              { icon: Share2, label: "Partage facile", value: "1 lien = tout" },
              { icon: BarChart3, label: "Analytics", value: "Temps réel" },
              { icon: Zap, label: "Vitesse", value: "< 1 seconde" },
              { icon: Globe, label: "Paiements", value: "FCFA & EUR/USD" },
            ].map((item) => (
              <div
                key={item.label}
                className="p-gutter-lg rounded-lg bg-dark-surface-container-low border border-dark-outline-variant flex flex-col gap-1"
              >
                <item.icon className="w-5 h-5 text-dark-primary mb-1" />
                <span className="font-title text-title-md text-on-obsidian">{item.value}</span>
                <span className="font-mono text-mono-sm text-obsidian-muted">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Features;
