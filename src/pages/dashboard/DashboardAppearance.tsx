import { useState, useEffect, useRef } from "react";
import {
  Check,
  Loader2,
  Palette,
  Type,
  MousePointer2,
  Eye,
  AlignCenter,
  AlignLeft,
  AlignRight,
  Plus,
  Trash2,
  BookmarkPlus,
  ImageIcon,
  Lock,
  Upload,
  Smartphone,
  Monitor,
  LayoutGrid,
  CreditCard,
  Clapperboard,
  ExternalLink,
  Download,
  Sliders,
  Sparkles,
  RotateCcw,
  Save,
  UserCheck,
  Columns2,
  LayoutTemplate,
  QrCode,
  UserPlus,
  Heart,
  Link2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { TEMPLATES } from "./DashboardTemplates";
import { firestoreDB as supabase } from "@/lib/db";
import { useAuth } from "@/hooks/useAuth";
import { StudioTabs } from "@/components/dashboard/StudioTabs";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import {
  type AppearanceConfig,
  DEFAULT_APPEARANCE_CONFIG,
  parseAppearanceConfig,
  GRADIENT_PRESETS,
  PATTERN_PRESETS,
  getPatternStyle,
  PORTFOLIO_FONT_MAP,
  isHexDark,
  isCssDark,
  downloadMediaFile,
} from "@/lib/appearance";
import type { Tables } from "@/lib/types";

type Profile = Tables<"profiles">;

interface Props {
  profile: Profile | null;
  onUpdate: (updates: Partial<Profile>) => Promise<void>;
}

type CustomizerTab = "layout" | "header" | "colors" | "cards" | "typo";

const CUSTOMIZER_TABS: { id: CustomizerTab; label: string; Icon: typeof LayoutGrid }[] = [
  { id: "layout", label: "Mise en page", Icon: LayoutGrid },
  { id: "header", label: "En-tête & Badge", Icon: UserCheck },
  { id: "colors", label: "Couleurs & Fond", Icon: Palette },
  { id: "cards", label: "Cartes & Boutons", Icon: MousePointer2 },
  { id: "typo", label: "Typo & Extras", Icon: Type },
];

const THEMES = [
  { id: "default", name: "Porcelaine", preview: "linear-gradient(135deg,#ffffff 60%,#e0f2fe)" },
  { id: "dark", name: "Obsidienne", preview: "linear-gradient(135deg,#0f172a,#1e293b)" },
  { id: "ocean", name: "Cobalt", preview: "linear-gradient(135deg,#f0f8ff,#bae6fd)" },
  { id: "forest", name: "Émeraude", preview: "linear-gradient(135deg,#f0fff4,#d1fae5)" },
  { id: "rose", name: "Corail", preview: "linear-gradient(135deg,#fff0f6,#ffe4e6)" },
  { id: "sunset", name: "Ambre", preview: "linear-gradient(135deg,#fff8f0,#fef3c7)" },
  { id: "grape", name: "Indigo", preview: "linear-gradient(135deg,#f3e8ff,#ddd6fe)" },
  { id: "cherry", name: "Bordeaux", preview: "linear-gradient(135deg,#fef2f2,#fecaca)" },
];

const LAYOUT_STYLES = [
  { id: "classic", label: "Classique", desc: "Colonne centrée fluide", Icon: Smartphone },
  { id: "bento", label: "Grille Bento", desc: "Tuiles 2 colonnes", Icon: LayoutGrid },
  { id: "minimal_card", label: "Carte vCard", desc: "Carte d'identité studio", Icon: CreditCard },
  { id: "hero_cover", label: "Poster Hero", desc: "Bannière immersive", Icon: Clapperboard },
  { id: "editorial_split", label: "Éditorial Split", desc: "Colonne identité + flux", Icon: Columns2 },
  { id: "showcase_grid", label: "Vitrine Pro", desc: "Mise en avant portfolio", Icon: LayoutTemplate },
] as const;

const BUTTON_STYLES = [
  { id: "rounded", label: "Arrondi", cls: "rounded-xl" },
  { id: "pill", label: "Pilule", cls: "rounded-full" },
  { id: "square", label: "Carré doux", cls: "rounded-md" },
  { id: "sharp", label: "Angulaire", cls: "rounded-none" },
  { id: "soft", label: "Doux 2XL", cls: "rounded-2xl" },
  { id: "outline", label: "Contour", cls: "rounded-xl border-2" },
  { id: "glass", label: "Verre", cls: "rounded-xl backdrop-blur-md" },
  { id: "shadow", label: "Relief", cls: "rounded-xl shadow-md" },
];

const BG_COLORS = [
  "#f8fafc",
  "#ffffff",
  "#f1f5f9",
  "#faf8f5",
  "#0f172a",
  "#020617",
  "#18181b",
  "#1e293b",
  "#0c244a",
  "#051f1a",
  "#1e1b4b",
  "#2d111c",
  "#eff6ff",
  "#ecfdf5",
  "#fff7ed",
  "#fdf2f8",
  "#0055D4",
  "#0F766E",
  "#B45309",
  "#9F1239",
];

const ACCENT_SWATCHES = [
  "#0055D4",
  "#0F172A",
  "#0F766E",
  "#4338CA",
  "#B45309",
  "#BE123C",
  "#0284C7",
  "#1D4ED8",
];

const QUICK_PRESETS: {
  id: string;
  name: string;
  desc: string;
  theme: string;
  button_style: string;
  font_style: string;
  background_color: string;
  patch: Partial<AppearanceConfig>;
}[] = [
  {
    id: "executive_cobalt",
    name: "Cabinet Exécutif",
    desc: "Fond porcelaine, cartes nettes et accent Cobalt",
    theme: "default",
    button_style: "rounded",
    font_style: "instrument_sans",
    background_color: "#f8fafc",
    patch: {
      layout_style: "classic",
      bg_mode: "solid",
      bg_pattern_id: "none",
      card_surface_style: "solid",
      card_border_width: "thin",
      card_shadow: "subtle",
      accent_color: "#0055D4",
      avatar_shape: "circle",
      header_alignment: "center",
    },
  },
  {
    id: "obsidian_studio",
    name: "Studio Obsidienne",
    desc: "Nuit profonde, cartes verre et typographie technique",
    theme: "dark",
    button_style: "rounded",
    font_style: "jakarta",
    background_color: "#0f172a",
    patch: {
      layout_style: "bento",
      bg_mode: "gradient",
      bg_gradient_id: "obsidian_cobalt",
      bg_pattern_id: "grid",
      card_surface_style: "glass",
      card_border_width: "thin",
      card_shadow: "none",
      accent_color: "#38BDF8",
      avatar_shape: "squircle",
      header_alignment: "left",
    },
  },
  {
    id: "editorial_serif",
    name: "Éditorial Luxe",
    desc: "Sable chaud, serif raffiné et carte vCard",
    theme: "sunset",
    button_style: "outline",
    font_style: "instrument",
    background_color: "#faf8f5",
    patch: {
      layout_style: "minimal_card",
      bg_mode: "gradient",
      bg_gradient_id: "warm_sand",
      bg_pattern_id: "none",
      card_surface_style: "outline",
      card_border_width: "thin",
      card_shadow: "none",
      accent_color: "#0F172A",
      avatar_shape: "rounded",
      heading_scale: "editorial",
      header_alignment: "center",
    },
  },
  {
    id: "commerce_showcase",
    name: "Vitrine Commerce",
    desc: "Disposition 2 colonnes optimisée pour vendre",
    theme: "ocean",
    button_style: "soft",
    font_style: "dm",
    background_color: "#ffffff",
    patch: {
      layout_style: "showcase_grid",
      bg_mode: "solid",
      bg_pattern_id: "dots",
      card_surface_style: "elevated",
      card_border_width: "thin",
      card_shadow: "elevated",
      accent_color: "#0055D4",
      avatar_shape: "circle",
      header_alignment: "left",
      status_enabled: true,
      status_text: "Commandes ouvertes · Livraison rapide",
      status_tone: "available",
    },
  },
];

interface CustomTemplate {
  id: string;
  name: string;
  theme: string;
  button_style: string;
  font_style: string;
  background_color: string | null;
  avatar_position: string;
  appearance_config?: Partial<AppearanceConfig> | null;
}

export default function DashboardAppearance({ profile, onUpdate }: Props) {
  const { toast } = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<CustomizerTab>("layout");
  const [previewDevice, setPreviewDevice] = useState<"mobile" | "desktop">("mobile");
  const [saving, setSaving] = useState(false);

  const [selectedTheme, setSelectedTheme] = useState(profile?.theme || "default");
  const [selectedButton, setSelectedButton] = useState(profile?.button_style || "rounded");
  const [selectedFont, setSelectedFont] = useState(profile?.font_style || "instrument_sans");
  const [selectedBgColor, setSelectedBgColor] = useState(profile?.background_color || "#f8fafc");
  const [customBgColor, setCustomBgColor] = useState("");
  const [bgImageUrl, setBgImageUrl] = useState((profile as any)?.background_image_url || "");
  const [hideBranding, setHideBranding] = useState(Boolean((profile as any)?.hide_branding));
  const [config, setConfig] = useState<AppearanceConfig>(() =>
    parseAppearanceConfig(profile as any),
  );

  const [uploadingBg, setUploadingBg] = useState(false);
  const [downloadingBg, setDownloadingBg] = useState(false);
  const [previewCoverErr, setPreviewCoverErr] = useState(false);
  const [previewAvatarErr, setPreviewAvatarErr] = useState(false);
  const bgInputRef = useRef<HTMLInputElement>(null);

  const [customTemplates, setCustomTemplates] = useState<CustomTemplate[]>([]);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [showSaveForm, setShowSaveForm] = useState(false);

  useEffect(() => {
    setPreviewCoverErr(false);
    setPreviewAvatarErr(false);
  }, [profile?.cover_url, profile?.avatar_url]);

  useEffect(() => {
    if (!profile) return;
    setSelectedTheme(profile.theme || "default");
    setSelectedButton(profile.button_style || "rounded");
    setSelectedFont(profile.font_style || "instrument_sans");
    setSelectedBgColor(profile.background_color || "#f8fafc");
    setBgImageUrl((profile as any).background_image_url || "");
    setHideBranding(Boolean((profile as any).hide_branding));
    setConfig(parseAppearanceConfig(profile as any));
  }, [profile?.id, profile?.theme, profile?.background_color, profile?.appearance_config]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("custom_templates")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) setCustomTemplates(data as CustomTemplate[]);
      });
  }, [user]);

  const updateCfg = <K extends keyof AppearanceConfig>(
    key: K,
    val: AppearanceConfig[K],
  ) => {
    setConfig((prev) => ({
      ...prev,
      [key]: val,
      ...(key === "bg_gradient_id" ? { bg_css: "" } : {}),
    }));
  };

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      await onUpdate({
        theme: selectedTheme,
        button_style: selectedButton,
        font_style: selectedFont,
        background_color: selectedBgColor,
        layout_style: config.layout_style,
        avatar_position: config.header_alignment,
        background_image_url: bgImageUrl || null,
        hide_branding: hideBranding,
        appearance_config: config as unknown as Profile["appearance_config"],
      } as any);
      try {
        localStorage.setItem("avylink_realtime_ping", String(Date.now()));
      } catch {
        // ignore
      }
      toast({ title: "Configuration de la page publiée" });
    } catch (err: any) {
      toast({
        title: "Erreur lors de la publication",
        description: err?.message || "Veuillez réessayer.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setSelectedTheme("default");
    setSelectedButton("rounded");
    setSelectedFont("instrument_sans");
    setSelectedBgColor("#f8fafc");
    setConfig(DEFAULT_APPEARANCE_CONFIG);
    toast({ title: "Réglages réinitialisés — cliquez sur Publier pour appliquer" });
  };

  const handleBgImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingBg(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${user.id}/background.${ext}`;
      const { data: uploadRes, error } = await supabase.storage
        .from("backgrounds")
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
        supabase.storage.from("backgrounds").getPublicUrl(path).data.publicUrl;
      const url =
        publicUrl.startsWith("data:") || publicUrl.startsWith("blob:")
          ? publicUrl
          : publicUrl + (publicUrl.includes("?") ? "" : `?t=${Date.now()}`);
      setBgImageUrl(url);
      updateCfg("bg_mode", "image");
      if (profile) {
        await onUpdate({
          background_image_url: url,
          appearance_config: { ...config, bg_mode: "image" } as any,
        } as any);
      }
      toast({ title: "Image d'arrière-plan appliquée" });
    } catch (err: any) {
      toast({
        title: "Erreur lors de l'importation",
        description: err?.message || "Image invalide ou trop volumineuse.",
        variant: "destructive",
      });
    } finally {
      setUploadingBg(false);
      e.target.value = "";
    }
  };

  const handleDownloadBgImage = async () => {
    if (!bgImageUrl) return;
    setDownloadingBg(true);
    const ok = await downloadMediaFile(
      bgImageUrl,
      `${profile?.username || "avylink"}-background.jpg`,
    );
    setDownloadingBg(false);
    toast({
      title: ok ? "Arrière-plan téléchargé" : "Téléchargement impossible",
      variant: ok ? "default" : "destructive",
    });
  };

  const removeBgImage = async () => {
    setBgImageUrl("");
    const nextCfg: AppearanceConfig = { ...config, bg_mode: "theme" };
    setConfig(nextCfg);
    if (profile) {
      await onUpdate({
        background_image_url: null,
        appearance_config: nextCfg as any,
      } as any);
    }
    toast({ title: "Image d'arrière-plan retirée" });
  };

  const handleSaveCustomTemplate = async () => {
    if (!user || !templateName.trim()) return;
    setSavingTemplate(true);
    const { data, error } = await supabase
      .from("custom_templates")
      .insert({
        user_id: user.id,
        name: templateName.trim(),
        theme: selectedTheme,
        button_style: selectedButton,
        font_style: selectedFont,
        background_color: selectedBgColor,
        avatar_position: config.header_alignment,
        appearance_config: config as any,
      } as any)
      .select()
      .single();
    if (data && !error) {
      setCustomTemplates((prev) => [data as CustomTemplate, ...prev]);
      toast({ title: "Modèle personnalisé enregistré" });
      setTemplateName("");
      setShowSaveForm(false);
    } else {
      toast({
        title: "Erreur",
        description: "Impossible de sauvegarder ce modèle.",
        variant: "destructive",
      });
    }
    setSavingTemplate(false);
  };

  const handleLoadCustomTemplate = (tpl: CustomTemplate) => {
    setSelectedTheme(tpl.theme);
    setSelectedButton(tpl.button_style);
    setSelectedFont(tpl.font_style);
    setSelectedBgColor(tpl.background_color || "#f8fafc");
    if (tpl.appearance_config) {
      setConfig({
        ...DEFAULT_APPEARANCE_CONFIG,
        ...tpl.appearance_config,
        header_alignment: (tpl.avatar_position as any) || tpl.appearance_config.header_alignment || "center",
      });
    } else {
      updateCfg("header_alignment", (tpl.avatar_position as any) || "center");
    }
    toast({ title: `Modèle "${tpl.name}" chargé — publiez pour appliquer` });
  };

  const handleDeleteCustomTemplate = async (id: string) => {
    await supabase.from("custom_templates").delete().eq("id", id);
    setCustomTemplates((prev) => prev.filter((t) => t.id !== id));
    toast({ title: "Modèle supprimé" });
  };

  const currentFont =
    PORTFOLIO_FONT_MAP[selectedFont] || PORTFOLIO_FONT_MAP.instrument_sans;
  const currentBtnObj =
    BUTTON_STYLES.find((b) => b.id === selectedButton) || BUTTON_STYLES[0];
  const currentThemeObj = THEMES.find((t) => t.id === selectedTheme) || THEMES[0];
  const activeGradient = GRADIENT_PRESETS.find((g) => g.id === config.bg_gradient_id);

  const isDarkPreview =
    (config.bg_mode === "theme" && selectedTheme === "dark") ||
    (config.bg_mode === "solid" && isHexDark(selectedBgColor)) ||
    (config.bg_mode === "gradient" &&
      (config.bg_css ? isCssDark(config.bg_css) : Boolean(activeGradient?.isDark))) ||
    (config.bg_mode === "image" && Boolean(bgImageUrl));

  const previewBgStyle: React.CSSProperties = (() => {
    const base: React.CSSProperties = { fontFamily: currentFont.family };
    if (config.bg_mode === "image" && bgImageUrl) {
      return {
        ...base,
        backgroundImage: `url(${bgImageUrl})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      };
    }
    if (config.bg_mode === "gradient" && (config.bg_css || activeGradient)) {
      return {
        ...base,
        background: config.bg_css || activeGradient?.css,
      };
    }
    if (config.bg_mode === "solid") {
      return {
        ...base,
        background: selectedBgColor || "#f8fafc",
      };
    }
    return {
      ...base,
      background: currentThemeObj.preview,
      ...(config.bg_mode === "pattern" ? { backgroundColor: selectedBgColor || "#f8fafc" } : {}),
    };
  })();

  const patternCss =
    config.bg_pattern_id !== "none"
      ? getPatternStyle(config.bg_pattern_id, isDarkPreview)
      : {};

  const activeCatalogTpl = config.applied_template_id
    ? TEMPLATES.find((t) => t.id === config.applied_template_id)
    : TEMPLATES.find(
        (t) =>
          (t.background_color === profile?.background_color ||
            t.preview.cardBg === profile?.background_color) &&
          t.theme === profile?.theme &&
          t.button_style === profile?.button_style,
      );

  const avatarShapeClass =
    config.avatar_shape === "square"
      ? "rounded-none"
      : config.avatar_shape === "rounded"
        ? "rounded-xl"
        : config.avatar_shape === "squircle"
          ? "rounded-2xl"
          : "rounded-full";

  const avatarSizeClass =
    config.avatar_size === "sm"
      ? "w-14 h-14"
      : config.avatar_size === "lg"
        ? "w-20 h-20"
        : "w-16 h-16";

  const avatarBorderClass =
    config.avatar_border === "none"
      ? "border-0"
      : config.avatar_border === "thin"
        ? "border-2 border-white"
        : config.avatar_border === "accent"
          ? "border-[3px]"
          : "border-4 border-white";

  const previewTextColor =
    config.text_color || (isDarkPreview ? "#F8FAFC" : "#0F172A");
  const previewMutedColor =
    config.subtitle_color ||
    (isDarkPreview ? "rgba(248,250,252,0.72)" : "#64748B");
  const previewAccent = config.accent_color || "#0055D4";

  const cardSurfaceStyle: React.CSSProperties = {
    background:
      config.card_bg ||
      config.card_color ||
      (config.card_surface_style === "glass"
        ? isDarkPreview
          ? "rgba(255,255,255,0.10)"
          : "rgba(255,255,255,0.72)"
        : config.card_surface_style === "outline" || config.card_surface_style === "minimal"
          ? "transparent"
          : isDarkPreview
            ? "#1E293B"
            : "#FFFFFF"),
    color: previewTextColor,
    borderWidth:
      config.card_border_width === "none"
        ? "0px"
        : config.card_border_width === "medium"
          ? "2px"
          : "1px",
    borderStyle: "solid",
    borderColor: isDarkPreview ? "rgba(255,255,255,0.16)" : "rgba(15,23,42,0.12)",
    boxShadow:
      config.card_shadow === "elevated"
        ? "0 8px 24px -6px rgba(15,23,42,0.18)"
        : config.card_shadow === "subtle"
          ? "0 1px 4px rgba(15,23,42,0.06)"
          : "none",
    backdropFilter: config.card_surface_style === "glass" ? "blur(10px)" : undefined,
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <StudioTabs />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
        <div>
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            Studio de personnalisation
          </h1>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            Configurez chaque détail visuel de votre portfolio : structure, en-tête, arrière-plan, cartes et typographie.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant hover:text-light-on-surface font-label text-label-sm transition-colors"
            title="Réinitialiser les réglages"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Réinitialiser</span>
          </button>
          {profile?.username && (
            <button
              type="button"
              onClick={() => navigate(`/u/${profile.username}`)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-sm hover:border-light-primary transition-colors"
            >
              <Eye className="w-4 h-4" />
              <span>Voir en ligne</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            <span>{saving ? "Publication..." : "Publier"}</span>
          </button>
        </div>
      </div>

      {/* Category Tabs Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {CUSTOMIZER_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-label text-label-sm whitespace-nowrap transition-colors border shrink-0 ${
                active
                  ? "bg-obsidian text-on-obsidian border-obsidian dark:bg-dark-primary dark:text-dark-on-primary dark:border-dark-primary"
                  : "bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-light-outline-variant/80 dark:border-dark-outline-variant text-light-on-surface-variant hover:text-light-on-surface hover:border-light-primary/50"
              }`}
            >
              <tab.Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left 7 Cols: Controls */}
        <div className="lg:col-span-7 space-y-5 min-w-0">
          {activeCatalogTpl && (
            <div className="rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-lg shrink-0 border border-light-outline-variant/50"
                style={{ background: activeCatalogTpl.preview.coverBg }}
              />
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10px] text-light-on-surface-variant uppercase">
                  Modèle de base actif
                </p>
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                  {activeCatalogTpl.name} · {activeCatalogTpl.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/dashboard/modeles")}
                className="px-3 py-1.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-primary hover:border-light-primary transition-colors flex items-center gap-1.5 shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Changer</span>
              </button>
            </div>
          )}

          {/* TAB 1: MISE EN PAGE */}
          {activeTab === "layout" && (
            <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-6">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  Architecture & Structure
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                  Définissez l&apos;organisation générale de votre portfolio sur mobile et ordinateur.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {LAYOUT_STYLES.map((ls) => {
                  const active = config.layout_style === ls.id;
                  const LayoutIcon = ls.Icon;
                  return (
                    <button
                      key={ls.id}
                      type="button"
                      onClick={() => updateCfg("layout_style", ls.id)}
                      className={`p-3 rounded-xl border text-left transition-all flex flex-col gap-1.5 ${
                        active
                          ? "border-light-primary bg-cobalt-soft/35 dark:bg-dark-primary/15"
                          : "border-light-outline-variant/70 dark:border-dark-outline-variant bg-light-surface-container-low/40 dark:bg-dark-surface-container-low/40 hover:border-light-primary/50"
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          active
                            ? "bg-light-primary text-light-on-primary"
                            : "bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant border border-light-outline-variant/60"
                        }`}
                      >
                        <LayoutIcon className="w-4 h-4" />
                      </div>
                      <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                        {ls.label}
                      </span>
                      <span className="text-[11px] text-light-on-surface-variant leading-tight">
                        {ls.desc}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-light-outline-variant/50 dark:border-dark-outline-variant">
                <div>
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-2 block">
                    Largeur du contenu (Desktop)
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: "compact", label: "Étroit" },
                      { id: "standard", label: "Standard" },
                      { id: "wide", label: "Large" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateCfg("content_width", opt.id as any)}
                        className={`py-2 rounded-lg border font-label text-label-sm transition-colors ${
                          config.content_width === opt.id
                            ? "bg-obsidian text-on-obsidian border-obsidian dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low/50 border-light-outline-variant/70 text-light-on-surface-variant hover:border-light-primary"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-2 block">
                    Espacement entre les blocs
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: "compact", label: "Serré" },
                      { id: "normal", label: "Équilibré" },
                      { id: "airy", label: "Aéré" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateCfg("block_spacing", opt.id as any)}
                        className={`py-2 rounded-lg border font-label text-label-sm transition-colors ${
                          config.block_spacing === opt.id
                            ? "bg-obsidian text-on-obsidian border-obsidian dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low/50 border-light-outline-variant/70 text-light-on-surface-variant hover:border-light-primary"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-light-outline-variant/50 dark:border-dark-outline-variant">
                <div>
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-2 block">
                    Alignement de l&apos;en-tête
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: "left", label: "Gauche", Icon: AlignLeft },
                      { id: "center", label: "Centré", Icon: AlignCenter },
                      { id: "right", label: "Droite", Icon: AlignRight },
                    ].map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() => updateCfg("header_alignment", pos.id as any)}
                        className={`py-2 px-2 rounded-lg border font-label text-label-sm inline-flex items-center justify-center gap-1.5 transition-colors ${
                          config.header_alignment === pos.id
                            ? "bg-obsidian text-on-obsidian border-obsidian dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low/50 border-light-outline-variant/70 text-light-on-surface-variant hover:border-light-primary"
                        }`}
                      >
                        <pos.Icon className="w-3.5 h-3.5" />
                        <span>{pos.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-2 block">
                    Animation d&apos;apparition
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: "none", label: "Aucune" },
                      { id: "fade", label: "Fondu doux" },
                      { id: "stagger", label: "Cascade" },
                    ].map((anim) => (
                      <button
                        key={anim.id}
                        type="button"
                        onClick={() => updateCfg("entrance_animation", anim.id as any)}
                        className={`py-2 rounded-lg border font-label text-label-sm transition-colors ${
                          config.entrance_animation === anim.id
                            ? "bg-obsidian text-on-obsidian border-obsidian dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low/50 border-light-outline-variant/70 text-light-on-surface-variant hover:border-light-primary"
                        }`}
                      >
                        {anim.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* TAB 2: EN-TÊTE & BADGE */}
          {activeTab === "header" && (
            <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                    Bannière, Avatar & Statut
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                    Personnalisez la présentation de votre photo, de votre couverture et de votre disponibilité.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/dashboard/profil")}
                  className="font-label text-label-sm text-light-primary hover:underline shrink-0"
                >
                  Changer mes photos
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-2 block">
                    Hauteur de la bannière de couverture
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: "hidden", label: "Masquée" },
                      { id: "compact", label: "Courte" },
                      { id: "standard", label: "Normale" },
                      { id: "tall", label: "Grande" },
                    ].map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => updateCfg("cover_height", h.id as any)}
                        className={`py-2 rounded-lg border font-label text-[11px] transition-colors ${
                          config.cover_height === h.id
                            ? "bg-obsidian text-on-obsidian border-obsidian dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low/50 border-light-outline-variant/70 text-light-on-surface-variant hover:border-light-primary"
                        }`}
                      >
                        {h.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-2 block">
                    Voile sur la couverture
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: "none", label: "Aucun" },
                      { id: "subtle", label: "Léger" },
                      { id: "dark", label: "Sombre" },
                      { id: "gradient", label: "Dégradé" },
                    ].map((ov) => (
                      <button
                        key={ov.id}
                        type="button"
                        onClick={() => updateCfg("cover_overlay", ov.id as any)}
                        className={`py-2 rounded-lg border font-label text-[11px] transition-colors ${
                          config.cover_overlay === ov.id
                            ? "bg-obsidian text-on-obsidian border-obsidian dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low/50 border-light-outline-variant/70 text-light-on-surface-variant hover:border-light-primary"
                        }`}
                      >
                        {ov.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-light-outline-variant/50 dark:border-dark-outline-variant">
                <div>
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-2 block">
                    Forme de l&apos;avatar
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: "circle", label: "Cercle" },
                      { id: "squircle", label: "Squircle" },
                      { id: "rounded", label: "Arrondi" },
                      { id: "square", label: "Carré" },
                    ].map((sh) => (
                      <button
                        key={sh.id}
                        type="button"
                        onClick={() => updateCfg("avatar_shape", sh.id as any)}
                        className={`py-2 rounded-lg border font-label text-[11px] transition-colors ${
                          config.avatar_shape === sh.id
                            ? "bg-obsidian text-on-obsidian border-obsidian dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low/50 border-light-outline-variant/70 text-light-on-surface-variant hover:border-light-primary"
                        }`}
                      >
                        {sh.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-2 block">
                    Taille de l&apos;avatar
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: "sm", label: "S" },
                      { id: "md", label: "M" },
                      { id: "lg", label: "L" },
                    ].map((sz) => (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() => updateCfg("avatar_size", sz.id as any)}
                        className={`py-2 rounded-lg border font-label text-label-sm transition-colors ${
                          config.avatar_size === sz.id
                            ? "bg-obsidian text-on-obsidian border-obsidian dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low/50 border-light-outline-variant/70 text-light-on-surface-variant hover:border-light-primary"
                        }`}
                      >
                        {sz.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-2 block">
                    Bordure de l&apos;avatar
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: "none", label: "Aucune" },
                      { id: "thin", label: "Fine" },
                      { id: "thick", label: "Épaisse" },
                      { id: "accent", label: "Accent" },
                    ].map((bd) => (
                      <button
                        key={bd.id}
                        type="button"
                        onClick={() => updateCfg("avatar_border", bd.id as any)}
                        className={`py-2 rounded-lg border font-label text-[11px] transition-colors ${
                          config.avatar_border === bd.id
                            ? "bg-obsidian text-on-obsidian border-obsidian dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low/50 border-light-outline-variant/70 text-light-on-surface-variant hover:border-light-primary"
                        }`}
                      >
                        {bd.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Statut / Disponibilité */}
              <div className="pt-4 border-t border-light-outline-variant/50 dark:border-dark-outline-variant space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Indicateur de disponibilité
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Affiche un statut professionnel sous votre nom (ex: Disponible pour missions).
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={config.status_enabled}
                    onClick={() => updateCfg("status_enabled", !config.status_enabled)}
                    className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors shrink-0 ${
                      config.status_enabled
                        ? "bg-light-primary justify-end"
                        : "bg-light-surface-container dark:bg-dark-surface-container justify-start"
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                  </button>
                </div>

                {config.status_enabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-light-surface-container-low/60 dark:bg-dark-surface-container-low border border-light-outline-variant/60">
                    <div className="sm:col-span-2">
                      <label className="font-label text-[11px] text-light-on-surface-variant mb-1 block">
                        Texte du statut
                      </label>
                      <Input
                        value={config.status_text}
                        onChange={(e) => updateCfg("status_text", e.target.value)}
                        placeholder="Disponible pour nouveaux projets"
                        maxLength={60}
                        className="h-9 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="font-label text-[11px] text-light-on-surface-variant mb-1 block">
                        Couleur du point
                      </label>
                      <select
                        value={config.status_tone}
                        onChange={(e) => updateCfg("status_tone", e.target.value as any)}
                        className="w-full h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-2.5 text-sm text-light-on-surface dark:text-dark-on-surface"
                      >
                        <option value="available">Vert · Disponible</option>
                        <option value="booking">Cobalt · Sur RDV</option>
                        <option value="busy">Ambre · Occupé</option>
                        <option value="neutral">Ardoise · Neutre</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* TAB 3: COULEURS & FOND */}
          {activeTab === "colors" && (
            <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-6">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  Palette, Arrière-plan & Textures
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                  Choisissez un thème global, un dégradé studio, un motif géométrique ou vos couleurs personnalisées.
                </p>
              </div>

              {/* Mode de fond */}
              <div>
                <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-2 block">
                  Type d&apos;arrière-plan
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {[
                    { id: "theme", label: "Thème" },
                    { id: "solid", label: "Couleur unie" },
                    { id: "gradient", label: "Dégradé" },
                    { id: "pattern", label: "Motif + Uni" },
                    { id: "image", label: "Image HD" },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => updateCfg("bg_mode", m.id as any)}
                      className={`py-2 px-2 rounded-lg border font-label text-label-sm transition-colors ${
                        config.bg_mode === m.id
                          ? "bg-obsidian text-on-obsidian border-obsidian dark:bg-dark-primary dark:text-dark-on-primary"
                          : "bg-light-surface-container-low/50 border-light-outline-variant/70 text-light-on-surface-variant hover:border-light-primary"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Ambiances / Thèmes */}
              <div>
                <p className="font-mono text-mono-sm text-light-on-surface-variant uppercase mb-2.5">
                  Thèmes prédéfinis
                </p>
                <div className="grid grid-cols-4 gap-2.5">
                  {THEMES.map((theme) => {
                    const active = selectedTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => {
                          setSelectedTheme(theme.id);
                          if (config.bg_mode !== "theme") updateCfg("bg_mode", "theme");
                        }}
                        className={`relative rounded-xl overflow-hidden border-2 transition-all text-left ${
                          active
                            ? "border-light-primary ring-2 ring-light-primary/15"
                            : "border-light-outline-variant/60 dark:border-dark-outline-variant hover:border-light-primary/50"
                        }`}
                      >
                        <div className="h-9 w-full" style={{ background: theme.preview }} />
                        <div className="py-1.5 px-2 bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex items-center justify-between">
                          <span className="font-label text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                            {theme.name}
                          </span>
                          {active && <Check className="w-3 h-3 text-light-primary shrink-0" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dégradés */}
              <div className="pt-4 border-t border-light-outline-variant/50 dark:border-dark-outline-variant">
                <p className="font-mono text-mono-sm text-light-on-surface-variant uppercase mb-2.5">
                  Dégradés Studio (8)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {GRADIENT_PRESETS.map((grad) => {
                    const active = config.bg_mode === "gradient" && config.bg_gradient_id === grad.id;
                    return (
                      <button
                        key={grad.id}
                        type="button"
                        onClick={() => {
                          updateCfg("bg_gradient_id", grad.id);
                          updateCfg("bg_mode", "gradient");
                        }}
                        className={`rounded-xl overflow-hidden border-2 text-left transition-all ${
                          active
                            ? "border-light-primary ring-2 ring-light-primary/15"
                            : "border-light-outline-variant/60 hover:border-light-primary/50"
                        }`}
                      >
                        <div className="h-10 w-full" style={{ background: grad.css }} />
                        <div className="px-2 py-1.5 bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex items-center justify-between">
                          <span className="font-label text-[11px] text-light-on-surface dark:text-dark-on-surface truncate">
                            {grad.name}
                          </span>
                          {active && <Check className="w-3 h-3 text-light-primary shrink-0" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Couleur unie & Motif */}
              <div className="pt-4 border-t border-light-outline-variant/50 dark:border-dark-outline-variant space-y-4">
                <div>
                  <p className="font-mono text-mono-sm text-light-on-surface-variant uppercase mb-2.5">
                    Couleur unie de fond
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {BG_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => {
                          setSelectedBgColor(color);
                          if (config.bg_mode === "theme" || config.bg_mode === "gradient") {
                            updateCfg("bg_mode", "solid");
                          }
                        }}
                        aria-label={`Couleur ${color}`}
                        className={`w-7 h-7 rounded-lg border-2 transition-transform ${
                          selectedBgColor === color
                            ? "border-light-primary ring-2 ring-light-primary/25 scale-110"
                            : "border-light-outline-variant/60 hover:scale-105"
                        }`}
                        style={{ background: color }}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 pt-3">
                    <label className="font-label text-label-sm text-light-on-surface-variant">
                      Code hex personnalisé :
                    </label>
                    <input
                      type="color"
                      value={selectedBgColor}
                      onChange={(e) => {
                        setSelectedBgColor(e.target.value);
                        updateCfg("bg_mode", "solid");
                      }}
                      className="w-8 h-8 rounded-lg border border-light-outline-variant cursor-pointer"
                    />
                    <Input
                      value={customBgColor}
                      onChange={(e) => {
                        setCustomBgColor(e.target.value);
                        if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) {
                          setSelectedBgColor(e.target.value);
                          updateCfg("bg_mode", "solid");
                        }
                      }}
                      placeholder="#0F172A"
                      className="w-28 h-8 font-mono text-mono-sm rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <p className="font-mono text-mono-sm text-light-on-surface-variant uppercase mb-2">
                    Trame / Motif géométrique
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                    {PATTERN_PRESETS.map((pt) => (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => updateCfg("bg_pattern_id", pt.id)}
                        className={`py-2 px-2 rounded-lg border font-label text-[11px] transition-colors ${
                          config.bg_pattern_id === pt.id
                            ? "bg-obsidian text-on-obsidian border-obsidian dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low/50 border-light-outline-variant/70 text-light-on-surface-variant hover:border-light-primary"
                        }`}
                      >
                        {pt.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Couleurs sur mesure : Accent, Cartes, Texte */}
              <div className="pt-4 border-t border-light-outline-variant/50 dark:border-dark-outline-variant space-y-4">
                <p className="font-mono text-mono-sm text-light-on-surface-variant uppercase">
                  Couleurs d&apos;accentuation et des blocs
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-3 rounded-xl bg-light-surface-container-low/50 dark:bg-dark-surface-container-low border border-light-outline-variant/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-sm">Couleur d&apos;accent</span>
                      {config.accent_color && (
                        <button
                          type="button"
                          onClick={() => updateCfg("accent_color", "")}
                          className="text-[10px] text-light-primary hover:underline"
                        >
                          Auto
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {ACCENT_SWATCHES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateCfg("accent_color", c)}
                          className={`w-5 h-5 rounded border ${
                            config.accent_color === c
                              ? "ring-2 ring-light-primary scale-110"
                              : "border-black/10"
                          }`}
                          style={{ background: c }}
                        />
                      ))}
                      <input
                        type="color"
                        value={config.accent_color || "#0055D4"}
                        onChange={(e) => updateCfg("accent_color", e.target.value)}
                        className="w-6 h-5 rounded cursor-pointer border border-light-outline-variant"
                      />
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-light-surface-container-low/50 dark:bg-dark-surface-container-low border border-light-outline-variant/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-sm">Fond des cartes</span>
                      {config.card_color && (
                        <button
                          type="button"
                          onClick={() => updateCfg("card_color", "")}
                          className="text-[10px] text-light-primary hover:underline"
                        >
                          Auto
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.card_color || "#ffffff"}
                        onChange={(e) => updateCfg("card_color", e.target.value)}
                        className="w-8 h-8 rounded-lg border border-light-outline-variant cursor-pointer"
                      />
                      <Input
                        value={config.card_color}
                        onChange={(e) => updateCfg("card_color", e.target.value)}
                        placeholder="Auto"
                        className="h-8 font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-light-surface-container-low/50 dark:bg-dark-surface-container-low border border-light-outline-variant/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-sm">Couleur du texte</span>
                      {config.text_color && (
                        <button
                          type="button"
                          onClick={() => updateCfg("text_color", "")}
                          className="text-[10px] text-light-primary hover:underline"
                        >
                          Auto
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.text_color || "#0f172a"}
                        onChange={(e) => updateCfg("text_color", e.target.value)}
                        className="w-8 h-8 rounded-lg border border-light-outline-variant cursor-pointer"
                      />
                      <Input
                        value={config.text_color}
                        onChange={(e) => updateCfg("text_color", e.target.value)}
                        placeholder="Auto"
                        className="h-8 font-mono text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Image d'arrière-plan + Flou & Voile */}
              <div className="pt-4 border-t border-light-outline-variant/50 dark:border-dark-outline-variant space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-light-primary" />
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Image d&apos;arrière-plan personnalisée
                    </p>
                  </div>
                  {profile?.plan === "free" && (
                    <span className="px-2.5 py-0.5 rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Pro
                    </span>
                  )}
                </div>

                {profile?.plan !== "free" ? (
                  <div className="space-y-3">
                    {bgImageUrl ? (
                      <div className="space-y-3">
                        <div className="relative rounded-xl overflow-hidden border border-light-outline-variant">
                          <img
                            src={bgImageUrl}
                            alt="Arrière-plan"
                            className="w-full h-36 object-cover"
                          />
                          <div className="absolute bottom-2.5 right-2.5 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handleDownloadBgImage}
                              disabled={downloadingBg}
                              className="px-2.5 py-1.5 bg-light-surface-container-lowest/95 text-light-on-surface rounded-lg font-label text-label-sm border border-light-outline-variant flex items-center gap-1"
                            >
                              {downloadingBg ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Download className="w-3.5 h-3.5" />
                              )}
                              <span>Télécharger</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => bgInputRef.current?.click()}
                              className="px-3 py-1.5 bg-light-surface-container-lowest/95 text-light-on-surface rounded-lg font-label text-label-sm border border-light-outline-variant flex items-center gap-1.5"
                            >
                              {uploadingBg ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-light-primary" />
                              ) : (
                                <Upload className="w-3.5 h-3.5 text-light-primary" />
                              )}
                              <span>Changer</span>
                            </button>
                            <button
                              type="button"
                              onClick={removeBgImage}
                              className="px-2.5 py-1.5 bg-obsidian/85 text-on-obsidian rounded-lg font-label text-label-sm flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 rounded-xl bg-light-surface-container-low/50 border border-light-outline-variant/60">
                          <div>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="font-label">Assombrissement</span>
                              <span className="font-mono tabular-nums">{config.bg_image_overlay}%</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={80}
                              step={5}
                              value={config.bg_image_overlay}
                              onChange={(e) =>
                                updateCfg("bg_image_overlay", Number(e.target.value))
                              }
                              className="w-full accent-light-primary"
                            />
                          </div>
                          <div>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="font-label">Flou d&apos;arrière-plan</span>
                              <span className="font-mono tabular-nums">{config.bg_image_blur}px</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={16}
                              step={1}
                              value={config.bg_image_blur}
                              onChange={(e) =>
                                updateCfg("bg_image_blur", Number(e.target.value))
                              }
                              className="w-full accent-light-primary"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => bgInputRef.current?.click()}
                        disabled={uploadingBg}
                        className="w-full py-7 rounded-xl border border-dashed border-light-outline-variant hover:border-light-primary transition-colors flex flex-col items-center gap-1.5 text-light-on-surface-variant hover:text-light-primary"
                      >
                        {uploadingBg ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <Upload className="w-5 h-5" />
                        )}
                        <span className="font-label text-label-sm">
                          {uploadingBg ? "Importation en cours..." : "Importer une image d'arrière-plan"}
                        </span>
                        <span className="text-xs">JPG, PNG, WebP — optimisé automatiquement</span>
                      </button>
                    )}
                    <input
                      ref={bgInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleBgImageUpload}
                    />
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-3">
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Débloquez les images d&apos;arrière-plan HD avec les offres Starter, Premium ou Business.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate("/dashboard/abonnement")}
                      className="px-4 py-2 rounded-lg bg-light-primary hover:bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm shrink-0 transition-colors"
                    >
                      Voir les offres
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* TAB 4: CARTES & BOUTONS */}
          {activeTab === "cards" && (
            <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-6">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  Style des cartes, liens & boutons
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                  Affinez les bordures, surfaces, ombres, animations au survol et icônes sociales.
                </p>
              </div>

              <div>
                <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-2 block">
                  Forme des boutons & liens
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {BUTTON_STYLES.map((style) => {
                    const active = selectedButton === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => setSelectedButton(style.id)}
                        className={`py-2.5 px-3 font-label text-label-sm transition-all border ${style.cls} ${
                          active
                            ? "bg-light-primary text-light-on-primary border-light-primary dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-light-outline-variant hover:border-light-primary"
                        }`}
                      >
                        {style.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-light-outline-variant/50 dark:border-dark-outline-variant">
                <div>
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-2 block">
                    Surface des cartes & blocs
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: "solid", label: "Unie" },
                      { id: "elevated", label: "Élevée" },
                      { id: "glass", label: "Verre" },
                      { id: "outline", label: "Contour" },
                      { id: "soft", label: "Douce" },
                      { id: "minimal", label: "Épurée" },
                    ].map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => updateCfg("card_surface_style", s.id as any)}
                        className={`py-2 rounded-lg border font-label text-[11px] transition-colors ${
                          config.card_surface_style === s.id
                            ? "bg-light-primary text-light-on-primary border-light-primary dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low/50 border-light-outline-variant/70 text-light-on-surface-variant hover:border-light-primary"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-2 block">
                    Épaisseur des bordures
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: "none", label: "Aucune" },
                      { id: "thin", label: "Fine 1px" },
                      { id: "medium", label: "Moyenne 2px" },
                    ].map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => updateCfg("card_border_width", b.id as any)}
                        className={`py-2 rounded-lg border font-label text-[11px] transition-colors ${
                          config.card_border_width === b.id
                            ? "bg-light-primary text-light-on-primary border-light-primary dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low/50 border-light-outline-variant/70 text-light-on-surface-variant hover:border-light-primary"
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-light-outline-variant/50 dark:border-dark-outline-variant">
                <div>
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-2 block">
                    Ombre des cartes
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: "none", label: "Plate" },
                      { id: "subtle", label: "Discrète" },
                      { id: "elevated", label: "Prononcée" },
                    ].map((sh) => (
                      <button
                        key={sh.id}
                        type="button"
                        onClick={() => updateCfg("card_shadow", sh.id as any)}
                        className={`py-2 rounded-lg border font-label text-[11px] transition-colors ${
                          config.card_shadow === sh.id
                            ? "bg-light-primary text-light-on-primary border-light-primary dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low/50 border-light-outline-variant/70 text-light-on-surface-variant hover:border-light-primary"
                        }`}
                      >
                        {sh.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-2 block">
                    Effet au survol
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: "border", label: "Bordure" },
                      { id: "lift", label: "Élévation" },
                      { id: "glow", label: "Halo" },
                    ].map((hv) => (
                      <button
                        key={hv.id}
                        type="button"
                        onClick={() => updateCfg("card_hover", hv.id as any)}
                        className={`py-2 rounded-lg border font-label text-[11px] transition-colors ${
                          config.card_hover === hv.id
                            ? "bg-light-primary text-light-on-primary border-light-primary dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low/50 border-light-outline-variant/70 text-light-on-surface-variant hover:border-light-primary"
                        }`}
                      >
                        {hv.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-light-outline-variant/50 dark:border-dark-outline-variant items-center">
                <div>
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-2 block">
                    Style des icônes sociales
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: "tinted", label: "Teintées" },
                      { id: "solid", label: "Unies" },
                      { id: "monochrome", label: "Monochrome" },
                      { id: "outline", label: "Contour" },
                    ].map((si) => (
                      <button
                        key={si.id}
                        type="button"
                        onClick={() => updateCfg("social_icon_style", si.id as any)}
                        className={`py-2 rounded-lg border font-label text-[11px] transition-colors ${
                          config.social_icon_style === si.id
                            ? "bg-light-primary text-light-on-primary border-light-primary dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low/50 border-light-outline-variant/70 text-light-on-surface-variant hover:border-light-primary"
                        }`}
                      >
                        {si.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-light-surface-container-low/60 dark:bg-dark-surface-container-low border border-light-outline-variant/60">
                  <div>
                    <p className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                      Sous-titres des liens
                    </p>
                    <p className="text-[11px] text-light-on-surface-variant">
                      Afficher le nom du réseau sous chaque lien
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={config.show_link_subtitles}
                    onClick={() => updateCfg("show_link_subtitles", !config.show_link_subtitles)}
                    className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors shrink-0 ${
                      config.show_link_subtitles
                        ? "bg-light-primary justify-end"
                        : "bg-light-surface-container dark:bg-dark-surface-container justify-start"
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* TAB 5: TYPO & EXTRAS */}
          {activeTab === "typo" && (
            <div className="space-y-5">
              <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-5">
                <div>
                  <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                    Typographie (14 polices)
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                    Choisissez la famille typographique et l&apos;échelle de titres.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {Object.entries(PORTFOLIO_FONT_MAP).map(([id, font]) => {
                    const active = selectedFont === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSelectedFont(id)}
                        className={`p-3 rounded-xl border flex items-center gap-3 text-left transition-all ${
                          active
                            ? "border-light-primary bg-cobalt-soft/35 dark:bg-dark-primary/15"
                            : "border-light-outline-variant/70 dark:border-dark-outline-variant hover:border-light-primary/50"
                        }`}
                      >
                        <span
                          className={`text-xl font-bold shrink-0 ${
                            active
                              ? "text-light-primary dark:text-dark-primary"
                              : "text-light-on-surface dark:text-dark-on-surface"
                          }`}
                          style={{ fontFamily: font.family }}
                        >
                          Aa
                        </span>
                        <div className="min-w-0">
                          <p className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface truncate">
                            {font.label}
                          </p>
                          <p className="text-[11px] text-light-on-surface-variant truncate">
                            {font.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-4 border-t border-light-outline-variant/50 dark:border-dark-outline-variant">
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-2 block">
                    Échelle des titres
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "compact", label: "Compact" },
                      { id: "standard", label: "Standard" },
                      { id: "editorial", label: "Éditorial XL" },
                    ].map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => updateCfg("heading_scale", sc.id as any)}
                        className={`py-2 rounded-lg border font-label text-label-sm transition-colors ${
                          config.heading_scale === sc.id
                            ? "bg-light-primary text-light-on-primary border-light-primary dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low/50 border-light-outline-variant/70 text-light-on-surface-variant hover:border-light-primary"
                        }`}
                      >
                        {sc.label}
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* Modules visibles & Pied de page */}
              <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-light-primary" />
                  <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                    Boutons d&apos;action & Pied de page
                  </h3>
                </div>

                <div className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50">
                  {[
                    {
                      key: "show_qr_button" as const,
                      title: "Bouton QR Code & Partage",
                      desc: "Permet aux visiteurs de scanner ou partager votre page.",
                    },
                    {
                      key: "show_vcard_button" as const,
                      title: "Bouton Ajouter aux contacts (.vcf)",
                      desc: "Enregistrement direct de votre fiche contact dans le téléphone.",
                    },
                    {
                      key: "show_support_button" as const,
                      title: "Bouton Soutien Mobile Money",
                      desc: "Bouton rapide Me soutenir dans la barre d'en-tête.",
                    },
                    {
                      key: "show_mobile_tabs" as const,
                      title: "Onglets de filtrage mobile (Tout / Liens / Boutique / Infos)",
                      desc: "Facilite la navigation quand votre page contient de nombreux blocs.",
                    },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-4 py-3"
                    >
                      <div>
                        <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                          {item.title}
                        </p>
                        <p className="text-xs text-light-on-surface-variant">
                          {item.desc}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={config[item.key]}
                        onClick={() => updateCfg(item.key, !config[item.key])}
                        className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors shrink-0 ${
                          config[item.key]
                            ? "bg-light-primary justify-end"
                            : "bg-light-surface-container dark:bg-dark-surface-container justify-start"
                        }`}
                      >
                        <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                      </button>
                    </div>
                  ))}

                  {profile?.plan !== "free" && (
                    <div className="flex items-center justify-between gap-4 py-3">
                      <div>
                        <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                          Masquer la mention AvyLink en pied de page
                        </p>
                        <p className="text-xs text-light-on-surface-variant">
                          Remplacer ou masquer « Propulsé par AvyLink ».
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={hideBranding}
                        onClick={() => setHideBranding(!hideBranding)}
                        className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors shrink-0 ${
                          hideBranding
                            ? "bg-light-primary justify-end"
                            : "bg-light-surface-container dark:bg-dark-surface-container justify-start"
                        }`}
                      >
                        <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface mb-1.5 block">
                    Texte personnalisé du pied de page (optionnel)
                  </label>
                  <Input
                    value={config.custom_footer_text}
                    onChange={(e) => updateCfg("custom_footer_text", e.target.value)}
                    placeholder="© 2025 Votre Marque — Tous droits réservés"
                    maxLength={80}
                    className="rounded-lg"
                  />
                </div>
              </section>
            </div>
          )}

          {/* Préréglages 1-clic & Modèles personnalisés (always accessible below active tab) */}
          <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Préréglages professionnels en 1 clic
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Appliquez une direction artistique complète instantanément
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/dashboard/modeles")}
                className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary hover:underline shrink-0"
              >
                <span>Catalogue ({TEMPLATES.length})</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {QUICK_PRESETS.map((preset) => (
                <div
                  key={preset.id}
                  className="p-3.5 rounded-xl border border-light-outline-variant/70 dark:border-dark-outline-variant bg-light-surface-container-low/40 dark:bg-dark-surface-container-low/40 flex flex-col justify-between gap-3"
                >
                  <div>
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {preset.name}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                      {preset.desc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const nextCfg = { ...config, ...preset.patch };
                      setSelectedTheme(preset.theme);
                      setSelectedButton(preset.button_style);
                      setSelectedFont(preset.font_style);
                      setSelectedBgColor(preset.background_color);
                      setConfig(nextCfg);
                      await onUpdate({
                        theme: preset.theme as any,
                        button_style: preset.button_style,
                        font_style: preset.font_style,
                        background_color: preset.background_color,
                        layout_style: nextCfg.layout_style,
                        avatar_position: nextCfg.header_alignment,
                        appearance_config: nextCfg as any,
                      } as Partial<Profile>);
                      toast({ title: `Préréglage "${preset.name}" appliqué` });
                    }}
                    className="w-full py-2 px-3 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant hover:border-light-primary hover:text-light-primary font-label text-label-sm transition-colors"
                  >
                    Appliquer
                  </button>
                </div>
              ))}
            </div>

            {/* Modèles sauvegardés par l'utilisateur */}
            <div className="pt-4 border-t border-light-outline-variant/50 dark:border-dark-outline-variant space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookmarkPlus className="w-4 h-4 text-light-primary" />
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Mes styles sauvegardés
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSaveForm(!showSaveForm)}
                  className="px-3 py-1.5 rounded-lg border border-light-outline-variant hover:border-light-primary font-label text-label-sm flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Sauvegarder l&apos;actuel</span>
                </button>
              </div>

              {showSaveForm && (
                <div className="flex gap-2 p-3 rounded-xl bg-light-surface-container-low border border-light-outline-variant/60">
                  <Input
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    placeholder="Nom de votre style..."
                    className="flex-1 h-9 text-sm rounded-lg"
                  />
                  <Button
                    onClick={handleSaveCustomTemplate}
                    disabled={savingTemplate || !templateName.trim()}
                    size="sm"
                    className="bg-light-primary text-light-on-primary rounded-lg h-9 px-4"
                  >
                    {savingTemplate ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                  </Button>
                </div>
              )}

              {customTemplates.length > 0 && (
                <div className="space-y-2">
                  {customTemplates.map((tpl) => (
                    <div
                      key={tpl.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl border border-light-outline-variant/60 bg-light-surface-container-low/40"
                    >
                      <div
                        className="w-7 h-7 rounded-lg shrink-0 border border-light-outline-variant/50"
                        style={{ background: tpl.background_color || "#ffffff" }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-label text-label-sm truncate">{tpl.name}</p>
                        <p className="font-mono text-[10px] text-light-on-surface-variant">
                          {tpl.font_style} · {tpl.button_style}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLoadCustomTemplate(tpl)}
                        className="px-2.5 py-1 rounded-lg border border-light-outline-variant hover:border-light-primary font-label text-label-sm"
                      >
                        Charger
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomTemplate(tpl.id)}
                        className="p-1.5 text-light-on-surface-variant hover:text-rose-accent transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right 5 Columns: Sticky Interactive Preview (Mobile / Desktop Toggle) */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 flex flex-col items-center gap-3">
          <div className="flex items-center justify-between w-full max-w-[360px]">
            <span className="font-mono text-[11px] text-light-on-surface-variant uppercase">
              Aperçu en direct
            </span>
            <div className="inline-flex p-0.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant/70">
              <button
                type="button"
                onClick={() => setPreviewDevice("mobile")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-label inline-flex items-center gap-1 ${
                  previewDevice === "mobile"
                    ? "bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary"
                    : "text-light-on-surface-variant"
                }`}
              >
                <Smartphone className="w-3 h-3" /> Mobile
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice("desktop")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-label inline-flex items-center gap-1 ${
                  previewDevice === "desktop"
                    ? "bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary"
                    : "text-light-on-surface-variant"
                }`}
              >
                <Monitor className="w-3 h-3" /> Desktop
              </button>
            </div>
          </div>

          <div
            className={`w-full ${
              previewDevice === "mobile" ? "max-w-[340px] rounded-[2rem] border-4" : "max-w-[440px] rounded-xl border-2"
            } border-obsidian bg-light-surface-container-lowest shadow-xl overflow-hidden flex flex-col transition-all`}
          >
            <div
              className="w-full min-h-[500px] flex flex-col justify-between relative"
              style={previewBgStyle}
            >
              {/* Pattern Overlay */}
              {config.bg_pattern_id !== "none" && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={patternCss}
                />
              )}

              {/* Image Dark/Blur Overlay */}
              {config.bg_mode === "image" && bgImageUrl && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundColor: `rgba(0,0,0,${config.bg_image_overlay / 100})`,
                    backdropFilter:
                      config.bg_image_blur > 0
                        ? `blur(${config.bg_image_blur}px)`
                        : undefined,
                  }}
                />
              )}

              <div className="relative z-10">
                {/* Cover Banner */}
                {config.cover_height !== "hidden" && (
                  <div
                    className={`w-full bg-obsidian relative overflow-hidden ${
                      config.cover_height === "compact"
                        ? "h-16"
                        : config.cover_height === "tall"
                          ? "h-36"
                          : "h-24"
                    }`}
                  >
                    {profile?.cover_url && !previewCoverErr ? (
                      <img
                        src={profile.cover_url}
                        alt="Couverture"
                        referrerPolicy="no-referrer"
                        onError={() => setPreviewCoverErr(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div
                        className="w-full h-full"
                        style={{
                          background:
                            config.cover_bg ||
                            "linear-gradient(135deg, #0F172A 0%, #1E293B 55%, #0055D4 100%)",
                        }}
                      />
                    )}
                    {config.cover_overlay !== "none" && (
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            config.cover_overlay === "dark"
                              ? "rgba(0,0,0,0.4)"
                              : config.cover_overlay === "subtle"
                                ? "rgba(0,0,0,0.18)"
                                : "linear-gradient(to top, rgba(0,0,0,0.45), transparent)",
                        }}
                      />
                    )}
                  </div>
                )}

                <div
                  className={`p-5 ${config.cover_height !== "hidden" ? "-mt-9" : "pt-6"} flex flex-col gap-3 ${
                    config.header_alignment === "left"
                      ? "items-start text-left"
                      : config.header_alignment === "right"
                        ? "items-end text-right"
                        : "items-center text-center"
                  }`}
                >
                  <div className="relative">
                    {profile?.avatar_url && !previewAvatarErr ? (
                      <img
                        src={profile.avatar_url}
                        alt={profile.display_name || "Avatar"}
                        referrerPolicy="no-referrer"
                        onError={() => setPreviewAvatarErr(true)}
                        className={`${avatarSizeClass} ${avatarShapeClass} ${avatarBorderClass} object-cover shadow-md`}
                        style={
                          config.avatar_border === "accent"
                            ? { borderColor: previewAccent }
                            : undefined
                        }
                      />
                    ) : (
                      <div
                        className={`${avatarSizeClass} ${avatarShapeClass} ${avatarBorderClass} text-white flex items-center justify-center font-display text-2xl shadow-md`}
                        style={{
                          background: config.avatar_bg || previewAccent,
                          borderColor:
                            config.avatar_border === "accent"
                              ? previewAccent
                              : "#ffffff",
                        }}
                      >
                        {(profile?.display_name || profile?.username || "A")[0].toUpperCase()}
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

                  {config.status_enabled && config.status_text && (
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-medium"
                      style={{
                        background: isDarkPreview
                          ? "rgba(255,255,255,0.14)"
                          : "rgba(15,23,42,0.07)",
                        color: previewTextColor,
                      }}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          config.status_tone === "busy"
                            ? "bg-amber-500"
                            : config.status_tone === "booking"
                              ? "bg-blue-500"
                              : config.status_tone === "neutral"
                                ? "bg-slate-400"
                                : "bg-emerald-500"
                        }`}
                      />
                      {config.status_text}
                    </span>
                  )}

                  <div>
                    <p
                      className={`font-bold leading-tight ${
                        config.heading_scale === "compact"
                          ? "text-base"
                          : config.heading_scale === "editorial"
                            ? "text-2xl"
                            : "text-lg"
                      }`}
                      style={{ color: previewTextColor, fontFamily: currentFont.family }}
                    >
                      {profile?.display_name || "Votre Nom"}
                    </p>
                    <p className="font-mono text-[11px]" style={{ color: previewMutedColor }}>
                      @{profile?.username || "profil"}
                    </p>
                  </div>

                  {profile?.bio && (
                    <p
                      className="text-xs line-clamp-2"
                      style={{ color: previewMutedColor }}
                    >
                      {profile.bio}
                    </p>
                  )}

                  {/* Quick Actions Row preview */}
                  {(config.show_qr_button || config.show_vcard_button || config.show_support_button) && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {config.show_vcard_button && (
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-medium rounded-md border"
                          style={{
                            borderColor: isDarkPreview
                              ? "rgba(255,255,255,0.2)"
                              : "rgba(15,23,42,0.15)",
                            color: previewTextColor,
                          }}
                        >
                          <UserPlus className="w-3 h-3" /> Contact
                        </span>
                      )}
                      {config.show_qr_button && (
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-medium rounded-md border"
                          style={{
                            borderColor: isDarkPreview
                              ? "rgba(255,255,255,0.2)"
                              : "rgba(15,23,42,0.15)",
                            color: previewTextColor,
                          }}
                        >
                          <QrCode className="w-3 h-3" /> QR
                        </span>
                      )}
                      {config.show_support_button && (
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-medium rounded-md text-white"
                          style={{ background: previewAccent }}
                        >
                          <Heart className="w-3 h-3" /> Soutenir
                        </span>
                      )}
                    </div>
                  )}

                  {/* Cards Preview */}
                  <div
                    className={`w-full pt-1 ${
                      config.layout_style === "bento" || config.layout_style === "showcase_grid"
                        ? "grid grid-cols-2"
                        : "flex flex-col"
                    }`}
                    style={{
                      gap:
                        config.block_spacing === "compact"
                          ? "6px"
                          : config.block_spacing === "airy"
                            ? "14px"
                            : "9px",
                    }}
                  >
                    <div
                      className={`${
                        config.layout_style === "bento" || config.layout_style === "showcase_grid"
                          ? "col-span-2"
                          : ""
                      } py-2.5 px-4 text-center font-label text-label-sm ${currentBtnObj.cls}`}
                      style={{
                        background: config.button_bg || previewAccent,
                        color: config.button_text_color || "#ffffff",
                        border: config.button_border || undefined,
                      }}
                    >
                      Travailler ensemble
                    </div>
                    <div
                      className={`py-2.5 px-3.5 flex items-center gap-2 font-label text-label-sm ${currentBtnObj.cls}`}
                      style={cardSurfaceStyle}
                    >
                      <Link2 className="w-3.5 h-3.5 shrink-0" style={{ color: previewAccent }} />
                      <div className="min-w-0 text-left">
                        <p className="truncate text-xs">Portfolio & Projets</p>
                        {config.show_link_subtitles && (
                          <p className="text-[9px] opacity-65">Site web</p>
                        )}
                      </div>
                    </div>
                    <div
                      className={`py-2.5 px-3.5 flex items-center gap-2 font-label text-label-sm ${currentBtnObj.cls}`}
                      style={cardSurfaceStyle}
                    >
                      <Link2 className="w-3.5 h-3.5 shrink-0" style={{ color: previewAccent }} />
                      <div className="min-w-0 text-left">
                        <p className="truncate text-xs">Boutique & Offres</p>
                        {config.show_link_subtitles && (
                          <p className="text-[9px] opacity-65">Mobile Money</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {!hideBranding && (
                <div className="relative z-10 py-3 text-center">
                  <p className="font-mono text-[10px]" style={{ color: previewMutedColor }}>
                    {config.custom_footer_text || "Propulsé par AvyLink"}
                  </p>
                </div>
              )}
            </div>
          </div>
          <span className="font-mono text-mono-sm text-light-on-surface-variant">
            {currentThemeObj.name} · {currentBtnObj.label} · {currentFont.label}
          </span>
        </aside>
      </div>
    </div>
  );
}
