import { useState } from "react";
import {
  BookOpen,
  Rocket,
  Link2,
  Palette,
  BarChart3,
  ShoppingBag,
  Users,
  Sparkles,
  Search,
  ChevronRight,
  PlayCircle,
  Lightbulb,
  ShieldCheck,
  CreditCard,
  Layers,
  MessageSquare,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useNavigate } from "react-router-dom";

interface Tutorial {
  icon: typeof Rocket;
  title: string;
  duration: string;
  category: string;
  steps: string[];
}

const TUTORIALS: Tutorial[] = [
  {
    icon: Rocket,
    category: "Démarrage",
    duration: "2 min",
    title: "Créer ma première page AvyLink",
    steps: [
      "Va dans « Ma Page » depuis le menu du Studio.",
      "Renseigne ton nom affiché, ta bio et choisis un nom d'utilisateur (ton URL : avylink.app/u/ton-nom).",
      "Importe un avatar et une bannière (1200×400 recommandé).",
      "Clique sur « Voir » en haut à droite pour vérifier le rendu public.",
    ],
  },
  {
    icon: Link2,
    category: "Liens",
    duration: "1 min",
    title: "Ajouter et organiser mes liens",
    steps: [
      "Ouvre l'onglet « Liens & Blocs » dans le Studio.",
      "Clique sur « Ajouter », colle l'URL — l'icône est détectée automatiquement (YouTube, Spotify, TikTok…).",
      "Réorganise tes liens et blocs en un clic.",
      "Active/désactive un lien avec le bouton interrupteur sans le supprimer.",
    ],
  },
  {
    icon: Palette,
    category: "Design",
    duration: "3 min",
    title: "Personnaliser l'apparence de ma page",
    steps: [
      "Va dans « Apparence » pour choisir un thème, une police et une couleur principale.",
      "Utilise « Modèles » pour partir d'un design prêt à l'emploi.",
      "Active le badge Vérifié depuis « Ma Page » (offert sur les plans payants).",
      "Désactive « Fait avec AvyLink » depuis « Ma Page » > Pied de page (plans payants).",
    ],
  },
  {
    icon: Layers,
    category: "Multi-pages",
    duration: "2 min",
    title: "Créer plusieurs pages (mode multipage)",
    steps: [
      "Clique sur le sélecteur de page en haut de la sidebar (ou sur la pastille en mobile).",
      "Appuie sur « Créer une nouvelle page » (Starter = 3 pages, Premium = illimité).",
      "Pour dupliquer : survole une page → icône copie → choisis « Copier le design » ou « Copier tout ».",
      "Bascule entre tes pages à tout moment depuis le sélecteur.",
    ],
  },
  {
    icon: ShoppingBag,
    category: "Boutique",
    duration: "4 min",
    title: "Vendre sur ma page (boutique intégrée)",
    steps: [
      "Ouvre « Boutique » et ajoute tes produits (prix en FCFA, photos, description).",
      "Active le paiement MeSomb (Mobile Money) depuis « Portefeuille ».",
      "Les acheteurs paient directement sur ta page, tu reçois les fonds dans ton portefeuille AvyLink.",
      "Retire tes gains via Mobile Money depuis « Portefeuille ».",
    ],
  },
  {
    icon: BarChart3,
    category: "Stats",
    duration: "1 min",
    title: "Comprendre mes analytics",
    steps: [
      "« Analytics » affiche tes vues, clics, taux de conversion et liens les plus cliqués.",
      "« Heatmap & A/B » te montre où les visiteurs cliquent le plus.",
      "Connecte Google Analytics / Meta Pixel depuis « Intégrations » pour aller plus loin.",
    ],
  },
  {
    icon: Users,
    category: "Équipe",
    duration: "2 min",
    title: "Collaborer en équipe (multi-utilisateurs)",
    steps: [
      "Va dans « Équipe » et invite par email (rôles : Admin, Éditeur, Lecteur).",
      "Les Éditeurs peuvent modifier les liens et le contenu mais pas la facturation.",
      "Retire un membre à tout moment depuis la liste.",
    ],
  },
  {
    icon: CreditCard,
    category: "Abonnement",
    duration: "1 min",
    title: "Changer ou améliorer mon abonnement",
    steps: [
      "Ouvre « Abonnement » dans le menu.",
      "Compare Gratuit / Starter / Premium / Business.",
      "Paie directement en Mobile Money (Orange Money / MTN MoMo via MeSomb).",
      "Tu peux changer de plan à tout moment.",
    ],
  },
  {
    icon: ShieldCheck,
    category: "Sécurité",
    duration: "1 min",
    title: "Sécuriser mon compte",
    steps: [
      "Active la connexion via Google pour éviter d'utiliser un mot de passe.",
      "Utilise un mot de passe unique et long (12 caractères minimum).",
      "Ne partage jamais tes accès — les Éditeurs en équipe sont une meilleure solution.",
    ],
  },
];

