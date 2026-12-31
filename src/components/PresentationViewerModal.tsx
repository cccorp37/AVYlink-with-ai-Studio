import { useState, useEffect } from "react";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Layers,
  Globe,
  Smartphone,
  Sparkles,
  Palette,
  ShoppingBag,
  BarChart3,
  ShieldCheck,
  Crown,
  Star,
  Rocket,
  Music,
  Briefcase,
} from "lucide-react";

export const AVYLINK_PRESENTATION_PDF_URL =
  "/assets/aistudio/AVYLINK_Digital_Identity_Hub_eb7fa42f.pdf";

export const AVYLINK_FULL_DOC_PDF_URL =
  "/assets/aistudio/Pr_sentation_AvyLink_Compl_te__1__d26e51ef.pdf";

interface SlideItem {
  number: number;
  title: string;
  subtitle: string;
  highlights: string[];
  accent: string;
  Icon: typeof Sparkles;
}

const PRESENTATION_SLIDES: SlideItem[] = [
  {
    number: 1,
    title: "Votre Identité Digitale en Un Seul Lien",
    subtitle:
      "AvyLink — L'outil ultime pour centraliser, personnaliser et monétiser votre présence en ligne.",
    highlights: [
      "Centralisez réseaux sociaux, liens, médias, boutique et contact",
      "Conçu pour les créateurs, entrepreneurs et marques en Afrique",
      "Accessible sur web et mobile sans compétence technique",
    ],
    accent: "from-sky-500 to-blue-600",
    Icon: Sparkles,
  },
  {
    number: 2,
    title: "Fini l'éparpillement numérique",
    subtitle:
      "Avec plus de 600 millions de smartphones en Afrique, vos clients sont partout — votre présence ne devrait pas l'être.",
    highlights: [
      "Avant : des liens dispersés entre Instagram, WhatsApp et des sites lents",
      "Aujourd'hui : une seule adresse web claire, professionnelle et complète",
      "Un accès instantané à tout votre univers depuis n'importe quel téléphone",
    ],
    accent: "from-indigo-500 to-sky-500",
    Icon: Globe,
  },
  {
    number: 3,
    title: "Bien plus qu'un simple lien",
    subtitle:
      "Une application web et mobile innovante pour bâtir une vitrine numérique ultra-personnalisable.",
    highlights: [
      "Mini-site web complet & Portfolio interactif",
      "Carte de visite numérique (vCard & QR Code)",
      "Boutique e-commerce intégrée prête à encaisser",
    ],
    accent: "from-blue-600 to-cyan-500",
    Icon: Layers,
  },
  {
    number: 4,
    title: "En ligne en moins de 5 minutes",
    subtitle: "Une interface pensée pour la simplicité et l'efficacité.",
    highlights: [
      "1. Créer : inscrivez-vous et réservez votre lien unique (avylink.app/u/votre-nom)",
      "2. Personnaliser : ajoutez liens, bio, blocs, images et modèles pro",
      "3. Partager : copiez votre lien ou diffusez votre QR Code partout",
    ],
    accent: "from-sky-500 to-emerald-500",
    Icon: Rocket,
  },
  {
    number: 5,
    title: "Centralisation Totale",
    subtitle: "Regroupez tout votre univers au même endroit.",
    highlights: [
      "Réseaux & Contacts : icônes sociales, groupes de liens avec miniatures-icônes",
      "Multimédia intégré : vidéos YouTube/TikTok, lecteurs Spotify/Apple Music, podcasts",
      "Documents & Services : formulaires de contact, FAQ accordéon, témoignages, WhatsApp",
    ],
    accent: "from-cyan-500 to-blue-600",
    Icon: Smartphone,
  },
  {
    number: 6,
    title: "Personnalisation Absolue",
    subtitle:
      "Une page qui reflète fidèlement votre charte graphique et votre identité.",
    highlights: [
      "Large catalogue de thèmes prédéfinis et palettes de couleur dynamiques",
      "Arrière-plans unis, dégradés, textures et images HD",
      "Polices Google Fonts, styles de boutons et cartes ajustables",
    ],
    accent: "from-violet-500 to-fuchsia-500",
    Icon: Palette,
  },
  {
    number: 7,
    title: "Monétisation & E-commerce Intégrés",
    subtitle:
      "Transformez votre audience en revenus directement depuis votre page.",
    highlights: [
      "Vente directe : produits digitaux, formations, services et rendez-vous",
      "Soutien & Dons : bouton Pourboire Mobile Money intégré",
      "Paiements locaux via MeSomb (MTN MoMo, Orange Money, Airtel Money) & portefeuille intégré",
    ],
    accent: "from-emerald-500 to-teal-600",
    Icon: ShoppingBag,
  },
  {
    number: 8,
    title: "Intelligence & Analytics Avancés",
    subtitle: "Prenez des décisions basées sur des données précises.",
    highlights: [
      "Tableau de bord en temps réel : vues, visiteurs uniques, clics et CTR",
      "Données comportementales : Heatmap des clics & Tests A/B",
      "Pixels & Retargeting : Google Analytics, Meta/Facebook Pixel, TikTok Pixel",
    ],
    accent: "from-slate-700 to-blue-700",
    Icon: BarChart3,
  },
  {
    number: 9,
    title: "Conçu pour l'Afrique, Bâti pour le Monde",
    subtitle:
      "Une technologie légère et rapide adaptée aux réalités des marchés émergents.",
    highlights: [
      "Ultra-rapide : optimisée pour les connexions 3G et 4G",
      "Mobile-First & installable en Mini-App (PWA) sur Android et iOS",
      "Interface bilingue Français / Anglais avec bascule instantanée",
    ],
    accent: "from-blue-600 to-emerald-500",
    Icon: Globe,
  },
  {
    number: 10,
    title: "Domaines d'Action : Créateurs & Artistes",
    subtitle: "Donnez de l'écho à votre voix et centralisez votre communauté.",
    highlights: [
      "Musiciens & Artistes : Spotify, Apple Music, SoundCloud, clips et billetterie",
      "Influenceurs & Vloggeurs : dernières vidéos YouTube, collaborations et affiliation",
      "Supports visuels & compte à rebours pour chaque lancement",
    ],
    accent: "from-rose-500 to-orange-500",
    Icon: Music,
  },
  {
    number: 11,
    title: "Domaines d'Action : Entrepreneurs & E-commerce",
    subtitle:
      "Une vitrine commerciale puissante qui remplace un site web lourd et coûteux.",
    highlights: [
      "Consultants & Freelances : services, tarifs, avis clients et prise de rendez-vous",
      "Commerçants & Boutiques : catalogue en ligne, contact WhatsApp Business direct",
      "Encaissement direct et suivi des commandes dans votre espace",
    ],
    accent: "from-amber-500 to-orange-600",
    Icon: Briefcase,
  },
  {
    number: 12,
    title: "Sécurité, SEO et Marque Blanche",
    subtitle:
      "Des outils de niveau entreprise pour asseoir votre crédibilité.",
    highlights: [
      "Domaine personnalisé (votre-domaine.com) avec DNS CNAME & SSL automatique",
      "Optimisation SEO : meta-tags, Open Graph et partages sociaux soignés",
      "Authentification sécurisée Google & E-mail vérifié + Badge Certifié",
    ],
    accent: "from-blue-700 to-indigo-700",
    Icon: ShieldCheck,
  },
  {
    number: 13,
    title: "Un Modèle Freemium Évolutif",
    subtitle: "Des prix pensés pour l'Afrique, évoluant à votre rythme.",
    highlights: [
      "Gratuit (0 FCFA) : pour découvrir AvyLink et lancer sa première page",
      "Starter (1 750 FCFA/mois) : 25 liens, 3 pages, sans logo AvyLink",
      "AvyLink Pro (2 900 FCFA/mois) & Business (5 850 FCFA/mois) : boutique, domaine, API, équipe",
    ],
    accent: "from-sky-600 to-indigo-600",
    Icon: Crown,
  },
  {
    number: 14,
    title: "Ils Nous Font Confiance",
    subtitle:
      "Plébiscité par les créateurs, entrepreneurs et professionnels africains.",
    highlights: [
      "Note moyenne de 4,9 / 5 sur plus de 2 800 retours créateurs",
      "91% d'avis 5 étoiles pour la simplicité et le design mobile",
      "Des pages qui inspirent confiance dès le premier clic",
    ],
    accent: "from-amber-500 to-rose-500",
    Icon: Star,
  },
  {
    number: 15,
    title: "Votre succès n'attend qu'un clic",
    subtitle:
      "Ne laissez plus vos clients se perdre sur internet. Centralisez, brillez et monétisez.",
    highlights: [
      "Créez votre page gratuitement dès aujourd'hui sur avylink.app",
      "Installez AvyLink sur votre téléphone comme mini-application",
      "Partagez un lien unique qui grandit avec votre activité",
    ],
    accent: "from-sky-500 via-blue-600 to-fuchsia-600",
    Icon: Rocket,
  },
];

