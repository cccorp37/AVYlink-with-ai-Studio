import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Camera,
  Save,
  Loader2,
  Copy,
  Check,
  Globe,
  Plus,
  X,
  GripVertical,
  ChevronDown,
  ChevronUp,
  Trash2,
  Edit2,
  Heading,
  Video,
  Music,
  Link2,
  ClipboardList,
  Minus,
  Type,
  Mic,
  Clapperboard,
  Instagram,
  Youtube,
  ExternalLink,
  BadgeCheck,
  Smartphone,
  ArrowRight,
  Lock,
  EyeOff,
  ShoppingBag,
  Briefcase,
  Calendar,
  Tag,
  BookOpen,
  FileArchive,
  Crown,
  Sparkles,
  Share2,
  Layers,
  Clock,
  Star,
  HelpCircle,
  MessageCircle,
  Heart,
  QrCode,
  Upload,
  Image as ImageIcon,
  Search,
  Download,
  User,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import SocialIcon, {
  PLATFORM_COLORS,
  PLATFORM_LABELS,
  formatSocialUrl,
} from "@/components/SocialIcon";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { firestoreDB as supabase } from "@/lib/db";
import {
  getDomainFaviconUrl,
  readAndCompressIconFile,
  type GroupLinkItem,
} from "@/lib/linkIcon";
import { computeDepositBreakdown } from "@/lib/fees";
import type { Tables } from "@/lib/types";
import { VerifiedBadge, BADGE_STYLES } from "@/components/VerifiedBadge";
import { PWAInstallButton } from "@/components/PWAInstallButton";
import { ProfileShareQRModal } from "@/components/ProfileShareQRModal";
import { StudioTabs } from "@/components/dashboard/StudioTabs";
import {
  downloadMediaFile,
  parseAppearanceConfig,
  GRADIENT_PRESETS,
  PORTFOLIO_FONT_MAP,
  getPatternStyle,
  isHexDark,
  isCssDark,
} from "@/lib/appearance";
import { motion } from "framer-motion";

const PAGE_THEMES = [
  { id: "default", name: "Classique", preview: "linear-gradient(135deg,#ffffff 60%,#e6f4fd)", emoji: "☀️" },
  { id: "dark", name: "Sombre", preview: "linear-gradient(135deg,#0f172a,#1e293b)", emoji: "🌙" },
  { id: "ocean", name: "Océan", preview: "linear-gradient(135deg,#e0f2fe,#bae6fd)", emoji: "🌊" },
  { id: "rose", name: "Rose", preview: "linear-gradient(135deg,#fdf2f8,#fbcfe8)", emoji: "🌸" },
  { id: "forest", name: "Forêt", preview: "linear-gradient(135deg,#f0fdf4,#bbf7d0)", emoji: "🌲" },
  { id: "sunset", name: "Sunset", preview: "linear-gradient(135deg,#fff7ed,#fed7aa)", emoji: "🌅" },
  { id: "grape", name: "Violet", preview: "linear-gradient(135deg,#faf5ff,#e9d5ff)", emoji: "🍇" },
  { id: "luxury", name: "Luxe Or", preview: "linear-gradient(135deg,#1c1917,#292524)", emoji: "👑" },
];

const BUTTON_OPTIONS = [
  { id: "rounded", label: "Arrondi", radius: "rounded-xl" },
  { id: "pill", label: "Pilule", radius: "rounded-full" },
  { id: "square", label: "Carré", radius: "rounded-none" },
  { id: "glass", label: "Glass", radius: "rounded-xl backdrop-blur-md" },
  { id: "outline", label: "Contour", radius: "rounded-xl border-2" },
  { id: "soft", label: "Doux", radius: "rounded-2xl" },
];

const QUICK_TEMPLATES = [
  { id: "creator", name: "Créateur Digital", theme: "grape", button_style: "pill", font_style: "poppins", desc: "Design moderne et dynamique pour artistes et influenceurs" },
  { id: "business", name: "E-Commerce Pro", theme: "dark", button_style: "rounded", font_style: "inter", desc: "Sobre, contrasté et taillé pour convertir les ventes" },
  { id: "coach", name: "Formateur & Coach", theme: "ocean", button_style: "soft", font_style: "dm", desc: "Idéal pour présenter cours, ateliers et prises de rendez-vous" },
  { id: "minimal", name: "Minimaliste Chic", theme: "default", button_style: "outline", font_style: "playfair", desc: "Épuré, raffiné, centré sur le contenu essentiel" },
];

const BLOCK_SIZE_OPTIONS = [
  { id: "compact", short: "S", label: "Compact" },
  { id: "normal", short: "M", label: "Standard" },
  { id: "large", short: "L", label: "Grand" },
  { id: "xl", short: "XL", label: "Très grand" },
] as const;

type BlockVerticalSize = (typeof BLOCK_SIZE_OPTIONS)[number]["id"];

type Profile = Tables<"profiles">;

interface Props {
  profile: Profile | null;
  onUpdate: (updates: Partial<Profile>) => Promise<void>;
  initialSection?: "profile" | "blocks";
}

interface PageBlock {
  id: string;
  type: string;
  title: string | null;
  content: Record<string, unknown>;
  position: number;
  is_active: boolean;
}

type BlockCategory = "all" | "media" | "sell" | "social" | "engage" | "general";

const BLOCK_CATEGORIES: { id: Exclude<BlockCategory, "general">; label: string }[] = [
  { id: "all", label: "Tous" },
  { id: "media", label: "Médias" },
  { id: "sell", label: "Vendre" },
  { id: "social", label: "Social" },
  { id: "engage", label: "Contact" },
];

const BLOCK_TYPES: {
  type: string;
  label: string;
  shortLabel?: string;
  category: Exclude<BlockCategory, "all">;
  Icon: LucideIcon;
  iconColor: string;
  iconBg: string;
  desc: string;
  preview: string;
  premium?: boolean;
  businessOnly?: boolean;
}[] = [
  {
    type: "heading",
    label: "Entête",
    category: "general",
    Icon: Heading,
    iconColor: "text-light-on-surface dark:text-dark-on-surface",
    iconBg: "bg-light-surface-container-low dark:bg-dark-surface-container-low",
    desc: "Titre ou sous-titre de section",
    preview: "bg-purple-50 border-purple-200",
  },
  {
    type: "social_icons",
    label: "Icônes sociales",
    shortLabel: "Réseaux",
    category: "social",
    Icon: Share2,
    iconColor: "text-light-primary",
    iconBg: "bg-cobalt-soft",
    desc: "Facebook, Instagram, Twitter, TikTok...",
    preview: "bg-blue-50 border-blue-200",
  },
  {
    type: "video",
    label: "Vidéo",
    category: "media",
    Icon: Clapperboard,
    iconColor: "text-rose-accent",
    iconBg: "bg-rose-soft",
    desc: "YouTube, Vimeo, TikTok, Twitch",
    preview: "bg-red-50 border-red-200",
  },
  {
    type: "music",
    label: "La musique",
    shortLabel: "Musique",
    category: "media",
    Icon: Music,
    iconColor: "text-success",
    iconBg: "bg-success-soft",
    desc: "Spotify, Apple Music, SoundCloud",
    preview: "bg-green-50 border-green-200",
  },
  {
    type: "group",
    label: "Groupe de liens",
    shortLabel: "Liens",
    category: "social",
    Icon: Link2,
    iconColor: "text-light-primary",
    iconBg: "bg-cobalt-soft",
    desc: "Grouper plusieurs liens",
    preview: "bg-indigo-50 border-indigo-200",
  },
  {
    type: "form",
    label: "Formulaire",
    shortLabel: "Form",
    category: "engage",
    Icon: ClipboardList,
    iconColor: "text-on-amber-accent",
    iconBg: "bg-amber-soft",
    desc: "Collecte nom, email, message",
    preview: "bg-orange-50 border-orange-200",
  },
  {
    type: "social_embed",
    label: "Publication sociale",
    shortLabel: "Post",
    category: "social",
    Icon: Instagram,
    iconColor: "text-light-primary",
    iconBg: "bg-cobalt-soft",
    desc: "Aperçu d'une publication Instagram, X, TikTok...",
    preview: "bg-pink-50 border-pink-200",
    premium: true,
  },
  {
    type: "divider",
    label: "Diviseur",
    category: "general",
    Icon: Minus,
    iconColor: "text-light-on-surface dark:text-dark-on-surface",
    iconBg: "bg-light-surface-container-low dark:bg-dark-surface-container-low",
    desc: "Ligne de séparation décorative",
    preview: "bg-gray-50 border-gray-200",
  },
  {
    type: "text",
    label: "Texte",
    category: "general",
    Icon: Type,
    iconColor: "text-light-on-surface dark:text-dark-on-surface",
    iconBg: "bg-light-surface-container-low dark:bg-dark-surface-container-low",
    desc: "Bloc de texte libre",
    preview: "bg-yellow-50 border-yellow-200",
  },
  {
    type: "podcast",
    label: "Podcast",
    category: "media",
    Icon: Mic,
    iconColor: "text-rose-accent",
    iconBg: "bg-rose-soft",
    desc: "Intégrer un épisode de podcast",
    preview: "bg-pink-50 border-pink-200",
  },
  {
    type: "tiktok",
    label: "TikTok",
    category: "social",
    Icon: Video,
    iconColor: "text-light-on-surface dark:text-dark-on-surface",
    iconBg: "bg-light-surface-container-low dark:bg-dark-surface-container-low",
    desc: "Intégrer ta page TikTok",
    preview: "bg-gray-900/5 border-gray-300",
  },
  {
    type: "instagram",
    label: "Instagram",
    shortLabel: "Insta",
    category: "social",
    Icon: Instagram,
    iconColor: "text-rose-accent",
    iconBg: "bg-rose-soft",
    desc: "Grille de photos Instagram",
    preview: "bg-pink-50 border-pink-200",
  },
  {
    type: "youtube_sub",
    label: "YouTube abonné",
    shortLabel: "YouTube",
    category: "media",
    Icon: Youtube,
    iconColor: "text-rose-accent",
    iconBg: "bg-rose-soft",
    desc: "Bouton d'abonnement YouTube",
    preview: "bg-red-50 border-red-200",
  },
  {
    type: "shop_item",
    label: "Article / Formation",
    shortLabel: "Produit",
    category: "sell",
    Icon: ShoppingBag,
    iconColor: "text-on-amber-accent",
    iconBg: "bg-amber-soft",
    desc: "Articles, packs de formation & fichiers lourds (Plan Business)",
    preview: "bg-emerald-50 border-emerald-200",
    premium: true,
    businessOnly: true,
  },
  {
    type: "whatsapp_cta",
    label: "Bouton WhatsApp",
    shortLabel: "WhatsApp",
    category: "engage",
    Icon: MessageCircle,
    iconColor: "text-success",
    iconBg: "bg-success-soft",
    desc: "Discussion directe WhatsApp avec message pré-rempli",
    preview: "bg-emerald-50 border-emerald-200",
  },
  {
    type: "tip_jar",
    label: "Pourboire Mobile Money",
    shortLabel: "Pourboire",
    category: "sell",
    Icon: Heart,
    iconColor: "text-on-amber-accent",
    iconBg: "bg-amber-soft",
    desc: "Reçois des dons et pourboires via Orange Money & MTN MoMo",
    preview: "bg-rose-50 border-rose-200",
  },
  {
    type: "countdown",
    label: "Compte à rebours",
    shortLabel: "Promo",
    category: "sell",
    Icon: Clock,
    iconColor: "text-light-primary",
    iconBg: "bg-cobalt-soft",
    desc: "Chronomètre live pour lancement, promo ou événement",
    preview: "bg-indigo-50 border-indigo-200",
  },
  {
    type: "testimonials",
    label: "Avis & Témoignages",
    shortLabel: "Avis",
    category: "engage",
    Icon: Star,
    iconColor: "text-on-amber-accent",
    iconBg: "bg-amber-soft",
    desc: "Affiche les avis étoilés de tes clients et abonnés",
    preview: "bg-amber-50 border-amber-200",
  },
  {
    type: "faq",
    label: "FAQ Accordéon",
    shortLabel: "FAQ",
    category: "engage",
    Icon: HelpCircle,
    iconColor: "text-light-primary",
    iconBg: "bg-cobalt-soft",
    desc: "Questions / réponses dépliables pour rassurer tes visiteurs",
    preview: "bg-cyan-50 border-cyan-200",
  },
];

const SHOP_ITEM_TYPES = [
  { id: "article", label: "Article", Icon: Tag },
  { id: "formation_pack", label: "Pack Formation", Icon: BookOpen },
  { id: "heavy_digital", label: "Fichier Lourd", Icon: FileArchive },
  { id: "service", label: "Service", Icon: Briefcase },
  { id: "appointment", label: "Rendez-vous", Icon: Calendar },
];

function BlockPreviewIcon({ type }: { type: string }) {
  const b = BLOCK_TYPES.find((bt) => bt.type === type);
  if (!b) return <Layers className="w-5 h-5 text-primary" />;
  const IconComp = b.Icon;
  return <IconComp className={`w-5 h-5 ${b.iconColor}`} />;
}