const TIPS = [
  "Mets ton lien le plus important en premier — c'est lui qui reçoit le plus de clics.",
  "Une bonne bannière de 1200×400 augmente le taux de conversion de 30%.",
  "Active le badge Vérifié pour gagner la confiance instantanée de tes visiteurs.",
  "Réponds aux messages de support sous 24h pour booster ta réputation.",
  "Partage ta page AvyLink en bio Instagram/TikTok — c'est fait pour ça.",
  "Crée plusieurs pages (mode multipage) pour séparer tes projets perso et pro.",
];

export default function DashboardHelp() {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const filtered = TUTORIALS.filter(
    (t) =>
      t.title.toLowerCase().includes(query.toLowerCase()) ||
      t.category.toLowerCase().includes(query.toLowerCase()) ||
      t.steps.some((s) => s.toLowerCase().includes(query.toLowerCase())),
  );

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-6 pb-20 md:pb-8">
      {/* Hero */}
      <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 md:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-3xl text-light-on-surface dark:text-dark-on-surface leading-tight">
              Centre d&apos;aide AvyLink
            </h1>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Tutoriels, astuces et bonnes pratiques pour aller plus loin.
            </p>
          </div>
        </div>
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-light-on-surface-variant" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un tutoriel (ex: liens, badge, boutique...)"
            className="pl-10 h-11 rounded-full border-light-outline-variant dark:border-dark-outline-variant"
          />
        </div>
      </div>

      {/* Daily tip */}
      <div className="rounded-xl bg-amber-soft/70 dark:bg-amber-accent/10 border border-amber-accent/30 p-4 flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-amber-accent text-on-amber-accent flex items-center justify-center shrink-0">
          <Lightbulb className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-on-amber-accent dark:text-amber-accent mb-0.5">
            Astuce du jour
          </p>
          <p className="text-sm text-light-on-surface dark:text-dark-on-surface leading-snug">
            {TIPS[new Date().getDate() % TIPS.length]}
          </p>
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        {[
          { label: "Ma Page", icon: Rocket, to: "/dashboard/page" },
          { label: "Mes liens", icon: Link2, to: "/dashboard/liens" },
          { label: "Modèles", icon: Sparkles, to: "/dashboard/modeles" },
          { label: "Support", icon: MessageSquare, to: "/dashboard/support" },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => navigate(item.to)}
            className="flex flex-col items-start gap-2 p-3.5 rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest hover:border-light-primary/50 transition-colors"
          >
            <item.icon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
            <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
              {item.label}
            </span>
          </button>
        ))}
      </div>

      {/* Tutorials */}
      <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant overflow-hidden">
        <div className="px-5 py-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant flex items-center justify-between">
          <p className="font-mono text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider">
            Tutoriels ({filtered.length})
          </p>
          <PlayCircle className="w-4 h-4 text-light-on-surface-variant" />
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Aucun tutoriel trouvé pour &laquo; {query} &raquo;.
          </div>
        ) : (
          <div className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant">
            {filtered.map((tuto, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={tuto.title}>
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="w-full flex items-center gap-3.5 px-5 py-4 hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container-low/50 transition-colors text-left"
                  >
                    <div className="w-9 h-9 rounded-lg bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0">
                      <tuto.icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low font-mono text-[10px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {tuto.category}
                        </span>
                        <span className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {tuto.duration}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface leading-snug">
                        {tuto.title}
                      </p>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 text-light-on-surface-variant shrink-0 transition-transform ${
                        isOpen ? "rotate-90" : ""
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <ol className="px-5 pb-4 pl-[68px] space-y-2.5">
                      {tuto.steps.map((step, i) => (
                        <li
                          key={i}
                          className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed flex gap-2.5"
                        >
                          <span className="shrink-0 w-5 h-5 rounded-full bg-cobalt-soft text-light-primary font-mono text-[10px] font-bold flex items-center justify-center mt-0.5">
                            {i + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* FAQ shortcut */}
      <div className="rounded-xl bg-obsidian text-on-obsidian p-5 flex items-center gap-4">
        <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
          <MessageSquare className="w-5 h-5 text-on-obsidian" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-on-obsidian">
            Tu n&apos;as pas trouvé ta réponse ?
          </p>
          <p className="text-xs text-obsidian-muted">
            Notre équipe répond en moins de 24h.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/dashboard/support")}
          className="px-4 py-2 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs font-semibold transition-colors shrink-0"
        >
          Contacter
        </button>
      </div>
    </div>
  );
}