interface Props {
  open: boolean;
  onClose: () => void;
  initialMode?: "slides" | "pdf";
}

export default function PresentationViewerModal({
  open,
  onClose,
  initialMode = "slides",
}: Props) {
  const [mode, setMode] = useState<"slides" | "pdf">(initialMode);
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setSlideIdx(0);
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (mode === "slides") {
        if (e.key === "ArrowRight") {
          setSlideIdx((i) => Math.min(PRESENTATION_SLIDES.length - 1, i + 1));
        } else if (e.key === "ArrowLeft") {
          setSlideIdx((i) => Math.max(0, i - 1));
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, mode, onClose]);

  if (!open) return null;

  const slide = PRESENTATION_SLIDES[slideIdx];
  const SlideIcon = slide.Icon;

  return (
    <div
      className="fixed inset-0 z-50 bg-obsidian/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Présentation AvyLink"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-light-outline-variant/70 dark:border-dark-outline-variant flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-headline text-sm sm:text-base font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
              Présentation officielle AvyLink
            </h2>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              Votre identité digitale en un seul lien — 15 diapositives
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:inline-flex p-0.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/60">
              <button
                type="button"
                onClick={() => setMode("slides")}
                className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                  mode === "slides"
                    ? "bg-light-primary text-light-on-primary"
                    : "text-light-on-surface-variant hover:text-light-on-surface"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Diaporama
              </button>
              <button
                type="button"
                onClick={() => setMode("pdf")}
                className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                  mode === "pdf"
                    ? "bg-light-primary text-light-on-primary"
                    : "text-light-on-surface-variant hover:text-light-on-surface"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                PDF Original
              </button>
            </div>
            <a
              href={AVYLINK_PRESENTATION_PDF_URL}
              download="Presentation-AvyLink.pdf"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low hover:border-light-primary text-light-on-surface dark:text-dark-on-surface text-xs font-medium transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Télécharger</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer la présentation"
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low text-light-on-surface-variant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile mode switch */}
        <div className="sm:hidden px-4 py-2 border-b border-light-outline-variant/50 flex gap-2 bg-light-surface-container-low/50">
          <button
            type="button"
            onClick={() => setMode("slides")}
            className={`flex-1 py-1.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 ${
              mode === "slides"
                ? "bg-light-primary text-light-on-primary"
                : "bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Diaporama (15)
          </button>
          <button
            type="button"
            onClick={() => setMode("pdf")}
            className={`flex-1 py-1.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 ${
              mode === "pdf"
                ? "bg-light-primary text-light-on-primary"
                : "bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Document PDF
          </button>
        </div>

        {/* Body */}
        {mode === "slides" ? (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-5">
            <div
              className={`rounded-2xl bg-gradient-to-br ${slide.accent} text-white p-6 sm:p-10 shadow-lg flex flex-col justify-between min-h-[300px] sm:min-h-[360px]`}
            >
              <div className="flex items-start justify-between gap-4">
                <span className="font-mono text-xs uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-xs">
                  Slide {slide.number} / {PRESENTATION_SLIDES.length}
                </span>
                <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
                  <SlideIcon className="w-6 h-6 text-white" />
                </div>
              </div>

              <div className="space-y-3 my-6">
                <h3 className="font-display text-2xl sm:text-4xl font-semibold leading-tight">
                  {slide.title}
                </h3>
                <p className="text-sm sm:text-base text-white/90 max-w-2xl leading-relaxed">
                  {slide.subtitle}
                </p>
              </div>

              <ul className="space-y-2">
                {slide.highlights.map((pt, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-white/95 bg-white/10 rounded-xl px-3.5 py-2.5 backdrop-blur-xs"
                  >
                    <span className="w-5 h-5 rounded-full bg-white/25 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Slide dots + Controls */}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={slideIdx === 0}
                onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary text-xs font-medium disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                Précédent
              </button>

              <div className="hidden md:flex items-center gap-1.5 overflow-x-auto max-w-md py-1">
                {PRESENTATION_SLIDES.map((s, idx) => (
                  <button
                    key={s.number}
                    type="button"
                    aria-label={`Aller à la diapositive ${s.number}`}
                    onClick={() => setSlideIdx(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === slideIdx
                        ? "w-6 bg-light-primary"
                        : "w-2 bg-light-outline-variant hover:bg-light-primary/60"
                    }`}
                  />
                ))}
              </div>
              <span className="md:hidden font-mono text-xs text-light-on-surface-variant">
                {slideIdx + 1} / {PRESENTATION_SLIDES.length}
              </span>

              <button
                type="button"
                disabled={slideIdx === PRESENTATION_SLIDES.length - 1}
                onClick={() =>
                  setSlideIdx((i) =>
                    Math.min(PRESENTATION_SLIDES.length - 1, i + 1),
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs font-medium disabled:opacity-40 transition-colors"
              >
                Suivant
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-[420px] sm:min-h-[560px]">
            <iframe
              src={AVYLINK_PRESENTATION_PDF_URL}
              title="Présentation AvyLink PDF"
              className="w-full flex-1 bg-light-surface-container-low border-0"
            />
            <div className="px-4 py-2.5 border-t border-light-outline-variant/60 bg-light-surface-container-low flex flex-wrap items-center justify-between gap-2 text-xs text-light-on-surface-variant">
              <span>
                Si le PDF ne s&apos;affiche pas sur votre navigateur mobile, utilisez le mode Diaporama ou téléchargez-le.
              </span>
              <a
                href={AVYLINK_PRESENTATION_PDF_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-light-primary hover:underline"
              >
                Ouvrir le fichier PDF <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
