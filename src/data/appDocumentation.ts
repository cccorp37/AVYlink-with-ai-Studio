import { APP_PALETTES } from "@/lib/appPalette";
import {
  AVYLINK_DEPOSIT_FEE_RATE,
  AVYLINK_WITHDRAWAL_FEE_RATE,
} from "@/lib/fees";
import { TEMPLATES } from "@/pages/dashboard/DashboardTemplates";

export interface DocSection {
  id: string;
  number: string;
  title: string;
  badge?: "Mis à jour" | "Nouveau";
  summary: string;
  blocks: Array<{
    heading?: string;
    paragraphs?: string[];
    bullets?: string[];
  }>;
}

export interface ChangelogEntry {
  id: string;
  date: string;
  version: string;
  title: string;
  details: string[];
}

export const LIVE_BLOCK_CATALOG = [
  "Entête (titre / sous-titre de section)",
  "Icônes sociales (Facebook, Instagram, X, TikTok, LinkedIn, WhatsApp, Telegram…)",
  "Vidéo intégrée (YouTube, Vimeo, TikTok, Twitch)",
  "Musique & streaming (Spotify, Apple Music, SoundCloud)",
  "Groupe de liens avec miniatures-icônes (import d'image, URL personnalisée ou favicon automatique)",
  "Formulaire de contact intégré (nom, email, message + boîte de réception)",
  "Publication sociale intégrée (Instagram, X, TikTok)",
  "Diviseur décoratif (solid, dashed, dotted)",
  "Texte libre éditorial",
  "Podcast (épisodes intégrés)",
  "Profil / Grille TikTok",
  "Grille Instagram",
  "Bouton d'abonnement YouTube",
  "Boutique / Article / Formation / Service / Rendez-vous (Plan Business)",
  "Bouton WhatsApp direct avec message pré-rempli",
  "Pourboire Mobile Money (Orange Money, MTN MoMo, Airtel Money)",
  "Compte à rebours promotionnel en direct",
  "Avis & Témoignages étoilés",
  "FAQ Accordéon dépliable",
];

export const DEFAULT_CHANGELOG: ChangelogEntry[] = [
  {
    id: "v2.5",
    date: "2026-12-31",
    version: "2.5.0",
    title: "Documentation dynamique, Présentation intégrée & Miniatures-icônes",
    details: [
      "Intégration de la documentation complète actualisée dans l'espace administrateur avec synchronisation automatique des compteurs réels de l'application.",
      "Ajout du visionneur de présentation AvyLink (15 diapositives + PDF original) sur la page d'accueil et dans les paramètres du compte utilisateur.",
      "Ajout des miniatures-icônes pour chaque lien dans les blocs « Groupe de liens » (import d'image compressée, détection auto du favicon ou URL personnalisée).",
    ],
  },
  {
    id: "v2.4",
    date: "2026-12-29",
    version: "2.4.0",
    title: "Fiabilisation Vercel, Palettes de couleur & PWA installable",
    details: [
      "Suppression définitive de firebase-admin au profit d'une vérification JWT RS256 native Node.js (Google JWKS) éliminant l'erreur ESM jose/jwks-rsa sur Vercel.",
      "Correction de tailwind-merge (extendTailwindMerge) pour préserver les couleurs de texte des boutons avec tailles de police personnalisées.",
      "Remplacement des boutons/avatars figés en noir par les jetons de palette active (Cobalt par défaut, Émeraude, etc.).",
      "Optimisation du manifeste PWA et des icônes 192×192, 512×512 et maskable pour l'installation en mini-app mobile.",
    ],
  },
  {
    id: "v2.3",
    date: "2026-12-29",
    version: "2.3.0",
    title: "Authentification simplifiée & Connexion Firestore résiliente",
    details: [
      "Désactivation de la connexion Apple ; maintien de Google Sign-In et E-mail / Mot de passe avec vérification native Firebase (localisée en français) et lien magique (/auth/email-link).",
      "Envoi de code 6 chiffres via Resend conservé en option derrière ENABLE_RESEND_CODE_VERIFICATION=false en attendant un domaine personnalisé.",
      "Passage de Firestore en experimentalAutoDetectLongPolling avec alignement de l'ID de base entre AI Studio et Vercel.",
    ],
  },
  {
    id: "v2.2",
    date: "2026-12-26",
    version: "2.2.0",
    title: "Monétisation Mobile Money (MeSomb) & Boutique E-commerce",
    details: [
      "Intégration serveur de MeSomb (MTN MoMo, Orange Money, Airtel Money — CM, CI, BJ) en mode asynchrone avec suivi /api/mesomb/status/:reference.",
      "Portefeuille créateur avec barème transparent : +2% sur dépôts / achats et +10% sur retraits.",
      "Boutique intégrée (articles digitaux, formations, services, rendez-vous), commandes et pourboires.",
    ],
  },
];