function BlockEditor({
  block,
  onSave,
  onClose,
}: {
  block: Partial<PageBlock>;
  onSave: (data: Partial<PageBlock>) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({ ...block });
  const [uploadingBlockImg, setUploadingBlockImg] = useState(false);
  const blockImgInputRef = useRef<HTMLInputElement>(null);
  const [groupIconUploadingIdx, setGroupIconUploadingIdx] = useState<number | null>(null);
  const [groupIconUrlOpenIdx, setGroupIconUrlOpenIdx] = useState<number | null>(null);
  const groupIconInputRef = useRef<HTMLInputElement>(null);
  const groupIconTargetIdxRef = useRef<number | null>(null);

  const updateContent = (key: string, value: unknown) => {
    setForm((f) => ({ ...f, content: { ...(f.content || {}), [key]: value } }));
  };

  const handleGroupLinkIconUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    const idx = groupIconTargetIdxRef.current;
    e.target.value = "";
    if (!file || idx === null) return;
    setGroupIconUploadingIdx(idx);
    try {
      const dataUrl = await readAndCompressIconFile(file, 96);
      setForm((f) => {
        const currentLinks = [
          ...(((f.content?.links as GroupLinkItem[]) || []) as GroupLinkItem[]),
        ];
        if (!currentLinks[idx]) return f;
        currentLinks[idx] = { ...currentLinks[idx], icon_url: dataUrl };
        return { ...f, content: { ...(f.content || {}), links: currentLinks } };
      });
    } finally {
      setGroupIconUploadingIdx(null);
      groupIconTargetIdxRef.current = null;
    }
  };

  const handleBlockImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBlockImg(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `products/item_${Date.now()}.${ext}`;
      const { data: uploadRes, error } = await supabase.storage
        .from("covers")
        .upload(path, file, { upsert: true });
      if (!error) {
        const publicUrl =
          (uploadRes as any)?.publicUrl ||
          supabase.storage.from("covers").getPublicUrl(path).data.publicUrl;
        if (publicUrl) {
          const finalUrl =
            publicUrl.startsWith("data:") || publicUrl.startsWith("blob:")
              ? publicUrl
              : publicUrl + (publicUrl.includes("?") ? "" : `?t=${Date.now()}`);
          updateContent("image_url", finalUrl);
        }
      }
    } finally {
      setUploadingBlockImg(false);
      e.target.value = "";
    }
  };

  return (
    <div className="fixed inset-0 bg-obsidian/70 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center overflow-y-auto p-0 sm:p-4">
      <div
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-t-2xl sm:rounded-xl w-full max-w-md shadow-2xl flex flex-col my-0 sm:my-auto"
        style={{ maxHeight: "calc(100vh - 1rem)" }}
      >
        <div className="flex items-center justify-between p-5 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            {BLOCK_TYPES.find((b) => b.type === block.type)?.label || "Bloc"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-center hover:bg-light-surface-container transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Title */}
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">
              Titre du bloc
            </label>
            <Input
              value={form.title || ""}
              onChange={(e) =>
                setForm((f) => ({ ...f, title: e.target.value }))
              }
              placeholder="Ex: Mes réseaux sociaux"
              className="rounded-xl"
            />
          </div>

          {/* Type-specific fields */}
          {block.type === "heading" && (
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">
                Texte de l'entête
              </label>
              <Input
                value={(form.content?.text as string) || ""}
                onChange={(e) => updateContent("text", e.target.value)}
                placeholder="Titre principal"
                className="rounded-xl"
              />
              <div className="mt-2">
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Sous-titre
                </label>
                <Input
                  value={(form.content?.subtitle as string) || ""}
                  onChange={(e) => updateContent("subtitle", e.target.value)}
                  placeholder="Sous-titre optionnel"
                  className="rounded-xl"
                />
              </div>
            </div>
          )}

          {block.type === "video" && (
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">
                URL de la vidéo
              </label>
              <Input
                value={(form.content?.url as string) || ""}
                onChange={(e) => updateContent("url", e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className="rounded-xl"
              />
              <p className="text-xs text-muted-foreground mt-1">
                YouTube, Vimeo, TikTok, Twitch supportés
              </p>
            </div>
          )}

          {block.type === "music" && (
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">
                URL de la musique
              </label>
              <Input
                value={(form.content?.url as string) || ""}
                onChange={(e) => updateContent("url", e.target.value)}
                placeholder="https://open.spotify.com/track/..."
                className="rounded-xl"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Spotify, Apple Music, SoundCloud supportés
              </p>
            </div>
          )}

          {block.type === "podcast" && (
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">
                URL du podcast
              </label>
              <Input
                value={(form.content?.url as string) || ""}
                onChange={(e) => updateContent("url", e.target.value)}
                placeholder="https://open.spotify.com/episode/..."
                className="rounded-xl"
              />
            </div>
          )}

          {block.type === "tiktok" && (
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">
                Nom d'utilisateur TikTok
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  @
                </span>
                <Input
                  value={(form.content?.username as string) || ""}
                  onChange={(e) => updateContent("username", e.target.value)}
                  placeholder="tonpseudo"
                  className="pl-8 rounded-xl"
                />
              </div>
            </div>
          )}

          {block.type === "youtube_sub" && (
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">
                ID de chaîne YouTube
              </label>
              <Input
                value={(form.content?.channelId as string) || ""}
                onChange={(e) => updateContent("channelId", e.target.value)}
                placeholder="UC..."
                className="rounded-xl"
              />
              <div className="mt-2">
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Nom de la chaîne
                </label>
                <Input
                  value={(form.content?.channelName as string) || ""}
                  onChange={(e) => updateContent("channelName", e.target.value)}
                  placeholder="Ma chaîne YouTube"
                  className="rounded-xl"
                />
              </div>
            </div>
          )}

          {block.type === "social_icons" && (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">
                Remplis les liens de tes réseaux
              </p>
              {[
                {
                  key: "facebook",
                  label: "Facebook",
                  placeholder: "https://facebook.com/...",
                },
                {
                  key: "instagram",
                  label: "Instagram",
                  placeholder: "https://instagram.com/...",
                },
                {
                  key: "twitter",
                  label: "Twitter / X",
                  placeholder: "https://twitter.com/...",
                },
                {
                  key: "tiktok",
                  label: "TikTok",
                  placeholder: "https://tiktok.com/@...",
                },
                {
                  key: "youtube",
                  label: "YouTube",
                  placeholder: "https://youtube.com/@...",
                },
                {
                  key: "linkedin",
                  label: "LinkedIn",
                  placeholder: "https://linkedin.com/in/...",
                },
                {
                  key: "whatsapp",
                  label: "WhatsApp",
                  placeholder: "https://wa.me/...",
                },
                {
                  key: "snapchat",
                  label: "Snapchat",
                  placeholder: "https://snapchat.com/add/...",
                },
                {
                  key: "discord",
                  label: "Discord",
                  placeholder: "https://discord.gg/...",
                },
                {
                  key: "telegram",
                  label: "Telegram",
                  placeholder: "https://t.me/...",
                },
                {
                  key: "pinterest",
                  label: "Pinterest",
                  placeholder: "https://pinterest.com/...",
                },
                {
                  key: "github",
                  label: "GitHub",
                  placeholder: "https://github.com/...",
                },
              ].map((sn) => (
                <div key={sn.key} className="flex items-center gap-2">
                  <div
                    className="w-7 h-7 flex-shrink-0 flex items-center justify-center rounded-lg"
                    style={{
                      background: `${(PLATFORM_COLORS as Record<string, string>)[sn.key] || "#999"}18`,
                    }}
                  >
                    <SocialIcon platform={sn.key} size={16} />
                  </div>
                  <div className="flex-1">
                    <Input
                      value={
                        ((form.content as Record<string, unknown>)?.[
                          sn.key
                        ] as string) || ""
                      }
                      onChange={(e) => updateContent(sn.key, e.target.value)}
                      placeholder={sn.placeholder}
                      className="rounded-xl h-9 text-sm"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {block.type === "form" && (
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Titre du formulaire
                </label>
                <Input
                  value={(form.content?.formTitle as string) || ""}
                  onChange={(e) => updateContent("formTitle", e.target.value)}
                  placeholder="Contactez-moi"
                  className="rounded-xl"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Message de confirmation
                </label>
                <Input
                  value={(form.content?.successMessage as string) || ""}
                  onChange={(e) =>
                    updateContent("successMessage", e.target.value)
                  }
                  placeholder="Merci, je vous réponds bientôt !"
                  className="rounded-xl"
                />
              </div>
              <div className="flex items-center justify-between py-2 px-1">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Champ message
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Permettre aux visiteurs d'écrire un message
                  </p>
                </div>
                <button
                  onClick={() =>
                    updateContent(
                      "includeMessage",
                      !((form.content?.includeMessage as boolean) ?? true),
                    )
                  }
                  className={`w-9 h-5 rounded-full transition-colors relative ${((form.content?.includeMessage as boolean) ?? true) ? "bg-primary" : "bg-muted"}`}
                >
                  <span
                    className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${((form.content?.includeMessage as boolean) ?? true) ? "left-4" : "left-0.5"}`}
                  />
                </button>
              </div>
            </div>
          )}

          {block.type === "social_embed" && (
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">
                URL de la publication
              </label>
              <Input
                value={(form.content?.url as string) || ""}
                onChange={(e) => updateContent("url", e.target.value)}
                placeholder="https://www.instagram.com/p/... ou https://x.com/.../status/..."
                className="rounded-xl"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Instagram, X (Twitter), TikTok, Facebook supportés
              </p>
            </div>
          )}

          {block.type === "text" && (
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">
                Contenu
              </label>
              <textarea
                value={(form.content?.text as string) || ""}
                onChange={(e) => updateContent("text", e.target.value)}
                placeholder="Votre texte ici..."
                rows={4}
                className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
          )}

          {block.type === "divider" && (
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                Style du diviseur
              </label>
              <div className="grid grid-cols-3 gap-2">
                {["solid", "dashed", "dotted"].map((style) => (
                  <button
                    key={style}
                    onClick={() => updateContent("style", style)}
                    className={`py-3 px-2 rounded-xl border text-xs font-medium transition-all ${(form.content?.style as string) === style ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"}`}
                  >
                    <div
                      className={`w-full h-0.5 bg-foreground/40 mb-1 border-t border-foreground/40 ${style === "dashed" ? "border-dashed" : style === "dotted" ? "border-dotted" : "border-solid"}`}
                    />
                    {style}
                  </button>
                ))}
              </div>
            </div>
          )}

          {block.type === "instagram" && (
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">
                Nom d'utilisateur Instagram
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  @
                </span>
                <Input
                  value={(form.content?.username as string) || ""}
                  onChange={(e) => updateContent("username", e.target.value)}
                  placeholder="tonpseudo"
                  className="pl-8 rounded-xl"
                />
              </div>
            </div>
          )}

          {block.type === "group" && (
            <div className="space-y-4">
              <input
                ref={groupIconInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleGroupLinkIconUpload}
              />
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Description du groupe
                </label>
                <Input
                  value={(form.content?.description as string) || ""}
                  onChange={(e) => updateContent("description", e.target.value)}
                  placeholder="Mes liens principaux"
                  className="rounded-xl"
                />
              </div>
              {/* Links list */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-foreground">
                    Liens du groupe
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const links =
                        (form.content?.links as GroupLinkItem[]) || [];
                      updateContent("links", [
                        ...links,
                        { title: "", url: "", icon_url: "" },
                      ]);
                    }}
                    className="flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" /> Ajouter un lien
                  </button>
                </div>
                <div className="space-y-3">
                  {((form.content?.links as GroupLinkItem[]) || []).length ===
                    0 && (
                    <p className="text-xs text-muted-foreground text-center py-3 bg-muted/30 rounded-xl">
                      Aucun lien ajouté. Clique sur &quot;Ajouter un lien&quot;
                      pour commencer.
                    </p>
                  )}
                  {((form.content?.links as GroupLinkItem[]) || []).map(
                    (link, idx) => {
                      const faviconUrl = getDomainFaviconUrl(link.url, 64);
                      const isUrlOpen = groupIconUrlOpenIdx === idx;
                      const isUploading = groupIconUploadingIdx === idx;
                      return (
                        <div
                          key={idx}
                          className="p-3 bg-muted/30 rounded-xl space-y-2.5 relative border border-border/40"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              const links = [
                                ...((form.content?.links as GroupLinkItem[]) ||
                                  []),
                              ];
                              links.splice(idx, 1);
                              updateContent("links", links);
                              if (groupIconUrlOpenIdx === idx) {
                                setGroupIconUrlOpenIdx(null);
                              }
                            }}
                            aria-label="Supprimer ce lien"
                            className="absolute top-2 right-2 p-1 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Miniature / Icône du lien */}
                          <div className="flex items-center gap-2.5 pr-7">
                            <div className="w-9 h-9 rounded-lg border border-border/60 bg-background flex items-center justify-center overflow-hidden shrink-0">
                              {link.icon_url ? (
                                <img
                                  src={link.icon_url}
                                  alt=""
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                  }}
                                />
                              ) : (
                                <Link2 className="w-4 h-4 text-muted-foreground" />
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                              <button
                                type="button"
                                disabled={isUploading}
                                onClick={() => {
                                  groupIconTargetIdxRef.current = idx;
                                  groupIconInputRef.current?.click();
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border bg-background hover:bg-muted text-[11px] font-medium text-foreground transition-colors disabled:opacity-50"
                              >
                                {isUploading ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Upload className="w-3 h-3" />
                                )}
                                Importer
                              </button>
                              <button
                                type="button"
                                disabled={!faviconUrl}
                                title={
                                  faviconUrl
                                    ? "Récupérer automatiquement l'icône du site"
                                    : "Renseignez d'abord une URL"
                                }
                                onClick={() => {
                                  if (!faviconUrl) return;
                                  const links = [
                                    ...((form.content
                                      ?.links as GroupLinkItem[]) || []),
                                  ];
                                  links[idx] = {
                                    ...links[idx],
                                    icon_url: faviconUrl,
                                  };
                                  updateContent("links", links);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border bg-background hover:bg-muted text-[11px] font-medium text-foreground transition-colors disabled:opacity-40"
                              >
                                <Sparkles className="w-3 h-3 text-primary" />
                                Auto
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setGroupIconUrlOpenIdx(isUrlOpen ? null : idx)
                                }
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                                  isUrlOpen
                                    ? "border-primary bg-primary/10 text-primary"
                                    : "border-border bg-background hover:bg-muted text-foreground"
                                }`}
                              >
                                <ImageIcon className="w-3 h-3" />
                                URL
                              </button>
                              {link.icon_url && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const links = [
                                      ...((form.content
                                        ?.links as GroupLinkItem[]) || []),
                                    ];
                                    links[idx] = {
                                      ...links[idx],
                                      icon_url: "",
                                    };
                                    updateContent("links", links);
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                                >
                                  <X className="w-3 h-3" />
                                  Retirer
                                </button>
                              )}
                            </div>
                          </div>

                          {isUrlOpen && (
                            <div>
                              <label className="text-[11px] text-muted-foreground mb-0.5 block">
                                URL de la miniature / icône
                              </label>
                              <Input
                                value={link.icon_url || ""}
                                onChange={(e) => {
                                  const links = [
                                    ...((form.content
                                      ?.links as GroupLinkItem[]) || []),
                                  ];
                                  links[idx] = {
                                    ...links[idx],
                                    icon_url: e.target.value,
                                  };
                                  updateContent("links", links);
                                }}
                                placeholder="https://.../icone.png"
                                className="rounded-lg h-8 text-xs"
                              />
                            </div>
                          )}

                          <div>
                            <label className="text-xs text-muted-foreground mb-0.5 block">
                              Titre du lien
                            </label>
                            <Input
                              value={link.title}
                              onChange={(e) => {
                                const links = [
                                  ...((form.content?.links as GroupLinkItem[]) ||
                                    []),
                                ];
                                links[idx] = {
                                  ...links[idx],
                                  title: e.target.value,
                                };
                                updateContent("links", links);
                              }}
                              placeholder="Ex: Mon site web"
                              className="rounded-lg h-9 text-sm"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-muted-foreground mb-0.5 block">
                              URL
                            </label>
                            <Input
                              value={link.url}
                              onChange={(e) => {
                                const links = [
                                  ...((form.content?.links as GroupLinkItem[]) ||
                                    []),
                                ];
                                links[idx] = {
                                  ...links[idx],
                                  url: e.target.value,
                                };
                                updateContent("links", links);
                              }}
                              placeholder="https://..."
                              className="rounded-lg h-9 text-sm"
                            />
                          </div>
                        </div>
                      );
                    },
                  )}
                </div>
              </div>
            </div>
          )}

          {block.type === "shop_item" && (
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Type d'élément
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {SHOP_ITEM_TYPES.map((t) => {
                    const active =
                      ((form.content?.item_type as string) || "article") ===
                      t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => updateContent("item_type", t.id)}
                        className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border-2 transition-all ${active ? "border-primary bg-primary/5 shadow-xs" : "border-border/40 hover:border-border"}`}
                      >
                        <t.Icon
                          className={`w-4 h-4 ${active ? "text-primary" : "text-muted-foreground"}`}
                        />
                        <span className="text-[11px] font-medium text-center">
                          {t.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {((form.content?.item_type as string) === "formation_pack" ||
                (form.content?.item_type as string) === "heavy_digital") && (
                <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-purple-700 dark:text-purple-400">
                    <Crown className="w-3.5 h-3.5" />
                    <span>Stockage Fichiers Lourds & Formation (Plan Business)</span>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-foreground mb-1 block">
                      Lien de téléchargement / Accès au pack lourd
                    </label>
                    <Input
                      value={(form.content?.download_url as string) || ""}
                      onChange={(e) => updateContent("download_url", e.target.value)}
                      placeholder="https://drive.google.com/... ou https://mega.nz/..."
                      className="rounded-xl bg-background text-xs"
                    />
                    <p className="text-[10px] text-muted-foreground mt-1">
                      Lien direct ou cloud (Google Drive, Mega, Dropbox) envoyé à l'acheteur après validation du paiement.
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-foreground mb-1 block">
                      Taille estimée du pack ou fichier
                    </label>
                    <Input
                      value={(form.content?.file_size as string) || ""}
                      onChange={(e) => updateContent("file_size", e.target.value)}
                      placeholder="Ex: 1.2 Go ou 450 Mo"
                      className="rounded-xl bg-background text-xs"
                    />
                  </div>
                </div>
              )}
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  En-tête
                </label>
                <Input
                  value={(form.content?.header_text as string) || ""}
                  onChange={(e) => updateContent("header_text", e.target.value)}
                  placeholder="🔥 Offre limitée"
                  className="rounded-xl"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Nom *
                </label>
                <Input
                  value={(form.content?.name as string) || ""}
                  onChange={(e) => updateContent("name", e.target.value)}
                  placeholder="Ex: Consultation Marketing"
                  className="rounded-xl"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Description
                </label>
                <textarea
                  value={(form.content?.description as string) || ""}
                  onChange={(e) => updateContent("description", e.target.value)}
                  rows={3}
                  placeholder="Description détaillée..."
                  className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">
                  Image / Visuel du produit
                </label>
                <div className="space-y-2">
                  {(form.content?.image_url as string) && (
                    <div className="relative h-28 w-full rounded-xl overflow-hidden border border-border/60 bg-muted/30">
                      <img
                        src={form.content?.image_url as string}
                        alt="Aperçu produit"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => updateContent("image_url", "")}
                        className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 text-white hover:bg-black/80 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => blockImgInputRef.current?.click()}
                      disabled={uploadingBlockImg}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-primary/30 bg-primary/10 text-primary text-xs font-bold hover:bg-primary/15 transition-colors flex-shrink-0"
                    >
                      {uploadingBlockImg ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{uploadingBlockImg ? "Import..." : "Importer photo"}</span>
                    </button>
                    <input
                      ref={blockImgInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleBlockImageUpload}
                    />
                    <Input
                      value={(form.content?.image_url as string) || ""}
                      onChange={(e) => updateContent("image_url", e.target.value)}
                      placeholder="Ou coller une URL https://..."
                      className="rounded-xl flex-1 text-xs"
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Prix (FCFA) *
                </label>
                <Input
                  type="number"
                  value={(form.content?.price as number) || ""}
                  onChange={(e) =>
                    updateContent("price", parseInt(e.target.value) || 0)
                  }
                  placeholder="5000"
                  className="rounded-xl"
                />
                {!!form.content?.price && (
                  <p className="text-[10px] text-muted-foreground mt-1">
                    Le client paiera{" "}
                    {computeDepositBreakdown(
                      form.content.price as number,
                    ).totalToPay.toLocaleString("fr-FR")}{" "}
                    XAF (frais 2% inclus)
                  </p>
                )}
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Lien de redirection après paiement
                </label>
                <Input
                  value={(form.content?.redirect_url as string) || ""}
                  onChange={(e) =>
                    updateContent("redirect_url", e.target.value)
                  }
                  placeholder="https://mon-site.com/merci"
                  className="rounded-xl"
                />
              </div>
              <div className="rounded-xl border border-border/40 p-3 space-y-2">
                <p className="text-xs font-semibold text-foreground">
                  Coordonnées du vendeur
                </p>
                <Input
                  value={(form.content?.seller_name as string) || ""}
                  onChange={(e) => updateContent("seller_name", e.target.value)}
                  placeholder="Nom"
                  className="rounded-xl h-9 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    value={(form.content?.seller_phone as string) || ""}
                    onChange={(e) =>
                      updateContent("seller_phone", e.target.value)
                    }
                    placeholder="Téléphone"
                    className="rounded-xl h-9 text-sm"
                  />
                  <Input
                    value={(form.content?.seller_email as string) || ""}
                    onChange={(e) =>
                      updateContent("seller_email", e.target.value)
                    }
                    placeholder="Email"
                    className="rounded-xl h-9 text-sm"
                  />
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground">
                💳 Les paiements seront crédités automatiquement dans ton
                portefeuille AvyLink.
              </p>
            </div>
          )}

          {block.type === "whatsapp_cta" && (
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Numéro WhatsApp (avec indicatif, ex: 237690000000)
                </label>
                <Input
                  value={(form.content?.phone as string) || ""}
                  onChange={(e) => updateContent("phone", e.target.value)}
                  placeholder="237690000000"
                  className="rounded-xl"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Texte du bouton
                </label>
                <Input
                  value={(form.content?.button_text as string) || ""}
                  onChange={(e) => updateContent("button_text", e.target.value)}
                  placeholder="Commander sur WhatsApp"
                  className="rounded-xl"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Sous-titre (optionnel)
                </label>
                <Input
                  value={(form.content?.subtitle as string) || ""}
                  onChange={(e) => updateContent("subtitle", e.target.value)}
                  placeholder="Réponse en moins de 5 minutes"
                  className="rounded-xl"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Message pré-rempli automatique
                </label>
                <textarea
                  value={(form.content?.message as string) || ""}
                  onChange={(e) => updateContent("message", e.target.value)}
                  rows={3}
                  placeholder="Bonjour ! Je viens de votre profil AvyLink et je souhaite..."
                  className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm resize-none"
                />
              </div>
            </div>
          )}

          {block.type === "tip_jar" && (
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Message d'encouragement
                </label>
                <textarea
                  value={(form.content?.description as string) || ""}
                  onChange={(e) => updateContent("description", e.target.value)}
                  rows={2}
                  placeholder="Soutenez mes créations avec un café via Orange Money ou MTN MoMo ❤️"
                  className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm resize-none"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Montants proposés (FCFA, séparés par des virgules)
                </label>
                <Input
                  value={
                    ((form.content?.amounts as number[]) || [500, 1000, 2500, 5000]).join(
                      ", ",
                    )
                  }
                  onChange={(e) => {
                    const parsed = e.target.value
                      .split(",")
                      .map((v) => parseInt(v.trim(), 10))
                      .filter((n) => !isNaN(n) && n > 0);
                    updateContent(
                      "amounts",
                      parsed.length > 0 ? parsed : [500, 1000, 2500, 5000],
                    );
                  }}
                  placeholder="500, 1000, 2500, 5000"
                  className="rounded-xl"
                />
              </div>
            </div>
          )}

          {block.type === "countdown" && (
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Date et heure cible
                </label>
                <Input
                  type="datetime-local"
                  value={(form.content?.target_date as string) || ""}
                  onChange={(e) => updateContent("target_date", e.target.value)}
                  className="rounded-xl"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Description de l'événement
                </label>
                <Input
                  value={(form.content?.subtitle as string) || ""}
                  onChange={(e) => updateContent("subtitle", e.target.value)}
                  placeholder="Ex: Lancement de ma nouvelle formation !"
                  className="rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium text-foreground mb-1 block">
                    Texte du bouton (optionnel)
                  </label>
                  <Input
                    value={(form.content?.cta_text as string) || ""}
                    onChange={(e) => updateContent("cta_text", e.target.value)}
                    placeholder="Réserver ma place"
                    className="rounded-xl h-9 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-foreground mb-1 block">
                    Lien du bouton
                  </label>
                  <Input
                    value={(form.content?.cta_url as string) || ""}
                    onChange={(e) => updateContent("cta_url", e.target.value)}
                    placeholder="https://..."
                    className="rounded-xl h-9 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {block.type === "testimonials" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">
                  Avis clients
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const items =
                      (form.content?.items as Array<{
                        author: string;
                        role: string;
                        comment: string;
                        rating: number;
                      }>) || [];
                    updateContent("items", [
                      ...items,
                      {
                        author: "",
                        role: "Client vérifié",
                        comment: "",
                        rating: 5,
                      },
                    ]);
                  }}
                  className="flex items-center gap-1 text-xs font-bold text-primary"
                >
                  <Plus className="w-3.5 h-3.5" /> Ajouter un avis
                </button>
              </div>
              {(
                (form.content?.items as Array<{
                  author: string;
                  role: string;
                  comment: string;
                  rating: number;
                }>) || []
              ).map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-muted/30 border border-border/50 space-y-2 relative"
                >
                  <button
                    type="button"
                    onClick={() => {
                      const items = [
                        ...((form.content?.items as Array<any>) || []),
                      ];
                      items.splice(idx, 1);
                      updateContent("items", items);
                    }}
                    className="absolute top-2 right-2 p-1 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <div className="grid grid-cols-2 gap-2 pr-6">
                    <Input
                      value={item.author}
                      onChange={(e) => {
                        const items = [
                          ...((form.content?.items as Array<any>) || []),
                        ];
                        items[idx] = { ...items[idx], author: e.target.value };
                        updateContent("items", items);
                      }}
                      placeholder="Nom du client"
                      className="h-8 text-xs rounded-lg"
                    />
                    <Input
                      value={item.role || ""}
                      onChange={(e) => {
                        const items = [
                          ...((form.content?.items as Array<any>) || []),
                        ];
                        items[idx] = { ...items[idx], role: e.target.value };
                        updateContent("items", items);
                      }}
                      placeholder="Rôle / Ville"
                      className="h-8 text-xs rounded-lg"
                    />
                  </div>
                  <textarea
                    value={item.comment}
                    onChange={(e) => {
                      const items = [
                        ...((form.content?.items as Array<any>) || []),
                      ];
                      items[idx] = { ...items[idx], comment: e.target.value };
                      updateContent("items", items);
                    }}
                    rows={2}
                    placeholder="Commentaire du client..."
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs resize-none"
                  />
                </div>
              ))}
            </div>
          )}

          {block.type === "faq" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">
                  Questions / Réponses
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const items =
                      (form.content?.items as Array<{
                        question: string;
                        answer: string;
                      }>) || [];
                    updateContent("items", [
                      ...items,
                      { question: "", answer: "" },
                    ]);
                  }}
                  className="flex items-center gap-1 text-xs font-bold text-primary"
                >
                  <Plus className="w-3.5 h-3.5" /> Ajouter une question
                </button>
              </div>
              {(
                (form.content?.items as Array<{
                  question: string;
                  answer: string;
                }>) || []
              ).map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-muted/30 border border-border/50 space-y-2 relative"
                >
                  <button
                    type="button"
                    onClick={() => {
                      const items = [
                        ...((form.content?.items as Array<any>) || []),
                      ];
                      items.splice(idx, 1);
                      updateContent("items", items);
                    }}
                    className="absolute top-2 right-2 p-1 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <Input
                    value={item.question}
                    onChange={(e) => {
                      const items = [
                        ...((form.content?.items as Array<any>) || []),
                      ];
                      items[idx] = { ...items[idx], question: e.target.value };
                      updateContent("items", items);
                    }}
                    placeholder="Question fréquente..."
                    className="h-8 text-xs rounded-lg pr-7"
                  />
                  <textarea
                    value={item.answer}
                    onChange={(e) => {
                      const items = [
                        ...((form.content?.items as Array<any>) || []),
                      ];
                      items[idx] = { ...items[idx], answer: e.target.value };
                      updateContent("items", items);
                    }}
                    rows={2}
                    placeholder="Réponse..."
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs resize-none"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Vertical Size Control for every block */}
          <div className="pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">
                Taille verticale du bloc
              </label>
              <span className="font-mono text-[11px] text-light-on-surface-variant">
                Hauteur sur le portfolio
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {BLOCK_SIZE_OPTIONS.map((opt) => {
                const currentSize =
                  (form.content?.block_size as string) || "normal";
                const active = currentSize === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateContent("block_size", opt.id)}
                    className={`py-2 px-1.5 rounded-lg border text-center transition-colors ${
                      active
                        ? "bg-light-primary text-light-on-primary border-light-primary dark:bg-dark-primary dark:text-dark-on-primary dark:border-dark-primary"
                        : "bg-light-surface-container-low/60 dark:bg-dark-surface-container-low border-light-outline-variant/70 dark:border-dark-outline-variant text-light-on-surface-variant hover:border-light-primary"
                    }`}
                  >
                    <span className="block font-mono text-xs font-bold leading-none">
                      {opt.short}
                    </span>
                    <span className="block text-[10px] mt-1 leading-none">
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="p-5 border-t border-light-outline-variant/60 dark:border-dark-outline-variant flex gap-3">
          <Button
            onClick={() => onSave(form)}
            className="flex-1 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary font-label text-label-lg"
          >
            <Check className="w-4 h-4 mr-2" /> Sauvegarder
          </Button>
          <Button
            variant="ghost"
            onClick={onClose}
            className="rounded-full font-label text-label-lg"
          >
            Annuler
          </Button>
        </div>
      </div>
    </div>
  );
}

function BlockPreview({ block }: { block: PageBlock }) {
  const def = BLOCK_TYPES.find((b) => b.type === block.type);
  const c = block.content as Record<string, unknown>;

  if (block.type === "heading") {
    return (
      <div className="py-2">
        {c.text && (
          <p className="font-dm font-bold text-base text-foreground">
            {c.text as string}
          </p>
        )}
        {c.subtitle && (
          <p className="text-sm text-muted-foreground">
            {c.subtitle as string}
          </p>
        )}
      </div>
    );
  }
  if (block.type === "divider") {
    const style = (c.style as string) || "solid";
    return (
      <div
        className={`my-2 border-t border-border/50 ${style === "dashed" ? "border-dashed" : style === "dotted" ? "border-dotted" : ""}`}
      />
    );
  }
  if (block.type === "social_icons") {
    const networks = [
      "facebook",
      "instagram",
      "twitter",
      "tiktok",
      "youtube",
      "linkedin",
      "whatsapp",
      "snapchat",
      "discord",
      "telegram",
      "pinterest",
      "github",
    ];
    const filled = networks.filter((n) => c[n] && String(c[n]).trim() !== "");
    return (
      <div className="flex flex-wrap gap-2 py-1">
        {filled.length === 0 ? (
          <span className="text-xs text-muted-foreground">
            Aucun réseau configuré
          </span>
        ) : (
          filled.map((n) => {
            const raw = String(c[n]);
            const href = formatSocialUrl(n, raw);
            return (
              <a
                key={n}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                title={PLATFORM_LABELS[n] || n}
                className="w-9 h-9 rounded-full flex items-center justify-center shadow-sm hover:scale-110 transition-transform cursor-pointer"
                style={{
                  backgroundColor: `${(PLATFORM_COLORS as Record<string, string>)[n] || "#999"}18`,
                }}
              >
                <SocialIcon platform={n} size={20} />
              </a>
            );
          })
        )}
      </div>
    );
  }
  if (block.type === "form") {
    return (
      <div className="space-y-2 py-1">
        <p className="text-xs font-semibold text-foreground">
          {(c.formTitle as string) || "Formulaire de contact"}
        </p>
        <div className="h-7 rounded-lg bg-muted/50 border border-border/50 text-xs px-3 flex items-center text-muted-foreground">
          Nom complet
        </div>
        <div className="h-7 rounded-lg bg-muted/50 border border-border/50 text-xs px-3 flex items-center text-muted-foreground">
          Email
        </div>
        <div className="h-7 rounded-lg bg-primary/10 border border-primary/20 text-xs px-3 flex items-center justify-center text-primary font-medium">
          Envoyer
        </div>
      </div>
    );
  }
  if (
    block.type === "video" ||
    block.type === "music" ||
    block.type === "podcast"
  ) {
    return (
      <div className="flex items-center gap-3 py-1">
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${def?.iconBg || "bg-muted"}`}
        >
          {def && <def.Icon className={`w-6 h-6 ${def.iconColor}`} />}
        </div>
        <div>
          <p className="text-xs font-medium text-foreground">
            {block.title || def?.label}
          </p>
          <p className="text-xs text-muted-foreground truncate max-w-[180px]">
            {(c.url as string) || "URL non configurée"}
          </p>
        </div>
      </div>
    );
  }
  if (block.type === "shop_item") {
    const clientPrice = c.price ? computeDepositBreakdown(c.price as number).totalToPay : 0;
    return (
      <div className="flex items-center gap-3 py-1">
        {c.image_url ? (
          <img
            src={c.image_url as string}
            alt=""
            className="w-12 h-12 rounded-xl object-cover flex-shrink-0"
          />
        ) : (
          <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
            <ShoppingBag className="w-5 h-5 text-emerald-600" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-foreground truncate">
            {(c.name as string) || "Article"}
          </p>
          <p className="text-[10px] text-primary font-bold">
            {clientPrice.toLocaleString("fr-FR")} XAF
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 py-1">
      {def && <def.Icon className={`w-4 h-4 ${def.iconColor}`} />}
      <span className="text-xs text-muted-foreground">{def?.desc}</span>
    </div>
  );
}

function LivePreviewBlock({ block }: { block: PageBlock }) {
  const def = BLOCK_TYPES.find((b) => b.type === block.type);
  const c = (block.content || {}) as Record<string, unknown>;
  const blockSize = (c.block_size as BlockVerticalSize) || "normal";
  const sizePadClass =
    blockSize === "compact"
      ? "py-0"
      : blockSize === "large"
        ? "py-2"
        : blockSize === "xl"
          ? "py-3.5"
          : "";

  if (block.type === "heading") {
    const headingText = (c.text as string) || block.title;
    return (
      <div className="text-center py-1">
        {headingText && (
          <p className="font-dm font-bold text-xs text-foreground">
            {headingText}
          </p>
        )}
        {c.subtitle && (
          <p className="text-[10px] text-muted-foreground">
            {c.subtitle as string}
          </p>
        )}
      </div>
    );
  }

  if (block.type === "divider") {
    const style = (c.style as string) || "solid";
    return (
      <div
        className={`my-1 border-t border-border/40 ${style === "dashed" ? "border-dashed" : style === "dotted" ? "border-dotted" : ""}`}
      />
    );
  }

  if (block.type === "social_icons") {
    const networks = [
      "facebook",
      "instagram",
      "twitter",
      "tiktok",
      "youtube",
      "linkedin",
      "whatsapp",
      "snapchat",
      "discord",
      "telegram",
      "pinterest",
      "github",
    ];
    const filled = networks.filter((n) => c[n] && String(c[n]).trim() !== "");
    if (filled.length === 0)
      return (
        <p className="text-[10px] text-muted-foreground text-center">
          Aucun réseau configuré
        </p>
      );
    return (
      <div className="flex flex-wrap justify-center gap-1.5 py-1">
        {filled.map((n) => {
          const raw = String(c[n]);
          const href = formatSocialUrl(n, raw);
          return (
            <a
              key={n}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              title={PLATFORM_LABELS[n] || n}
              className="w-7 h-7 rounded-full flex items-center justify-center shadow-sm hover:scale-110 transition-transform"
              style={{
                backgroundColor: `${(PLATFORM_COLORS as Record<string, string>)[n] || "#999"}18`,
              }}
            >
              <SocialIcon platform={n} size={14} />
            </a>
          );
        })}
      </div>
    );
  }

  if (block.type === "text") {
    return (
      <div className="rounded-xl border border-border/40 bg-secondary/20 p-2.5">
        {block.title && (
          <p className="font-dm font-semibold text-[10px] text-foreground mb-1">
            {block.title}
          </p>
        )}
        <p className="text-[10px] text-foreground/70 leading-snug line-clamp-3">
          {(c.text as string) || "..."}
        </p>
      </div>
    );
  }

  if (block.type === "form") {
    return (
      <div className="rounded-xl border border-border/40 bg-secondary/20 p-2.5 space-y-1.5">
        <p className="text-[10px] font-semibold text-foreground">
          {(c.formTitle as string) || "Formulaire"}
        </p>
        <div className="h-5 rounded-md bg-muted/50 border border-border/30 text-[8px] px-2 flex items-center text-muted-foreground">
          Nom
        </div>
        <div className="h-5 rounded-md bg-muted/50 border border-border/30 text-[8px] px-2 flex items-center text-muted-foreground">
          Email
        </div>
        <div className="h-5 rounded-md bg-primary/10 border border-primary/20 text-[8px] px-2 flex items-center justify-center text-primary font-medium">
          Envoyer
        </div>
      </div>
    );
  }

  if (
    block.type === "video" ||
    block.type === "music" ||
    block.type === "podcast"
  ) {
    const url = c.url as string;
    // YouTube thumbnail preview
    if (block.type === "video" && url) {
      const ytMatch = url.match(
        /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/,
      );
      if (ytMatch) {
        return (
          <div className="rounded-xl overflow-hidden border border-border/40">
            <div className="relative aspect-video">
              <img
                src={`https://img.youtube.com/vi/${ytMatch[1]}/mqdefault.jpg`}
                alt=""
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center">
                  <div className="w-0 h-0 border-t-[5px] border-b-[5px] border-l-[8px] border-t-transparent border-b-transparent border-l-white ml-0.5" />
                </div>
              </div>
            </div>
            <div className="p-2">
              <p className="text-[10px] font-medium text-foreground truncate">
                {block.title || "Vidéo"}
              </p>
            </div>
          </div>
        );
      }
    }
    // Spotify embed preview
    if ((block.type === "music" || block.type === "podcast") && url) {
      const spMatch = url.match(
        /spotify\.com\/(track|album|playlist|episode)\/([A-Za-z0-9]+)/,
      );
      if (spMatch) {
        return (
          <div className="rounded-xl overflow-hidden border border-border/40">
            <iframe
              src={`https://open.spotify.com/embed/${spMatch[1]}/${spMatch[2]}?utm_source=generator&theme=0`}
              width="100%"
              height="80"
              allow="encrypted-media"
              loading="lazy"
              className="block"
              style={{ border: 0 }}
            />
          </div>
        );
      }
    }
    return (
      <div className="flex items-center gap-2 p-2.5 rounded-xl border border-border/40 bg-secondary/20">
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${def?.iconBg || "bg-muted"}`}
        >
          {def && <def.Icon className={`w-4 h-4 ${def.iconColor}`} />}
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-medium text-foreground truncate">
            {block.title || def?.label}
          </p>
          <p className="text-[9px] text-muted-foreground truncate">
            {(url as string) || "Non configuré"}
          </p>
        </div>
      </div>
    );
  }

  if (block.type === "youtube_sub") {
    return (
      <div className="flex items-center justify-center gap-2 p-2.5 rounded-xl border border-border/40 bg-red-50 dark:bg-red-500/10">
        <Youtube className="w-4 h-4 text-red-500" />
        <span className="text-[10px] font-semibold text-red-600 dark:text-red-400">
          S'abonner — {(c.channelName as string) || "YouTube"}
        </span>
      </div>
    );
  }

  if (block.type === "tiktok" || block.type === "instagram") {
    return (
      <div className="flex items-center gap-2 p-2.5 rounded-xl border border-border/40 bg-secondary/20">
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${def?.iconBg || "bg-muted"}`}
        >
          {def && <def.Icon className={`w-4 h-4 ${def.iconColor}`} />}
        </div>
        <div>
          <p className="text-[10px] font-medium text-foreground">
            {def?.label}
          </p>
          <p className="text-[9px] text-muted-foreground">
            @{(c.username as string) || "..."}
          </p>
        </div>
      </div>
    );
  }

  if (block.type === "shop_item") {
    const clientPrice = c.price ? computeDepositBreakdown(c.price as number).totalToPay : 0;
    const TypeIcon =
      c.item_type === "service"
        ? Briefcase
        : c.item_type === "appointment"
          ? Calendar
          : Tag;
    return (
      <div className="rounded-xl overflow-hidden border border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20">
        {c.image_url ? (
          <img
            src={c.image_url as string}
            alt=""
            className="w-full h-16 object-cover"
          />
        ) : null}
        <div className="p-2 space-y-1">
          <div className="flex items-center gap-1">
            <TypeIcon className="w-2.5 h-2.5 text-emerald-600" />
            <span className="text-[8px] font-semibold text-emerald-700 uppercase">
              {(c.item_type as string) || "article"}
            </span>
          </div>
          {c.header_text && (
            <p className="text-[8px] text-muted-foreground truncate">
              {c.header_text as string}
            </p>
          )}
          <p className="text-[10px] font-bold text-foreground truncate">
            {(c.name as string) || "Article"}
          </p>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-primary">
              {clientPrice.toLocaleString("fr-FR")} XAF
            </span>
            <span className="px-2 py-0.5 rounded-md gradient-cta text-primary-foreground text-[8px] font-bold">
              {c.item_type === "appointment" ? "Réserver" : "Acheter"}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (block.type === "whatsapp_cta") {
    return (
      <div className="flex items-center justify-between p-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-emerald-500 text-white flex items-center justify-center flex-shrink-0">
            <MessageCircle className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold text-foreground truncate">
              {(c.button_text as string) || block.title || "WhatsApp"}
            </p>
            <p className="text-[8px] text-muted-foreground truncate">
              {(c.subtitle as string) || "Discussion directe"}
            </p>
          </div>
        </div>
        <span className="px-2 py-0.5 rounded-md bg-emerald-500 text-white text-[8px] font-bold">
          Écrire
        </span>
      </div>
    );
  }

  if (block.type === "tip_jar") {
    return (
      <div className="p-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 space-y-1.5">
        <div className="flex items-center gap-1.5">
          <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
          <p className="text-[10px] font-bold text-foreground truncate">
            {block.title || "Pourboire Mobile Money"}
          </p>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {((c.amounts as number[]) || [500, 1000, 2500, 5000])
            .slice(0, 4)
            .map((amt) => (
              <div
                key={amt}
                className="py-1 rounded bg-background/80 text-center text-[8px] font-bold text-foreground"
              >
                {amt} F
              </div>
            ))}
        </div>
      </div>
    );
  }

  if (block.type === "countdown") {
    return (
      <div className="p-2.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 space-y-1.5">
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-indigo-500" />
          <p className="text-[10px] font-bold text-foreground truncate">
            {block.title || "Compte à rebours"}
          </p>
        </div>
        <div className="grid grid-cols-4 gap-1 text-center">
          {["02J", "14H", "35M", "12S"].map((u) => (
            <div
              key={u}
              className="py-1 rounded bg-background/80 text-[8px] font-bold text-foreground"
            >
              {u}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === "group") {
    const groupLinks = (c.links as GroupLinkItem[]) || [];
    return (
      <div className="p-2.5 rounded-xl border border-border/40 bg-secondary/20 space-y-1.5">
        <p className="text-[10px] font-bold text-foreground truncate">
          {block.title || "Groupe de liens"}
        </p>
        {groupLinks.slice(0, 3).map((l, i) => (
          <div
            key={i}
            className="px-2 py-1.5 rounded-lg bg-background/80 border border-border/40 text-[9px] font-semibold text-foreground flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {l.icon_url ? (
                <img
                  src={l.icon_url}
                  alt=""
                  className="w-5 h-5 rounded-md object-cover shrink-0 border border-border/50 bg-white"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <div className="w-5 h-5 rounded-md bg-cobalt-soft/70 text-light-primary flex items-center justify-center shrink-0">
                  <Link2 className="w-2.5 h-2.5" />
                </div>
              )}
              <span className="truncate">{l.title || "Lien"}</span>
            </div>
            <ExternalLink className="w-2.5 h-2.5 text-muted-foreground flex-shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  if (block.type === "testimonials") {
    const items =
      (c.items as Array<{
        author: string;
        role?: string;
        comment: string;
        rating?: number;
      }>) || [];
    return (
      <div className="p-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 space-y-1.5">
        <div className="flex items-center gap-1.5">
          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
          <p className="text-[10px] font-bold text-foreground truncate">
            {block.title || "Avis clients"}
          </p>
        </div>
        {items.slice(0, 1).map((it, i) => (
          <div key={i} className="p-2 rounded-lg bg-background/80 text-[9px]">
            <p className="italic text-foreground/80 line-clamp-2">
              “{it.comment || "Excellent service !"}”
            </p>
            <p className="font-bold text-foreground mt-1">
              — {it.author || "Client"}
            </p>
          </div>
        ))}
      </div>
    );
  }

  if (block.type === "faq") {
    const items =
      (c.items as Array<{ question: string; answer: string }>) || [];
    return (
      <div className="p-2.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 space-y-1">
        <div className="flex items-center gap-1.5">
          <HelpCircle className="w-3.5 h-3.5 text-cyan-500" />
          <p className="text-[10px] font-bold text-foreground truncate">
            {block.title || "Questions fréquentes"}
          </p>
        </div>
        {items.slice(0, 2).map((it, i) => (
          <div
            key={i}
            className="px-2 py-1 rounded bg-background/80 text-[9px] font-medium text-foreground truncate"
          >
            • {it.question || "Question"}
          </div>
        ))}
      </div>
    );
  }

  // Fallback
  return (
    <div
      className={`flex items-center gap-2 px-2 rounded-xl border border-border/40 bg-secondary/20 ${
        blockSize === "compact"
          ? "py-1.5"
          : blockSize === "large"
            ? "py-3.5"
            : blockSize === "xl"
              ? "py-5"
              : "py-2"
      } ${sizePadClass}`}
    >
      {def && <def.Icon className={`w-3.5 h-3.5 ${def.iconColor}`} />}
      <span className="text-[10px] text-muted-foreground">
        {block.title || def?.label || "Bloc"}
      </span>
    </div>
  );
}

export default function DashboardPage({
  profile,
  onUpdate,
  initialSection = "blocks",
}: Props) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState<"profile" | "blocks">(
    initialSection,
  );
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [downloadingMedia, setDownloadingMedia] = useState<
    "avatar" | "cover" | null
  >(null);
  const [coverImgErr, setCoverImgErr] = useState(false);
  const [avatarImgErr, setAvatarImgErr] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  const [form, setForm] = useState({
    display_name: profile?.display_name || "",
    username: profile?.username || "",
    bio: profile?.bio || "",
    website: profile?.website || "",
    avatar_url: profile?.avatar_url || "",
    cover_url:
      ((profile as Record<string, unknown>)?.cover_url as string) || "",
  });

  useEffect(() => {
    setCoverImgErr(false);
  }, [form.cover_url]);

  useEffect(() => {
    setAvatarImgErr(false);
  }, [form.avatar_url]);

  // Keep form in sync when profile changes
  useEffect(() => {
    if (profile) {
      setForm({
        display_name: profile.display_name || "",
        username: profile.username || "",
        bio: profile.bio || "",
        website: profile.website || "",
        avatar_url: profile.avatar_url || "",
        cover_url: ((profile as any)?.cover_url as string) || "",
      });
    }
  }, [
    profile?.id,
    profile?.display_name,
    profile?.username,
    profile?.bio,
    profile?.website,
    profile?.avatar_url,
    (profile as any)?.cover_url,
  ]);

  // Blocks state
  const [blocks, setBlocks] = useState<PageBlock[]>([]);
  const [blocksLoading, setBlocksLoading] = useState(true);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockSearch, setBlockSearch] = useState("");
  const [blockCategory, setBlockCategory] = useState<Exclude<BlockCategory, "general">>("all");
  const [editingBlock, setEditingBlock] = useState<Partial<PageBlock> | null>(
    null,
  );
  const [deletingBlockId, setDeletingBlockId] = useState<string | null>(null);

  // Links state for live phone preview
  const [links, setLinks] = useState<any[]>([]);
  const [mobileTab, setMobileTab] = useState<"editor" | "preview">("editor");

  useEffect(() => {
    if (searchParams.get("add") === "1") {
      setShowBlockModal(true);
      const next = new URLSearchParams(searchParams);
      next.delete("add");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const profileUrl = profile?.username
    ? `${window.location.origin}/u/${profile.username}`
    : null;

  useEffect(() => {
    if (!profile) return;
    const loadBlocks = () => {
      supabase
        .from("page_blocks")
        .select("*")
        .eq("profile_id", profile.id)
        .order("position", { ascending: true })
        .then(({ data }) => {
          if (data && Array.isArray(data)) {
            setBlocks(data as PageBlock[]);
          }
          setBlocksLoading(false);
        });
    };
    loadBlocks();

    const loadLinks = () => {
      supabase
        .from("profile_links")
        .select("*")
        .eq("profile_id", profile.id)
        .eq("is_active", true)
        .order("position", { ascending: true })
        .then(({ data }) => {
          if (data && Array.isArray(data)) {
            setLinks(data);
          }
        });
    };
    loadLinks();

    // Realtime subscription for instant updates
    const channel = supabase
      .channel(`page_blocks_${profile.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "page_blocks",
          filter: `profile_id=eq.${profile.id}`,
        },
        () => {
          loadBlocks();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "profile_links",
          filter: `profile_id=eq.${profile.id}`,
        },
        () => {
          loadLinks();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id]);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      const updates = {
        display_name: form.display_name,
        username: form.username,
        bio: form.bio,
        website: form.website,
        avatar_url: form.avatar_url || null,
        cover_url: form.cover_url || null,
      };
      await onUpdate(updates as Partial<Profile>);
      toast({ title: "Profil mis à jour et enregistré" });
    } catch (err: any) {
      toast({
        title: "Erreur de sauvegarde",
        description: err?.message || "Impossible d'enregistrer les modifications",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const copyUrl = () => {
    if (!profileUrl) return;
    navigator.clipboard.writeText(profileUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    if (file.size > 12 * 1024 * 1024) {
      toast({
        title: "Fichier trop volumineux",
        description: "La taille maximale autorisée est de 12 Mo.",
        variant: "destructive",
      });
      e.target.value = "";
      return;
    }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${profile.user_id}/avatar.${ext}`;
      const { data: uploadRes, error } = await supabase.storage
        .from("avatars")
        .upload(path, file, { upsert: true });
      if (error) {
        toast({
          title: "Erreur d'importation",
          description: error.message,
          variant: "destructive",
        });
        return;
      }
      const publicUrl =
        (uploadRes as any)?.publicUrl ||
        supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
      const avatarUrl =
        publicUrl.startsWith("data:") || publicUrl.startsWith("blob:")
          ? publicUrl
          : publicUrl + (publicUrl.includes("?") ? "" : `?t=${Date.now()}`);
      setForm((f) => ({ ...f, avatar_url: avatarUrl }));
      await onUpdate({ avatar_url: avatarUrl });
      toast({ title: "Photo de profil mise à jour" });
    } catch (err: any) {
      toast({
        title: "Erreur lors de l'importation",
        description:
          err?.message || "Veuillez réessayer avec une image JPG, PNG ou WebP.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleRemoveAvatar = async () => {
    if (!profile) return;
    setForm((f) => ({ ...f, avatar_url: "" }));
    await onUpdate({ avatar_url: null } as unknown as Partial<Profile>);
    toast({ title: "Photo de profil retirée" });
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    if (file.size > 15 * 1024 * 1024) {
      toast({
        title: "Fichier trop volumineux",
        description: "La taille maximale autorisée est de 15 Mo.",
        variant: "destructive",
      });
      e.target.value = "";
      return;
    }
    setUploadingCover(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${profile.user_id}/cover.${ext}`;
      const { data: uploadRes, error } = await supabase.storage
        .from("covers")
        .upload(path, file, { upsert: true });
      if (error) {
        toast({
          title: "Erreur d'importation",
          description: error.message,
          variant: "destructive",
        });
        return;
      }
      const publicUrl =
        (uploadRes as any)?.publicUrl ||
        supabase.storage.from("covers").getPublicUrl(path).data.publicUrl;
      const coverUrl =
        publicUrl.startsWith("data:") || publicUrl.startsWith("blob:")
          ? publicUrl
          : publicUrl + (publicUrl.includes("?") ? "" : `?t=${Date.now()}`);
      setForm((f) => ({ ...f, cover_url: coverUrl }));
      await onUpdate({ cover_url: coverUrl } as Partial<Profile>);
      toast({ title: "Photo de couverture mise à jour" });
    } catch (err: any) {
      toast({
        title: "Erreur lors de l'importation",
        description:
          err?.message || "Veuillez réessayer avec une image JPG, PNG ou WebP.",
        variant: "destructive",
      });
    } finally {
      setUploadingCover(false);
      e.target.value = "";
    }
  };

  const handleRemoveCover = async () => {
    if (!profile) return;
    setForm((f) => ({ ...f, cover_url: "" }));
    await onUpdate({ cover_url: null } as unknown as Partial<Profile>);
    toast({ title: "Photo de couverture retirée" });
  };

  const handleDownloadMedia = async (type: "avatar" | "cover") => {
    const url = type === "avatar" ? form.avatar_url : form.cover_url;
    if (!url) return;
    setDownloadingMedia(type);
    const ok = await downloadMediaFile(
      url,
      `${form.username || "avylink"}-${type}.jpg`,
    );
    setDownloadingMedia(null);
    if (ok) {
      toast({
        title:
          type === "avatar"
            ? "Photo de profil téléchargée"
            : "Photo de couverture téléchargée",
      });
    } else {
      toast({
        title: "Téléchargement impossible",
        description: "Ce fichier média ne peut pas être exporté directement.",
        variant: "destructive",
      });
    }
  };

  const addBlock = (type: string) => {
    const blockDef = BLOCK_TYPES.find((b) => b.type === type);
    if ((blockDef as any)?.businessOnly && profile?.plan !== "business") {
      toast({
        title: "Plan Business Requis (5 850 FCFA)",
        description:
          "L'e-commerce, les packs de formation et les fichiers lourds sont réservés au Plan Business.",
        variant: "destructive",
      });
      navigate("/dashboard/abonnement");
      return;
    }
    if (blockDef?.premium && profile?.plan === "free") {
      toast({
        title: "Fonctionnalité Premium",
        description: "Passe au plan Premium pour utiliser ce bloc.",
        variant: "destructive",
      });
      return;
    }

    const defaultContents: Record<string, Record<string, unknown>> = {
      heading: { text: "", subtitle: "" },
      text: { text: "" },
      divider: { style: "solid" },
      form: {
        formTitle: "Contactez-moi",
        successMessage: "Merci, je vous réponds très vite !",
        includeMessage: true,
      },
      group: {
        description: "",
        links: [{ title: "Mon lien principal", url: "https://" }],
      },
      testimonials: {
        items: [
          {
            author: "Client satisfait",
            role: "Client vérifié",
            comment: "Service rapide et professionnel, je recommande à 100% !",
            rating: 5,
          },
        ],
      },
      faq: {
        items: [
          {
            question: "Comment passer commande ou réserver ?",
            answer:
              "Cliquez directement sur l'offre souhaitée ou contactez-moi via le bouton WhatsApp.",
          },
        ],
      },
      tip_jar: {
        description:
          "Soutenez mes créations avec un pourboire via Orange Money ou MTN MoMo",
        amounts: [500, 1000, 2500, 5000],
      },
      countdown: {
        target_date: new Date(Date.now() + 3 * 86400000)
          .toISOString()
          .slice(0, 16),
        subtitle: "Offre spéciale à durée limitée",
        cta_text: "En profiter maintenant",
        cta_url: "",
      },
      whatsapp_cta: {
        phone: "",
        button_text: "Discuter sur WhatsApp",
        subtitle: "Réponse rapide garantie",
        message: "Bonjour ! Je viens de visiter votre page AvyLink.",
      },
      shop_item: {
        item_type: "article",
        name: "",
        price: 5000,
        description: "",
        seller_name: profile?.display_name || "",
      },
    };

    setEditingBlock({
      type,
      title: "",
      content: defaultContents[type] || {},
      position: blocks.length,
      is_active: true,
    });
    setShowBlockModal(false);
  };

  const syncShopItem = async (
    content: Record<string, unknown>,
    existingId?: string | null,
  ) => {
    if (!profile) return content;
    const payload: any = {
      profile_id: profile.id,
      name: (content.name as string) || "Article",
      description: (content.description as string) || null,
      price: (content.price as number) || 0,
      currency: "XAF",
      image_url: (content.image_url as string) || null,
      item_type: (content.item_type as string) || "article",
      redirect_url: (content.redirect_url as string) || null,
      seller_name:
        (content.seller_name as string) || profile.display_name || null,
      seller_phone: (content.seller_phone as string) || null,
      seller_email: (content.seller_email as string) || null,
      header_text: (content.header_text as string) || null,
      download_url: (content.download_url as string) || null,
      file_size: (content.file_size as string) || null,
      is_active: true,
    };
    if (existingId) {
      const { data } = await supabase
        .from("store_items")
        .update(payload)
        .eq("id", existingId)
        .select()
        .single();
      return { ...content, store_item_id: data?.id || existingId };
    }
    const { data } = await supabase
      .from("store_items")
      .insert(payload)
      .select()
      .single();
    return { ...content, store_item_id: data?.id };
  };

  const saveBlock = async (data: Partial<PageBlock>) => {
    if (!profile) return;
    let content = { ...((data.content || {}) as Record<string, unknown>) };

    // Ensure heading/text blocks work seamlessly even if user only typed into "Titre du bloc"
    if (
      (data.type === "heading" || data.type === "text") &&
      !String(content.text || "").trim() &&
      data.title?.trim()
    ) {
      content.text = data.title.trim();
    }

    if (data.type === "shop_item") {
      if (!String(content.name || "").trim() && data.title?.trim()) {
        content.name = data.title.trim();
      }
      content = await syncShopItem(
        content,
        content.store_item_id as string | undefined,
      );
    }

    if (data.type === "social_icons") {
      const normalized: Record<string, unknown> = { ...content };
      for (const [key, val] of Object.entries(content)) {
        if (typeof val === "string" && val.trim()) {
          normalized[key] = formatSocialUrl(key, val.trim());
        }
      }
      content = normalized;
    }

    if (data.id) {
      // Optimistic update so it immediately reflects in the mockup and blocks list
      setBlocks((prev) =>
        prev.map((b) =>
          b.id === data.id
            ? ({
                ...b,
                title: data.title !== undefined ? data.title : b.title,
                content: content as Record<string, string | number | boolean | null>,
                is_active: data.is_active !== undefined ? data.is_active : b.is_active,
              } as PageBlock)
            : b,
        ),
      );
      setEditingBlock(null);
      toast({ title: "Bloc mis à jour !" });

      try {
        const { data: updated } = await supabase
          .from("page_blocks")
          .update({
            title: data.title,
            content: content as Record<string, string | number | boolean | null>,
            is_active: data.is_active,
          })
          .eq("id", data.id)
          .select()
          .single();
        if (updated) {
          setBlocks((prev) =>
            prev.map((b) => (b.id === data.id ? (updated as PageBlock) : b)),
          );
        }
      } catch (err) {
        console.error("Error saving block update:", err);
      }
    } else {
      // Optimistic insert with consistent ID between client and Firestore
      const tempId =
        "block_" +
        Date.now() +
        "_" +
        Math.random().toString(36).substring(2, 7);
      const newBlock: PageBlock = {
        id: tempId,
        profile_id: profile.id,
        type: data.type!,
        title: data.title || (content.name as string) || null,
        content: content as Record<string, string | number | boolean | null>,
        position: blocks.length,
        is_active: true,
        created_at: new Date().toISOString(),
      };

      setBlocks((prev) => [...prev, newBlock]);
      setEditingBlock(null);
      toast({ title: "Bloc ajouté avec succès !" });

      try {
        const { data: created } = await supabase
          .from("page_blocks")
          .insert([
            {
              id: tempId,
              profile_id: profile.id,
              type: data.type!,
              title: data.title || (content.name as string) || null,
              content: content as Record<
                string,
                string | number | boolean | null
              >,
              position: blocks.length,
              is_active: true,
            },
          ])
          .select()
          .single();

        if (created) {
          const item = Array.isArray(created) ? created[0] : created;
          if (item && item.id) {
            setBlocks((prev) =>
              prev.map((b) => (b.id === tempId ? (item as PageBlock) : b)),
            );
          }
        }
      } catch (err) {
        console.error("Error inserting block into DB:", err);
      }
    }
  };

  const deleteBlock = async (id: string) => {
    setDeletingBlockId(id);
    const blk = blocks.find((b) => b.id === id);
    const storeItemId = (blk?.content as Record<string, unknown> | undefined)
      ?.store_item_id as string | undefined;

    // Optimistically remove from state immediately
    setBlocks((prev) => prev.filter((b) => b.id !== id));
    toast({ title: "Bloc supprimé" });

    try {
      await supabase.from("page_blocks").delete().eq("id", id);
      if (storeItemId) {
        await supabase.from("store_items").delete().eq("id", storeItemId);
      }
    } catch (err) {
      console.error("Error deleting block:", err);
    } finally {
      setDeletingBlockId(null);
    }
  };

  const toggleBlock = async (block: PageBlock) => {
    const newVal = !block.is_active;
    // Optimistic toggle
    setBlocks((prev) =>
      prev.map((b) => (b.id === block.id ? { ...b, is_active: newVal } : b)),
    );
    try {
      await supabase
        .from("page_blocks")
        .update({ is_active: newVal })
        .eq("id", block.id);
    } catch (err) {
      console.error("Error toggling block:", err);
    }
  };

  const quickUpdateBlockSize = async (
    block: PageBlock,
    nextSize: BlockVerticalSize,
  ) => {
    const nextContent = { ...(block.content || {}), block_size: nextSize };
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === block.id ? { ...b, content: nextContent } : b,
      ),
    );
    try {
      await supabase
        .from("page_blocks")
        .update({ content: nextContent })
        .eq("id", block.id);
      try {
        localStorage.setItem("avylink_realtime_ping", String(Date.now()));
      } catch {
        // ignore
      }
      const sizeLabel =
        BLOCK_SIZE_OPTIONS.find((s) => s.id === nextSize)?.label || nextSize;
      toast({
        title: `Taille du bloc : ${sizeLabel}`,
        description: "La hauteur du bloc a été mise à jour.",
      });
    } catch {
      toast({
        title: "Erreur",
        description: "Impossible de modifier la taille du bloc.",
        variant: "destructive",
      });
    }
  };

  const moveBlock = async (id: string, dir: "up" | "down") => {
    const idx = blocks.findIndex((b) => b.id === id);
    if (dir === "up" && idx <= 0) return;
    if (dir === "down" && (idx < 0 || idx >= blocks.length - 1)) return;
    const newBlocks = [...blocks];
    const swapIdx = dir === "up" ? idx - 1 : idx + 1;
    [newBlocks[idx], newBlocks[swapIdx]] = [newBlocks[swapIdx], newBlocks[idx]];
    const updated = newBlocks.map((b, i) => ({ ...b, position: i }));
    setBlocks(updated);
    await Promise.all(
      updated.map((b) =>
        supabase
          .from("page_blocks")
          .update({ position: b.position })
          .eq("id", b.id),
      ),
    );
    try {
      localStorage.setItem("avylink_realtime_ping", String(Date.now()));
    } catch {
      // ignore
    }
  };

  const filteredBlocksModal = BLOCK_TYPES.filter((bt) => {
    const matchesCat = blockCategory === "all" || bt.category === blockCategory;
    const q = blockSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      bt.label.toLowerCase().includes(q) ||
      (bt.shortLabel && bt.shortLabel.toLowerCase().includes(q)) ||
      bt.desc.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto space-y-5">
      <StudioTabs />

      {/* Section Switcher + Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
        <div>
          <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            {activeSection === "profile"
              ? "Paramètres du profil"
              : "Blocs & Contenu de la page"}
          </h1>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            {activeSection === "profile"
              ? "Gérez votre photo de profil, bannière, biographie, badge et visibilité."
              : "Organisez les sections, liens et modules affichés sur votre portfolio public."}
          </p>
        </div>

        <div className="inline-flex p-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/70 dark:border-dark-outline-variant shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              setActiveSection("profile");
              navigate("/dashboard/profil", { replace: true });
            }}
            className={`px-3.5 py-1.5 rounded-md font-label text-label-sm inline-flex items-center gap-1.5 transition-colors ${
              activeSection === "profile"
                ? "bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface shadow-xs"
                : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Paramètres du profil</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveSection("blocks");
              navigate("/dashboard/page", { replace: true });
            }}
            className={`px-3.5 py-1.5 rounded-md font-label text-label-sm inline-flex items-center gap-1.5 transition-colors ${
              activeSection === "blocks"
                ? "bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface shadow-xs"
                : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Blocs ({blocks.length})</span>
          </button>
        </div>
      </div>

      {/* PWA in-app installation banner */}
      <PWAInstallButton variant="banner" />

      {/* Mobile view toggle (Édition vs Aperçu en direct) */}
      <div className="flex lg:hidden items-center p-1 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant">
        <button
          type="button"
          onClick={() => setMobileTab("editor")}
          className={`flex-1 py-2 rounded-md font-label text-label-sm transition-colors flex items-center justify-center gap-1.5 ${
            mobileTab === "editor"
              ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm"
              : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
          }`}
        >
          {activeSection === "profile" ? (
            <User className="w-4 h-4" />
          ) : (
            <Layers className="w-4 h-4" />
          )}
          <span>
            {activeSection === "profile"
              ? "Éditer le profil"
              : `Blocs (${blocks.length})`}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("preview")}
          className={`flex-1 py-2 rounded-md font-label text-label-sm transition-colors flex items-center justify-center gap-1.5 ${
            mobileTab === "preview"
              ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm"
              : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
          }`}
        >
          <Smartphone className="w-4 h-4" />
          <span>Aperçu live</span>
        </button>
      </div>

      {/* Block type Bottom-Sheet / Modal */}
      {showBlockModal && (
        <div
          className="fixed inset-0 bg-obsidian/70 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center overflow-y-auto p-0 sm:p-4"
          onClick={() => setShowBlockModal(false)}
        >
          <div
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-t-2xl sm:rounded-xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Drag Handle */}
            <div className="w-10 h-1 rounded-full bg-light-outline-variant dark:bg-dark-outline-variant mx-auto mt-3 sm:hidden" />

            {/* Sheet Header */}
            <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant shrink-0">
              <h3 className="font-display text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface">
                Ajouter un bloc
              </h3>
              <button
                type="button"
                onClick={() => setShowBlockModal(false)}
                aria-label="Fermer"
                className="w-9 h-9 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-surface-container-low transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 pt-4 pb-2 space-y-3 shrink-0">
              {/* Search input */}
              <div className="relative">
                <Search className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={blockSearch}
                  onChange={(e) => setBlockSearch(e.target.value)}
                  placeholder="Rechercher parmi 19 blocs"
                  className="w-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/60 dark:border-dark-outline-variant pl-10 pr-4 py-2.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary"
                />
              </div>

              {/* Category Filters */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {BLOCK_CATEGORIES.map((cat) => {
                  const active = blockCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setBlockCategory(cat.id)}
                      className={`px-3.5 py-1.5 rounded-md font-label text-label-sm shrink-0 transition-colors ${
                        active
                          ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                          : "bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary"
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Block Grid */}
            <div className="px-5 pb-6 pt-2 grid grid-cols-3 sm:grid-cols-4 gap-2.5 overflow-y-auto flex-1">
              {filteredBlocksModal.map((bt) => (
                <button
                  key={bt.type}
                  type="button"
                  onClick={() => addBlock(bt.type)}
                  title={bt.desc}
                  className="relative p-2.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/70 dark:border-dark-outline-variant flex flex-col items-center justify-center gap-1.5 hover:border-light-primary dark:hover:border-dark-primary transition-colors text-center group"
                >
                  {bt.businessOnly ? (
                    <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-[9px] font-mono bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant">
                      Biz
                    </span>
                  ) : bt.premium ? (
                    <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-[9px] font-mono bg-cobalt-soft text-light-primary">
                      Pro
                    </span>
                  ) : null}
                  <div className="w-10 h-10 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-center border border-light-outline-variant/50 group-hover:border-light-primary/40 transition-colors">
                    <bt.Icon className="w-4.5 h-4.5 text-light-on-surface dark:text-dark-on-surface" strokeWidth={1.75} />
                  </div>
                  <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface leading-tight line-clamp-1">
                    {bt.shortLabel || bt.label}
                  </span>
                </button>
              ))}
              {filteredBlocksModal.length === 0 && (
                <p className="col-span-full text-center py-8 font-body text-body-sm text-light-on-surface-variant">
                  Aucun bloc ne correspond à « {blockSearch} ».
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Block editor */}
      {editingBlock && (
        <BlockEditor
          block={editingBlock}
          onSave={saveBlock}
          onClose={() => setEditingBlock(null)}
        />
      )}

      {/* 12-Column Responsive Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Editor */}
        <div
          className={`lg:col-span-7 space-y-5 min-w-0 ${
            mobileTab === "preview" ? "hidden lg:block" : "block"
          }`}
        >
          {/* Profile URL */}
          {profileUrl && (
            <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-4 flex flex-wrap items-center gap-2 sm:gap-3">
              <Globe className="w-4 h-4 text-light-primary dark:text-dark-primary flex-shrink-0" />
              <a
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface hover:text-light-primary transition-colors flex-1 truncate min-w-[140px]"
                title="Ouvrir mon portfolio public"
              >
                {profileUrl}
              </a>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={copyUrl}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-label-sm hover:border-light-primary border border-transparent transition-colors"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-success" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden xs:inline">
                    {copied ? "Copié" : "Copier"}
                  </span>
                </button>
                <a
                  href={profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-light-primary hover:bg-light-primary-container text-light-on-primary font-label text-label-sm transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Ouvrir</span>
                </a>
                <button
                  type="button"
                  onClick={() => setShowQRModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-sm hover:border-light-primary transition-colors"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">QR</span>
                </button>
              </div>
            </div>
          )}

          {activeSection === "profile" && (
            <>
              {/* Cover photo + Avatar Identity card */}
              <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant overflow-hidden">
                {/* Cover photo */}
                <div
                  onClick={() => !uploadingCover && coverInputRef.current?.click()}
                  className="relative h-36 sm:h-44 bg-obsidian/10 dark:bg-dark-surface-container-low group cursor-pointer overflow-hidden"
                >
                  {form.cover_url && !coverImgErr ? (
                    <img
                      src={form.cover_url}
                      alt="Couverture"
                      referrerPolicy="no-referrer"
                      onError={() => setCoverImgErr(true)}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <div className="w-10 h-10 rounded-lg bg-light-surface-container-lowest/90 dark:bg-dark-surface-container flex items-center justify-center border border-light-outline-variant/60">
                        <ImageIcon className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                      </div>
                      <p className="font-label text-label-sm">
                        Importer une bannière de couverture
                      </p>
                    </div>
                  )}

                  <div
                    className="absolute bottom-3 right-3 flex flex-wrap items-center justify-end gap-1.5 z-10"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {form.cover_url && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleDownloadMedia("cover")}
                          disabled={downloadingMedia === "cover"}
                          className="inline-flex items-center gap-1 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface px-2.5 py-1.5 rounded-lg font-label text-label-sm border border-light-outline-variant/70 hover:border-light-primary transition-colors"
                          title="Télécharger la photo de couverture"
                        >
                          {downloadingMedia === "cover" ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          <span className="hidden sm:inline">Télécharger</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveCover}
                          className="inline-flex items-center gap-1 bg-obsidian/85 hover:bg-obsidian text-on-obsidian px-2.5 py-1.5 rounded-lg font-label text-label-sm transition-colors"
                          title="Retirer la couverture"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Retirer</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => coverInputRef.current?.click()}
                      disabled={uploadingCover}
                      className="inline-flex items-center gap-1.5 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface px-3 py-1.5 rounded-lg font-label text-label-sm border border-light-outline-variant/70 shadow-sm hover:border-light-primary transition-colors"
                    >
                      {uploadingCover ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-light-primary" />
                      ) : (
                        <Camera className="w-3.5 h-3.5 text-light-primary dark:text-dark-primary" />
                      )}
                      <span>
                        {uploadingCover
                          ? "Import..."
                          : form.cover_url
                            ? "Changer"
                            : "Importer couverture"}
                      </span>
                    </button>
                  </div>
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleCoverUpload}
                  />
                </div>

                {/* Avatar + Actions */}
                <div className="px-5 pb-5">
                  <div className="flex flex-wrap items-end justify-between gap-4 -mt-9 mb-3 relative z-10">
                    <div className="flex items-end gap-3.5">
                      <div
                        onClick={() => !uploading && fileInputRef.current?.click()}
                        className="relative flex-shrink-0 cursor-pointer group"
                      >
                        {form.avatar_url && !avatarImgErr ? (
                          <img
                            src={form.avatar_url}
                            alt="Avatar"
                            referrerPolicy="no-referrer"
                            onError={() => setAvatarImgErr(true)}
                            className="w-20 h-20 rounded-full object-cover border-4 border-light-surface-container-lowest dark:border-dark-surface-container-lowest bg-light-surface-container-low shadow-sm"
                          />
                        ) : (
                          <div className="w-20 h-20 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center text-2xl font-display border-4 border-light-surface-container-lowest dark:border-dark-surface-container-lowest shadow-sm">
                            {(form.display_name || form.username || "U")[0].toUpperCase()}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            fileInputRef.current?.click();
                          }}
                          disabled={uploading}
                          className="absolute -bottom-0.5 -right-0.5 w-8 h-8 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shadow-sm border-2 border-light-surface-container-lowest hover:bg-light-primary-container transition-colors"
                          title="Changer la photo de profil"
                        >
                          {uploading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Camera className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleAvatarUpload}
                        />
                      </div>
                      <div className="pb-1">
                        <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface leading-tight">
                          {form.display_name || "Votre nom"}
                        </p>
                        {form.username && (
                          <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            @{form.username}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-label-sm hover:border-light-primary transition-colors"
                      >
                        {uploading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>{uploading ? "Import..." : "Photo de profil"}</span>
                      </button>

                      {form.avatar_url && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDownloadMedia("avatar")}
                            disabled={downloadingMedia === "avatar"}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-label-sm hover:border-light-primary transition-colors"
                            title="Télécharger la photo de profil"
                          >
                            {downloadingMedia === "avatar" ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                            <span className="hidden sm:inline">Télécharger</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleRemoveAvatar}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant hover:text-rose-accent hover:border-rose-accent/50 font-label text-label-sm transition-colors"
                            title="Retirer la photo de profil"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Compression HD automatique (JPG, PNG, WebP) — importation instantanée et téléchargement direct à tout moment.
                  </p>
                </div>
              </div>

              {/* Profile Info Form */}
              <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Informations du profil
                  </h3>
                  <button
                    type="button"
                    onClick={() => navigate("/dashboard/apparence")}
                    className="font-label text-label-sm text-light-primary hover:underline"
                  >
                    Personnaliser le design
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-1.5 block">
                      Nom affiché
                    </label>
                    <Input
                      value={form.display_name}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, display_name: e.target.value }))
                      }
                      placeholder="Amina Diallo"
                      className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant/60 dark:border-dark-outline-variant"
                    />
                  </div>
                  <div>
                    <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-1.5 block">
                      Nom d'utilisateur <span className="text-light-on-surface-variant">(URL)</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-light-on-surface-variant">
                        @
                      </span>
                      <Input
                        value={form.username}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            username: e.target.value
                              .toLowerCase()
                              .replace(/[^a-z0-9_]/g, ""),
                          }))
                        }
                        placeholder="amina"
                        className="pl-8 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant/60 dark:border-dark-outline-variant"
                      />
                    </div>
                    <p className="font-mono text-mono-sm text-light-on-surface-variant mt-1">
                      avylink.app/u/{form.username || "..."}
                    </p>
                  </div>
                </div>
                <div>
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-1.5 block">
                    Biographie
                  </label>
                  <textarea
                    value={form.bio}
                    onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                    placeholder="Présentez votre activité en quelques mots..."
                    rows={3}
                    maxLength={160}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-sm text-light-on-surface dark:text-dark-on-surface resize-none focus:outline-none focus:border-light-primary transition-colors"
                  />
                  <p className="font-mono text-mono-sm text-light-on-surface-variant text-right tabular-nums">
                    {form.bio.length}/160
                  </p>
                </div>
                <div>
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-1.5 block">
                    Site web principal
                  </label>
                  <Input
                    value={form.website}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, website: e.target.value }))
                    }
                    placeholder="https://votresite.com"
                    type="url"
                    className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant/60 dark:border-dark-outline-variant"
                  />
                </div>
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="w-full rounded-lg bg-light-primary hover:bg-light-primary-container text-light-on-primary font-label text-label-lg h-11"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Save className="w-4 h-4 mr-2" />
                  )}
                  {saving ? "Sauvegarde..." : "Enregistrer le profil"}
                </Button>
              </div>
            </>
          )}

          {activeSection === "blocks" && (
            <>
              {/* Quick Profile Shortcut + Quick Block Types Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate("/dashboard/liens")}
                  className="p-3 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface flex items-center gap-2 font-label text-label-sm hover:border-light-primary transition-colors"
                >
                  <Link2 className="w-4 h-4 text-light-primary shrink-0" />
                  <span>+ Lien</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock("shop_item")}
                  className="p-3 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface flex items-center gap-2 font-label text-label-sm hover:border-light-primary transition-colors"
                >
                  <ShoppingBag className="w-4 h-4 text-light-primary shrink-0" />
                  <span>+ Produit</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock("video")}
                  className="p-3 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface flex items-center gap-2 font-label text-label-sm hover:border-light-primary transition-colors"
                >
                  <Clapperboard className="w-4 h-4 text-light-primary shrink-0" />
                  <span>+ Vidéo</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock("form")}
                  className="p-3 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface flex items-center gap-2 font-label text-label-sm hover:border-light-primary transition-colors"
                >
                  <ClipboardList className="w-4 h-4 text-light-primary shrink-0" />
                  <span>+ Formulaire</span>
                </button>
              </div>

              {/* Dashed Add Block CTA */}
              <button
                type="button"
                onClick={() => setShowBlockModal(true)}
                className="w-full py-3.5 px-4 rounded-xl border border-dashed border-light-primary/60 bg-cobalt-soft/30 dark:bg-dark-primary/10 text-light-primary dark:text-dark-primary font-label text-label-lg inline-flex items-center justify-center gap-2 hover:bg-cobalt-soft/50 transition-colors"
              >
                <Plus className="w-5 h-5" />
                <span>Ajouter un bloc ({BLOCK_TYPES.length} disponibles)</span>
              </button>

              {/* Active Blocks Stack */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase">
                    Blocs · {blocks.filter((b) => b.is_active).length} actifs / {blocks.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowBlockModal(true)}
                    className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                  >
                    + Nouveau bloc
                  </button>
                </div>

                {blocksLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-5 h-5 animate-spin text-light-primary dark:text-dark-primary" />
                  </div>
                ) : blocks.length === 0 ? (
                  <div className="text-center py-10 border border-dashed border-light-outline-variant dark:border-dark-outline-variant rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
                    <div className="w-11 h-11 rounded-lg bg-light-surface-container-low text-light-primary flex items-center justify-center mx-auto mb-3 border border-light-outline-variant/60">
                      <Layers className="w-5 h-5" />
                    </div>
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Aucun bloc pour l'instant
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant mt-1 max-w-xs mx-auto">
                      Ajoutez des vidéos, formulaires, produits ou FAQ pour enrichir votre page.
                    </p>
                  </div>
                ) : (
              <div className="space-y-2.5">
                {blocks.map((block, idx) => {
                  const def = BLOCK_TYPES.find((b) => b.type === block.type);
                  const c = (block.content || {}) as Record<string, unknown>;
                  const blockDisplayTitle =
                    block.title ||
                    (c.text as string) ||
                    (c.name as string) ||
                    (c.button_text as string) ||
                    def?.label ||
                    "Bloc";
                  const currentSize =
                    (c.block_size as BlockVerticalSize) || "normal";
                  const sizeIdx = BLOCK_SIZE_OPTIONS.findIndex(
                    (s) => s.id === currentSize,
                  );
                  const currentSizeOpt =
                    BLOCK_SIZE_OPTIONS[sizeIdx >= 0 ? sizeIdx : 1];
                  const nextSizeOpt =
                    BLOCK_SIZE_OPTIONS[
                      ((sizeIdx >= 0 ? sizeIdx : 1) + 1) %
                        BLOCK_SIZE_OPTIONS.length
                    ];
                  return (
                    <article
                      key={block.id}
                      onClick={() => setEditingBlock(block)}
                      className={`flex flex-wrap sm:flex-nowrap items-center gap-2.5 p-3 sm:p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        block.is_active
                          ? "bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-light-outline-variant/80 dark:border-dark-outline-variant hover:border-light-primary"
                          : "bg-light-surface-container-low/50 dark:bg-dark-surface-container-low/40 border-light-outline-variant/40 dark:border-dark-outline-variant/40 opacity-60"
                      }`}
                    >
                      {/* Quick vertical move controls on the left for clear drag-free ordering */}
                      <div
                        className="flex flex-col gap-0.5 flex-shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => moveBlock(block.id, "up")}
                          disabled={idx === 0}
                          aria-label="Monter ce bloc"
                          title="Monter d'un cran"
                          className="w-7 h-5 rounded border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-low hover:border-light-primary hover:text-light-primary text-light-on-surface-variant flex items-center justify-center disabled:opacity-25 disabled:pointer-events-none transition-colors"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveBlock(block.id, "down")}
                          disabled={idx === blocks.length - 1}
                          aria-label="Descendre ce bloc"
                          title="Descendre d'un cran"
                          className="w-7 h-5 rounded border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-low hover:border-light-primary hover:text-light-primary text-light-on-surface-variant flex items-center justify-center disabled:opacity-25 disabled:pointer-events-none transition-colors"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${def?.iconBg || "bg-light-surface-container-low"}`}
                      >
                        <BlockPreviewIcon type={block.type} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                          {blockDisplayTitle}
                        </p>
                        <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          #{idx + 1} · {def?.label} · {currentSizeOpt.label} ·{" "}
                          {block.is_active ? "Visible" : "Masqué"}
                        </p>
                      </div>
                      <div
                        className="flex items-center gap-1 flex-shrink-0 ml-auto"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            quickUpdateBlockSize(block, nextSizeOpt.id)
                          }
                          title={`Taille : ${currentSizeOpt.label} (cliquer pour passer à ${nextSizeOpt.label})`}
                          className="h-7 px-2 rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-low/70 dark:bg-dark-surface-container-low hover:border-light-primary font-mono text-[10px] font-semibold text-light-on-surface dark:text-dark-on-surface transition-colors"
                        >
                          {currentSizeOpt.short}
                        </button>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={block.is_active}
                          onClick={() => toggleBlock(block)}
                          className={`w-10 h-5 rounded-full p-0.5 flex items-center transition-colors mx-0.5 ${
                            block.is_active
                              ? "bg-light-primary justify-end"
                              : "bg-light-surface-container dark:bg-dark-surface-container justify-start"
                          }`}
                          title={block.is_active ? "Désactiver" : "Activer"}
                        >
                          <span className="w-4 h-4 bg-white rounded-full shadow-sm" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingBlock(block)}
                          className="p-1.5 rounded-lg hover:bg-cobalt-soft text-light-on-surface-variant hover:text-light-primary transition-colors"
                          title="Modifier"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBlock(block.id)}
                          disabled={deletingBlockId === block.id}
                          className="p-1.5 rounded-lg hover:bg-rose-soft text-light-on-surface-variant hover:text-rose-accent transition-colors"
                          title="Supprimer"
                        >
                          {deletingBlockId === block.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
              </section>
            </>
          )}

          {activeSection === "profile" && (
            <>
              {/* Badge Vérifié */}
              <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant p-5">
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 flex items-center justify-center">
                    <BadgeCheck className="w-4 h-4 text-light-primary" />
                  </div>
                  <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Badge Vérifié
                  </h3>
                  {profile?.plan === "free" && (
                    <span className="ml-auto px-2.5 py-0.5 rounded font-mono text-mono-sm bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Pro
                    </span>
                  )}
                </div>
                {profile?.plan !== "free" ? (
                  <div className="space-y-4">
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Affiche un badge certifié à côté de votre nom sur votre page publique.
                    </p>
                    <div className="flex items-center justify-between py-2">
                      <div className="flex items-center gap-3">
                        <VerifiedBadge
                          style={(profile as any)?.verified_badge_style}
                          size="lg"
                        />
                        <div>
                          <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                            Activer le badge vérifié
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {profile?.is_verified
                              ? "Visible sur votre profil"
                              : "Masqué"}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={!!profile?.is_verified}
                        onClick={async () => {
                          const newVal = !profile?.is_verified;
                          await onUpdate({ is_verified: newVal } as any);
                          toast({
                            title: newVal
                              ? "Badge vérifié activé"
                              : "Badge vérifié masqué",
                          });
                        }}
                        className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors flex-shrink-0 ${
                          profile?.is_verified
                            ? "bg-light-primary justify-end"
                            : "bg-light-surface-container dark:bg-dark-surface-container justify-start"
                        }`}
                      >
                        <span className="w-5 h-5 bg-white rounded-full shadow-sm" />
                      </button>
                    </div>
                    {profile?.is_verified && (
                      <div className="space-y-2">
                        <p className="font-mono text-mono-sm text-light-on-surface-variant uppercase">
                          Style de badge
                        </p>
                        <div className="grid grid-cols-5 gap-2">
                          {BADGE_STYLES.map((badge) => (
                            <button
                              key={badge.id}
                              type="button"
                              onClick={async () => {
                                await onUpdate({ verified_badge_style: badge.id } as any);
                                toast({
                                  title: `Style de badge "${badge.label}" activé`,
                                });
                              }}
                              className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl border transition-colors ${
                                (profile as any)?.verified_badge_style === badge.id ||
                                (!(profile as any)?.verified_badge_style &&
                                  badge.id === "star")
                                  ? "border-light-primary bg-cobalt-soft/40"
                                  : "border-light-outline-variant/60 hover:border-light-primary"
                              }`}
                            >
                              <img
                                src={badge.src}
                                alt={badge.label}
                                className="w-8 h-8 object-contain"
                              />
                              <span className="font-label text-[10px] text-light-on-surface dark:text-dark-on-surface">
                                {badge.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Le badge vérifié est disponible à partir du Plan Pro.
                  </p>
                )}
              </div>

              {/* Masquer le pied de page AvyLink */}
              <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant p-5">
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 flex items-center justify-center">
                    <EyeOff className="w-4 h-4 text-light-primary" />
                  </div>
                  <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Pied de page AvyLink
                  </h3>
                  {profile?.plan === "free" && (
                    <span className="ml-auto px-2.5 py-0.5 rounded font-mono text-mono-sm bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Payant
                    </span>
                  )}
                </div>
                {profile?.plan !== "free" ? (
                  <div className="flex items-center justify-between py-1">
                    <div>
                      <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        Masquer "Créé avec AvyLink"
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Supprime la mention AvyLink en bas de votre page publique
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={!!(profile as any)?.hide_branding}
                      onClick={async () => {
                        const newVal = !(profile as any)?.hide_branding;
                        await onUpdate({ hide_branding: newVal } as any);
                      }}
                      className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors flex-shrink-0 ${
                        (profile as any)?.hide_branding
                          ? "bg-light-primary justify-end"
                          : "bg-light-surface-container dark:bg-dark-surface-container justify-start"
                      }`}
                    >
                      <span className="w-5 h-5 bg-white rounded-full shadow-sm" />
                    </button>
                  </div>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Passez à une offre payante pour masquer la mention AvyLink sur votre page publique.
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Right 5 Columns: Sticky Live Mobile Preview Frame */}
        <aside
          className={`lg:col-span-5 lg:sticky lg:top-24 flex flex-col items-center gap-3 min-w-0 ${
            mobileTab === "editor" ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="w-full max-w-[330px] rounded-[2rem] border-4 border-obsidian dark:border-dark-outline-variant bg-light-surface-container-lowest shadow-xl overflow-hidden flex flex-col">
            {/* Phone notch */}
            <div className="h-6 bg-obsidian/5 flex items-center justify-center">
              <div className="w-16 h-2 rounded-full bg-obsidian/20" />
            </div>

            {(() => {
              const cfg = parseAppearanceConfig(profile as any);
              const currentTheme =
                PAGE_THEMES.find((t) => t.id === profile?.theme) || PAGE_THEMES[0];
              const gradObj = GRADIENT_PRESETS.find(
                (g) => g.id === cfg.bg_gradient_id,
              );
              const bgImg = (profile as any)?.background_image_url as
                | string
                | undefined;
              const phoneBg =
                cfg.bg_mode === "image" && bgImg
                  ? `url(${bgImg}) center/cover no-repeat`
                  : cfg.bg_mode === "gradient" && cfg.bg_css
                    ? cfg.bg_css
                    : cfg.bg_mode === "gradient" && gradObj
                      ? gradObj.css
                      : profile?.background_color || currentTheme.preview;
              const isDarkPreview =
                (cfg.bg_mode === "gradient" && cfg.bg_css
                  ? isCssDark(cfg.bg_css)
                  : false) ||
                (cfg.bg_mode === "gradient" && !cfg.bg_css && Boolean(gradObj?.isDark)) ||
                (cfg.bg_mode === "solid" && isHexDark(profile?.background_color)) ||
                (cfg.bg_mode === "theme" && profile?.theme === "dark") ||
                (cfg.bg_mode === "image" && Boolean(bgImg));
              const patternCss =
                cfg.bg_pattern_id !== "none"
                  ? getPatternStyle(cfg.bg_pattern_id, isDarkPreview)
                  : {};
              const fontFamily =
                PORTFOLIO_FONT_MAP[profile?.font_style || "instrument_sans"]
                  ?.family || PORTFOLIO_FONT_MAP.instrument_sans.family;
              const avatarAlign = cfg.header_alignment;
              const avatarShapeCls =
                cfg.avatar_shape === "square"
                  ? "rounded-none"
                  : cfg.avatar_shape === "rounded"
                    ? "rounded-xl"
                    : cfg.avatar_shape === "squircle"
                      ? "rounded-2xl"
                      : "rounded-full";
              const btnRadius =
                profile?.button_style === "pill"
                  ? "rounded-full"
                  : profile?.button_style === "square"
                    ? "rounded-md"
                    : profile?.button_style === "sharp"
                      ? "rounded-none"
                      : profile?.button_style === "soft"
                        ? "rounded-2xl"
                        : "rounded-xl";
              const textColor =
                cfg.text_color || (isDarkPreview ? "#F8FAFC" : "#0F172A");
              const mutedColor =
                cfg.subtitle_color ||
                (isDarkPreview ? "rgba(248,250,252,0.72)" : "#64748B");
              const coverH =
                cfg.cover_height === "hidden"
                  ? "h-0"
                  : cfg.cover_height === "compact"
                    ? "h-16"
                    : cfg.cover_height === "tall"
                      ? "h-32"
                      : "h-24";

              return (
                <div
                  className="h-[530px] overflow-y-auto overflow-x-hidden flex flex-col justify-between relative"
                  style={{
                    background: phoneBg,
                    fontFamily,
                    color: textColor,
                    ...patternCss,
                    scrollbarWidth: "none",
                  }}
                >
                  <div>
                    <div className="relative">
                      {cfg.cover_height !== "hidden" && (
                        <div className={`${coverH} w-full bg-obsidian overflow-hidden`}>
                          {form.cover_url && !coverImgErr ? (
                            <img
                              src={form.cover_url}
                              alt="Cover"
                              referrerPolicy="no-referrer"
                              onError={() => setCoverImgErr(true)}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div
                              className="w-full h-full"
                              style={{
                                background:
                                  cfg.cover_bg ||
                                  "linear-gradient(135deg, #0F172A 0%, #1E293B 55%, #0055D4 100%)",
                              }}
                            />
                          )}
                        </div>
                      )}

                      <div
                        className={`flex ${
                          avatarAlign === "left"
                            ? "justify-start pl-4"
                            : avatarAlign === "right"
                              ? "justify-end pr-4"
                              : "justify-center"
                        } ${cfg.cover_height !== "hidden" ? "-mt-9" : "pt-5"} relative z-10`}
                      >
                        <div className="relative">
                          {form.avatar_url && !avatarImgErr ? (
                            <img
                              src={form.avatar_url}
                              alt="Avatar"
                              referrerPolicy="no-referrer"
                              onError={() => setAvatarImgErr(true)}
                              className={`w-[72px] h-[72px] ${avatarShapeCls} object-cover border-4 border-light-surface-container-lowest shadow-md`}
                            />
                          ) : (
                            <div
                              className={`w-[72px] h-[72px] ${avatarShapeCls} text-white flex items-center justify-center text-xl font-display border-4 border-light-surface-container-lowest shadow-md`}
                              style={{
                                background: cfg.avatar_bg || cfg.accent_color || "#0F172A",
                              }}
                            >
                              {(form.display_name || form.username || "?")[0].toUpperCase()}
                            </div>
                          )}
                          {profile?.is_verified && (
                            <span className="absolute -bottom-0.5 -right-0.5">
                              <VerifiedBadge
                                style={(profile as any)?.verified_badge_style}
                                size="sm"
                              />
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div
                      className={`px-4 mt-2 mb-3 ${
                        avatarAlign === "left"
                          ? "text-left"
                          : avatarAlign === "right"
                            ? "text-right"
                            : "text-center"
                      }`}
                    >
                      {cfg.status_enabled && cfg.status_text && (
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-medium mb-1.5"
                          style={{
                            background: isDarkPreview
                              ? "rgba(255,255,255,0.12)"
                              : "rgba(15,23,42,0.06)",
                            color: textColor,
                          }}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {cfg.status_text}
                        </span>
                      )}
                      <p className="font-bold text-base leading-tight" style={{ color: textColor }}>
                        {form.display_name || "Votre nom"}
                      </p>
                      {form.username && (
                        <p className="font-mono text-[11px]" style={{ color: mutedColor }}>
                          @{form.username}
                        </p>
                      )}
                      {form.bio && (
                        <p className="text-[11px] mt-1 leading-snug" style={{ color: mutedColor }}>
                          {form.bio}
                        </p>
                      )}
                      {form.website && (
                        <div
                          className={`flex ${
                            avatarAlign === "left"
                              ? "justify-start"
                              : avatarAlign === "right"
                                ? "justify-end"
                                : "justify-center"
                          } mt-1.5`}
                        >
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border border-light-outline-variant/60 bg-light-surface-container-lowest/80 text-[10px] text-light-on-surface-variant">
                            <Globe className="w-2.5 h-2.5" />
                            {form.website.replace(/^https?:\/\//, "").slice(0, 25)}
                          </span>
                        </div>
                      )}
                    </div>

                    {links.length > 0 && (
                      <div className="px-3.5 space-y-2 mb-3">
                        {links.map((link, idx) => (
                          <div
                            key={link.id}
                            className={`py-2.5 px-3 text-center text-xs font-semibold flex items-center justify-center gap-2 ${btnRadius}`}
                            style={{
                              background:
                                idx === 0 && cfg.button_bg
                                  ? cfg.button_bg
                                  : cfg.card_bg ||
                                    cfg.card_color ||
                                    (isDarkPreview
                                      ? "rgba(255,255,255,0.08)"
                                      : "rgba(255,255,255,0.92)"),
                              color:
                                idx === 0 && cfg.button_text_color
                                  ? cfg.button_text_color
                                  : textColor,
                              border:
                                idx === 0 && cfg.button_border
                                  ? cfg.button_border
                                  : isDarkPreview
                                    ? "1px solid rgba(255,255,255,0.14)"
                                    : "1px solid rgba(15,23,42,0.1)",
                            }}
                          >
                            <Link2
                              className="w-3.5 h-3.5 flex-shrink-0"
                              style={{
                                color:
                                  idx === 0 && cfg.button_text_color
                                    ? cfg.button_text_color
                                    : cfg.accent_color || "#0055D4",
                              }}
                            />
                            <span className="truncate">{link.title}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="px-3.5 pb-4 space-y-2">
                      {blocks
                        .filter((b) => b.is_active)
                        .map((block) => (
                          <LivePreviewBlock key={block.id} block={block} />
                        ))}

                      {blocks.filter((b) => b.is_active).length === 0 &&
                        links.length === 0 && (
                          <div className="text-center py-8 px-4" style={{ color: mutedColor }}>
                            <p className="text-xs font-medium">
                              Votre portfolio est prêt
                            </p>
                            <p className="text-[10px] mt-1">
                              Ajoutez des liens et des blocs pour enrichir votre page.
                            </p>
                          </div>
                        )}
                    </div>
                  </div>

                  {!(profile as any)?.hide_branding && (
                    <div className="py-3 text-center">
                      <p className="text-[9px] font-mono" style={{ color: mutedColor }}>
                        {cfg.custom_footer_text || "Propulsé par AvyLink"}
                      </p>
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="h-5 bg-obsidian/5 flex items-center justify-center">
              <div className="w-24 h-1 rounded-full bg-obsidian/20" />
            </div>
          </div>

          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Aperçu mobile en direct
          </span>
        </aside>
      </div>

      {/* Mobile quick toggle pill */}
      {mobileTab === "editor" ? (
        <div className="lg:hidden fixed bottom-20 right-4 z-30">
          <Button
            size="sm"
            onClick={() => setMobileTab("preview")}
            className="rounded-full shadow-lg bg-light-primary hover:bg-light-primary-container text-light-on-primary font-label text-label-sm gap-1.5 px-4 h-10"
          >
            <Smartphone className="w-4 h-4" />
            <span>Aperçu live</span>
          </Button>
        </div>
      ) : (
        <div className="lg:hidden fixed bottom-20 right-4 z-30">
          <Button
            size="sm"
            onClick={() => setMobileTab("editor")}
            className="rounded-full shadow-lg bg-light-primary text-light-on-primary font-label text-label-sm gap-1.5 px-4 h-10"
          >
            <Layers className="w-4 h-4" />
            <span>Éditer ma page</span>
          </Button>
        </div>
      )}

      {profile && (
        <ProfileShareQRModal
          open={showQRModal}
          onClose={() => setShowQRModal(false)}
          username={profile.username}
          displayName={profile.display_name || profile.username}
          bio={profile.bio}
          avatarUrl={profile.avatar_url}
          website={profile.website}
        />
      )}
    </div>
  );
}