export interface LiveAppSnapshot {
  templateCount: number;
  paletteCount: number;
  blockTypeCount: number;
  depositFeePct: number;
  withdrawalFeePct: number;
  paletteNames: string[];
  templateCategories: string[];
  docSignature: string;
}

export function getLiveAppSnapshot(): LiveAppSnapshot {
  const paletteNames = APP_PALETTES.map((p) => p.name);
  const templateCategories = Array.from(
    new Set(TEMPLATES.map((t) => t.category)),
  );
  const depositFeePct = Math.round(AVYLINK_DEPOSIT_FEE_RATE * 100);
  const withdrawalFeePct = Math.round(AVYLINK_WITHDRAWAL_FEE_RATE * 100);
  const docSignature = `T${TEMPLATES.length}-P${APP_PALETTES.length}-B${LIVE_BLOCK_CATALOG.length}-F${depositFeePct}/${withdrawalFeePct}`;

  return {
    templateCount: TEMPLATES.length,
    paletteCount: APP_PALETTES.length,
    blockTypeCount: LIVE_BLOCK_CATALOG.length,
    depositFeePct,
    withdrawalFeePct,
    paletteNames,
    templateCategories,
    docSignature,
  };
}

export function buildUpdatedDocumentation(): DocSection[] {
  const snap = getLiveAppSnapshot();

  return [
    {
      id: "presentation",
      number: "1",
      title: "Qu'est-ce qu'AvyLink ?",
      badge: "Mis à jour",
      summary:
        "Hub d'identité digitale, studio créateur, portfolio interactif et boutique Mobile Money réunis en un seul lien partageable.",
      blocks: [
        {
          paragraphs: [
            "AvyLink est une application web et mobile (PWA installable) dédiée à la création de pages de profil digital personnalisées, accessibles via une URL unique (avylink.app/u/[nom-d-utilisateur] ou /[nom-d-utilisateur]). Développée pour répondre aux réalités du continent africain et des marchés francophones, elle permet à chaque particulier, créateur, entrepreneur, artiste ou société de centraliser ses liens, médias, produits, paiements et contacts au même endroit.",
            "Désormais enrichie d'une boutique e-commerce, d'un portefeuille Mobile Money via MeSomb, de blocs éditoriaux avancés avec miniatures-icônes, d'analyses comportementales (Heatmap & A/B testing) et d'un espace administrateur complet, AvyLink va bien au-delà d'une simple carte de visite numérique.",
          ],
          bullets: [
            "Un seul lien pour présenter, convertir et encaisser",
            `${snap.blockTypeCount} types de blocs modulaires prêts à l'emploi`,
            `${snap.templateCount} modèles professionnels et ${snap.paletteCount} palettes d'interface dynamiques`,
            "Installable en mini-app (PWA) sur Android et iOS",
            "Paiements Mobile Money natifs (MTN MoMo, Orange Money, Airtel Money)",
          ],
        },
      ],
    },
    {
      id: "contexte",
      number: "2",
      title: "Contexte et origine de l'application",
      summary:
        "Répondre à l'essor mobile en Afrique subsaharienne grâce à une solution légère, bilingue et adaptée aux usages locaux.",
      blocks: [
        {
          paragraphs: [
            "Avec plus de 600 millions d'utilisateurs de smartphones sur le continent, les professionnels et créateurs ont besoin d'une vitrine rapide et crédible sans avoir à financer un site web lourd ni à gérer des hébergements complexes.",
            "AvyLink remplace l'éparpillement des liens (Instagram, WhatsApp, catalogue PDF, numéro de paiement) par une adresse web unique, optimisée pour les connexions 3G/4G et pensée d'abord pour le mobile.",
          ],
        },
      ],
    },
    {
      id: "vision",
      number: "3",
      title: "Objectif et vision de la plateforme",
      summary:
        "Démocratiser l'identité digitale professionnelle autour de 4 piliers : Visibilité, Mesurabilité, Accessibilité et Monétisation.",
      blocks: [
        {
          bullets: [
            "Visibilité : être trouvé, reconnu et contacté facilement grâce à un portfolio structuré et optimisé SEO.",
            "Mesurabilité : comprendre son audience grâce aux analytics temps réel, à la Heatmap et aux tests A/B.",
            "Accessibilité : créer et publier sa page en quelques minutes sans compétence technique.",
            "Monétisation (Nouveau) : vendre des produits digitaux, formations et services ou recevoir des pourboires directement via Mobile Money.",
          ],
        },
      ],
    },
    {
      id: "public",
      number: "4",
      title: "Public cible",
      summary:
        "Une plateforme conçue pour tous les profils souhaitant professionnaliser et monétiser leur présence en ligne.",
      blocks: [
        {
          bullets: [
            "Entrepreneurs & PME : coordonnées, services, catalogue et WhatsApp Business.",
            "Créateurs de contenu & Influenceurs : centralisation des réseaux, médias et liens d'affiliation.",
            "Artistes & Musiciens : intégration Spotify, Apple Music, SoundCloud, clips YouTube et billetterie.",
            "Freelances & Consultants : portfolio interactif, témoignages clients, tarifs et prise de rendez-vous.",
            "Commerçants & Vendeurs : boutique e-commerce intégrée, panier et suivi des commandes.",
            "Associations & ONG : présentation des missions, projets et collecte de dons/soutiens.",
            "Formateurs, Étudiants & Chercheurs d'emploi : CV interactif, packs de formation et ressources téléchargeables.",
          ],
        },
      ],
    },
    {
      id: "fonctionnalites",
      number: "5",
      title: "Fonctionnalités principales & Éditeur de Blocs",
      badge: "Mis à jour",
      summary: `Création multi-profils, URL unique, QR Code / vCard et ${snap.blockTypeCount} types de blocs dont les groupes de liens avec miniatures-icônes.`,
      blocks: [
        {
          heading: "5.1 Gestion multi-profils & URL partageable",
          bullets: [
            "Création et bascule rapide entre plusieurs pages/profils (PageSwitcher) selon l'offre.",
            "Photo de profil, bannière de couverture, nom, bio, badge vérifié et indicateur de complétion.",
            "URL unique partageable (/u/username, /p/username, /@username ou /username) avec bouton Copier.",
            "Génération instantanée de QR Code et fiche contact vCard (.vcf).",
          ],
        },
        {
          heading: `5.2 Catalogue des ${snap.blockTypeCount} blocs disponibles`,
          bullets: LIVE_BLOCK_CATALOG,
        },
        {
          heading: "5.3 Miniatures-icônes dans les « Groupes de liens » (Nouveau)",
          bullets: [
            "Chaque lien à l'intérieur d'un bloc « Groupe de liens » peut recevoir sa propre miniature-icône.",
            "Trois modes d'ajout : import d'image (compressée automatiquement en format carré léger), détection automatique du favicon du site en un clic, ou collage d'une URL d'image.",
            "Affichage synchronisé dans l'aperçu mobile en direct et sur la page portfolio publique avec icône de secours élégante.",
          ],
        },
      ],
    },
    {
      id: "personnalisation",
      number: "6",
      title: "Options, Apparence & Palettes de couleur",
      badge: "Mis à jour",
      summary: `${snap.paletteCount} palettes d'interface dynamiques (${snap.paletteNames.join(", ")}) et personnalisation complète du portfolio.`,
      blocks: [
        {
          bullets: [
            `Palettes principales de l'application (${snap.paletteCount} préréglages + sélecteur hexadécimal personnalisé) : ${snap.paletteNames.join(", ")}.`,
            "Palette par défaut : Cobalt Exécutif — appliquée de manière cohérente sur tous les boutons, onglets actifs, filtres et avatars.",
            "Thème Clair / Sombre activable instantanément.",
            "Personnalisation poussée de la page publique : arrière-plans (uni, dégradé, image HD), forme des boutons, surface/bordures/ombres des cartes, effets au survol, style d'icônes sociales et polices Google Fonts.",
            "Préréglages artistiques en 1 clic et sauvegarde de styles personnalisés.",
            "Langue de l'interface : Français / Anglais.",
            "Bouton de présentation officielle AvyLink accessible sur la landing page et dans les paramètres du compte.",
          ],
        },
      ],
    },
    {
      id: "monetisation",
      number: "7",
      title: "Boutique, Portefeuille & Paiements Mobile Money",
      badge: "Nouveau",
      summary: `Passerelle MeSomb asynchrone, boutique e-commerce, pourboires et barème transparent (+${snap.depositFeePct}% dépôts / +${snap.withdrawalFeePct}% retraits).`,
      blocks: [
        {
          heading: "7.1 Passerelle de paiement MeSomb",
          bullets: [
            "Opérateurs supportés : MTN Mobile Money, Orange Money et Airtel Money (Cameroun, Côte d'Ivoire, Bénin).",
            "Exécution asynchrone optimisée pour les fonctions serverless (Vercel) avec suivi temps réel via /api/mesomb/status/:reference.",
            "Support des webhooks de confirmation et gestion des transactions en attente, réussies ou échouées.",
          ],
        },
        {
          heading: "7.2 Barème transparent & Portefeuille créateur",
          bullets: [
            `Dépôts portefeuille et paiements visiteurs : frais de ${snap.depositFeePct}% calculés automatiquement.`,
            `Retraits vers Mobile Money : frais de ${snap.withdrawalFeePct}% avec affichage clair du montant net reçu.`,
            "Tableau de bord portefeuille dédié : solde disponible, historique des transactions et demandes de retrait.",
            "Boutique e-commerce (Plan Business) : articles, packs de formation, fichiers lourds, services et rendez-vous.",
          ],
        },
      ],
    },
    {
      id: "analytics",
      number: "8",
      title: "Tableau de bord, Analytics, Heatmap & A/B Tests",
      badge: "Mis à jour",
      summary:
        "Statistiques temps réel complétées par la carte thermique des clics (Heatmap) et les expérimentations A/B.",
      blocks: [
        {
          bullets: [
            "KPI en temps réel : vues, visiteurs uniques, clics totaux, taux de clic (CTR) et revenus.",
            "Graphiques d'évolution par période et classement des liens les plus performants.",
            "Provenance géographique et suivi par appareil.",
            "Heatmap (Nouveau) : visualisation des zones les plus cliquées sur votre portfolio mobile.",
            "Tests A/B (Nouveau) : comparaison de variantes de contenu pour optimiser la conversion.",
          ],
        },
      ],
    },
    {
      id: "modeles",
      number: "9",
      title: "Modèles de pages disponibles",
      badge: "Mis à jour",
      summary: `${snap.templateCount} modèles professionnels prêts à appliquer répartis dans ${snap.templateCategories.length} catégories.`,
      blocks: [
        {
          paragraphs: [
            `La bibliothèque AvyLink propose actuellement ${snap.templateCount} modèles optimisés mobile et desktop, applicables en un clic avec aperçu interactif avant validation.`,
          ],
          bullets: snap.templateCategories.map((cat) => {
            const count = TEMPLATES.filter((t) => t.category === cat).length;
            return `${cat} : ${count} modèle${count > 1 ? "s" : ""}`;
          }),
        },
      ],
    },
    {
      id: "integrations",
      number: "10",
      title: "Intégrations, Pixels, API & Webhooks",
      badge: "Mis à jour",
      summary:
        "Réseaux sociaux, messageries, pixels publicitaires, domaine personnalisé, API REST et Webhooks.",
      blocks: [
        {
          bullets: [
            "Réseaux & Messageries : Instagram, Facebook, X/Twitter, TikTok, YouTube, LinkedIn, Snapchat, Pinterest, Telegram, Discord, WhatsApp Business, Email & Appel direct.",
            "Streaming & Contenu : Spotify, Apple Music, SoundCloud, Deezer, Vimeo, Twitch.",
            "Pixels & Mesure d'audience : Google Analytics, Meta / Facebook Pixel, TikTok Pixel.",
            "API & Webhooks (Nouveau) : génération de clés API et notifications webhook temps réel.",
            "Domaine personnalisé (Pro/Business) : liaison DNS CNAME (cname.avylink.app) avec certificat SSL automatique.",
            "Équipe multi-accès (Business) : invitation de collaborateurs pour gérer une même vitrine.",
          ],
        },
      ],
    },
    {
      id: "securite-auth",
      number: "11",
      title: "Authentification, Sécurité & PWA",
      badge: "Nouveau",
      summary:
        "Google Sign-In, E-mail/Mot de passe vérifié par Firebase, lien magique, vérification JWT Node.js native et mini-app PWA.",
      blocks: [
        {
          heading: "11.1 Méthodes de connexion actives",
          bullets: [
            "Connexion via compte Google (Google Sign-In) avec fallback mobile résilient.",
            "Inscription / connexion E-mail & Mot de passe avec e-mail de vérification Firebase natif en français.",
            "Connexion par lien magique e-mail (/auth/email-link).",
            "Option de vérification par code Resend conservée dans le code et désactivée par défaut (ENABLE_RESEND_CODE_VERIFICATION=false) jusqu'à configuration d'un domaine d'envoi personnalisé.",
            "Connexion Apple désactivée.",
          ],
        },
        {
          heading: "11.2 Sécurité serveur & Mini-app (PWA)",
          bullets: [
            "Vérification des jetons Firebase ID côté serveur via Node.js crypto + clés publiques Google JWKS (zéro dépendance firebase-admin / jwks-rsa / jose).",
            "Persistance d'authentification compatible mobile sans erreurs IndexedDB « Database is closing/hidden ».",
            "Application PWA installable depuis Chrome / Safari (manifeste web, icônes 192/512/maskable, Service Worker excluant /__/*).",
          ],
        },
      ],
    },
    {
      id: "parametres-plans",
      number: "12",
      title: "Réglages du compte & Offres d'abonnement",
      badge: "Mis à jour",
      summary:
        "Contrôle complet du compte, des préférences visuelles, du domaine personnalisé et des 4 formules évolutives.",
      blocks: [
        {
          heading: "12.1 Paramètres disponibles",
          bullets: [
            "Profil & Studio, Apparence, Domaine personnalisé (guide DNS CNAME), Messages de formulaire, Portefeuille, Réglages avancés (SEO & Pixels).",
            "Thème Clair/Sombre, Langue (FR/EN), Palette de couleur principale & couleur personnalisée.",
            "Notifications (alertes activité, rapport hebdomadaire, recommandations).",
            "Installation PWA, accès à la Présentation AvyLink, Centre d'aide, Tickets Support et demande de suppression de compte.",
          ],
        },
        {
          heading: "12.2 Formules d'abonnement",
          bullets: [
            "Gratuit (0 FCFA) : 10 liens max, 5 thèmes basiques, 3 miniatures vidéo, analytics 7 jours.",
            "Starter (1 750 FCFA/mois) : 25 liens, 3 pages, 15 thèmes, retrait du logo AvyLink, analytics 30 jours, 1 Go.",
            "AvyLink Pro (2 900 FCFA/mois) : liens & pages illimités, 50+ thèmes, boutique digitale, domaine personnalisé, badge vérifié, analytics 12 mois.",
            "Business (5 850 FCFA/mois) : tout Pro + boutique illimitée (2% frais), Heatmap, Équipe multi-accès, API & Webhooks, tous les Pixels, stockage illimité.",
          ],
        },
      ],
    },
    {
      id: "administration",
      number: "13",
      title: "Espace Administrateur & Documentation dynamique",
      badge: "Nouveau",
      summary:
        "Console de pilotage dédiée réservée à l'administrateur pour gérer la plateforme, les utilisateurs, les tickets et la documentation vivante.",
      blocks: [
        {
          bullets: [
            "Vue d'ensemble Admin : indicateurs globaux de la plateforme.",
            "Gestion des utilisateurs, Analytics globaux, Notifications globales (bannières) et Mode Maintenance.",
            "Gestion des Tickets Support clients.",
            "Explorateur Code Source intégré.",
            "Documentation vivante (cette section) : synchronisée automatiquement avec les catalogues réels (modèles, palettes, blocs, frais) + notes admin enregistrées dans Firestore + export Markdown / PDF.",
          ],
        },
      ],
    },
    {
      id: "avantages-cas-usage",
      number: "14",
      title: "Avantages compétitifs & Cas d'usage",
      summary:
        "Ancrage africain, simplicité extrême et polyvalence sectorielle.",
      blocks: [
        {
          bullets: [
            "Commerce & Vente, Musique & Culture, Mode & Beauté, Restauration, Événementiel, Santé & Bien-être, Immobilier, Politique & Social.",
            "Paiements Mobile Money natifs adaptés au terrain francophone et africain.",
            "Légèreté, rapidité sur réseau mobile et expérience tout-en-un.",
          ],
        },
      ],
    },
    {
      id: "demarrage",
      number: "15",
      title: "Guide de démarrage rapide",
      summary: "8 étapes simples pour passer de l'inscription aux premières conversions.",
      blocks: [
        {
          bullets: [
            "1. Ouvrir AvyLink sur le web ou l'installer en mini-app (PWA).",
            "2. Créer un compte via Google ou E-mail / Mot de passe (avec vérification e-mail).",
            "3. Compléter son profil : photo, bannière, bio et lien unique.",
            "4. Choisir un modèle dans la bibliothèque.",
            "5. Ajouter ses blocs et ses groupes de liens (avec miniatures-icônes).",
            "6. Personnaliser les couleurs, polices et palettes.",
            "7. Configurer la boutique / le portefeuille Mobile Money si souhaité.",
            "8. Partager le lien / QR Code et suivre ses statistiques en temps réel.",
          ],
        },
      ],
    },
    {
      id: "architecture",
      number: "16",
      title: "Architecture technique & Déploiement",
      badge: "Nouveau",
      summary:
        "Stack full-stack moderne compatible AI Studio (Cloud Run) et Vercel sans dépendance serveur fragile.",
      blocks: [
        {
          bullets: [
            "Frontend : React 18, TypeScript, Vite, Tailwind CSS (design system par jetons + extendTailwindMerge), Framer Motion, vite-plugin-pwa.",
            "Backend : Express 5 (server.ts) monté sur Vite en développement, exposé en fonction serverless via api/index.ts sur Vercel.",
            "Base de données & Auth : Firebase Firestore (ai-studio-avylinkhub-f682e20c-ebb2-4c96-9736-52a164f3f490) et Firebase Auth client.",
            "Paiements : @hachther/mesomb côté serveur avec variables d'environnement MESOMB_APPLICATION_KEY, MESOMB_ACCESS_KEY et MESOMB_SECRET_KEY.",
            "Vérification d'identité API : Node.js crypto + Google public JWKS (GET /api/health retourne firebaseAdmin: false, authVerifier: 'node-crypto-jwks').",
          ],
        },
      ],
    },
  ];
}

export function generateDocumentationMarkdown(
  sections: DocSection[],
  changelog: ChangelogEntry[],
  customNote?: string,
): string {
  const snap = getLiveAppSnapshot();
  const lines: string[] = [
    "# AvyLink — Documentation complète actualisée",
    "",
    `> Synchronisée automatiquement · Signature : \`${snap.docSignature}\``,
    `> Modèles : ${snap.templateCount} · Palettes : ${snap.paletteCount} · Types de blocs : ${snap.blockTypeCount} · Frais : +${snap.depositFeePct}% dépôts / +${snap.withdrawalFeePct}% retraits`,
    `> Exporté le : ${new Date().toLocaleString("fr-FR")}`,
    "",
  ];

  if (customNote && customNote.trim()) {
    lines.push("## Notes administrateur", "", customNote.trim(), "");
  }

  for (const sec of sections) {
    lines.push(`## ${sec.number}. ${sec.title}${sec.badge ? ` [${sec.badge}]` : ""}`, "");
    lines.push(`*${sec.summary}*`, "");
    for (const blk of sec.blocks) {
      if (blk.heading) {
        lines.push(`### ${blk.heading}`, "");
      }
      if (blk.paragraphs) {
        for (const p of blk.paragraphs) {
          lines.push(p, "");
        }
      }
      if (blk.bullets) {
        for (const b of blk.bullets) {
          lines.push(`- ${b}`);
        }
        lines.push("");
      }
    }
  }

  lines.push("## Journal des modifications (Changelog)", "");
  for (const entry of changelog) {
    lines.push(`### v${entry.version} — ${entry.title} (${entry.date})`, "");
    for (const d of entry.details) {
      lines.push(`- ${d}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}
