import { useState, useEffect } from "react";
import {
  Save,
  Loader2,
  LogOut,
  Trash2,
  Bell,
  Globe,
  ChevronRight,
  HelpCircle,
  Mail,
  Facebook,
  Instagram,
  Settings2,
  Wallet,
  MessageSquare,
  ExternalLink,
  Sun,
  Moon,
  BookOpen,
  Download,
  Palette,
  ArrowLeft,
  Headphones,
  Check,
  AlertTriangle,
  UserCircle2,
  Presentation,
} from "lucide-react";
import { firestoreDB as supabase } from "@/lib/db";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { signOut } from "@/lib/auth";
import { useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { useLanguage } from "@/hooks/useLanguage";
import type { Tables } from "@/lib/types";
import {
  APP_PALETTES,
  DEFAULT_APP_PALETTE_ID,
  applyAppPalette,
  getStoredAppPalette,
  resolveAppPalette,
  setStoredAppPalette,
} from "@/lib/appPalette";
import DashboardAdvancedSettings from "./DashboardAdvancedSettings";
import DashboardFormMessages from "./DashboardFormMessages";
import PresentationViewerModal from "@/components/PresentationViewerModal";

type Profile = Tables<"profiles">;

interface Props {
  profile: Profile | null;
  onUpdate: (updates: Partial<Profile>) => Promise<void>;
}

type SubPage = null | "advanced" | "messages" | "wallet" | "domain";

export default function DashboardSettings({ profile, onUpdate }: Props) {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const { lang, setLang } = useLanguage();
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showPresentation, setShowPresentation] = useState(false);
  const [notifs, setNotifs] = useState(() => {
    try {
      const saved = localStorage.getItem("avylink_notifs");
      return saved
        ? JSON.parse(saved)
        : { newVisitor: true, weeklyReport: true, tips: true };
    } catch {
      return { newVisitor: true, weeklyReport: true, tips: true };
    }
  });
  const [subPage, setSubPage] = useState<SubPage>(null);

  useEffect(() => {
    localStorage.setItem("avylink_notifs", JSON.stringify(notifs));
  }, [notifs]);

  const [customDomain, setCustomDomain] = useState(
    ((profile as Record<string, unknown> | null)?.custom_domain as string) || "",
  );
  const [savingDomain, setSavingDomain] = useState(false);
  const [appPalette, setAppPalette] = useState<string>(
    () => profile?.app_palette || getStoredAppPalette(),
  );
  const [customHex, setCustomHex] = useState<string>(() => {
    const initial = profile?.app_palette || getStoredAppPalette();
    return initial.startsWith("custom:")
      ? initial.slice(7)
      : resolveAppPalette(initial).primaryHex;
  });
  const [savingPalette, setSavingPalette] = useState(false);

  useEffect(() => {
    setCustomDomain(
      ((profile as Record<string, unknown> | null)?.custom_domain as string) ||
        "",
    );
    if (profile?.app_palette) {
      setAppPalette(profile.app_palette);
      setCustomHex(resolveAppPalette(profile.app_palette).primaryHex);
    }
  }, [profile]);

  const handleSelectPalette = async (paletteValue: string, label?: string) => {
    setAppPalette(paletteValue);
    const resolved = applyAppPalette(paletteValue);
    setStoredAppPalette(paletteValue);
    setCustomHex(resolved.primaryHex);

    if (profile) {
      setSavingPalette(true);
      try {
        await onUpdate({ app_palette: paletteValue } as Partial<Profile>);
      } finally {
        setSavingPalette(false);
      }
    }

    toast({
      title: `Palette « ${label || resolved.name} » activée`,
      description: "La couleur principale de l'application a été mise à jour.",
    });
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
    toast({ title: "Déconnexion réussie" });
  };

  const handleSaveNotifs = async () => {
    setSaving(true);
    localStorage.setItem("avylink_notifs", JSON.stringify(notifs));
    await new Promise((r) => setTimeout(r, 350));
    setSaving(false);
    toast({ title: "Préférences enregistrées" });
  };

  const handleSaveDomain = async () => {
    if (!profile) return;
    if (profile.plan === "free" || profile.plan === "starter") {
      toast({
        title: "Plan Premium requis",
        description: "Le domaine personnalisé est inclus dès le plan Premium.",
        variant: "destructive",
      });
      navigate("/dashboard/abonnement");
      return;
    }
    setSavingDomain(true);
    const cleaned = customDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "");
    setCustomDomain(cleaned);
    await onUpdate({ custom_domain: cleaned } as Partial<Profile>);
    setSavingDomain(false);
    toast({
      title: "Domaine personnalisé enregistré",
      description: cleaned
        ? `${cleaned} est lié à votre profil.`
        : "Domaine supprimé.",
    });
  };

  const handleRequestDeletion = async () => {
    if (!profile || !user) return;
    await supabase.from("support_tickets").insert({
      user_id: user.id,
      subject: `Demande de suppression de compte (@${profile.username})`,
      category: "account",
      priority: "high",
      message: `L'utilisateur ${user.email} (@${profile.username}) a demandé la suppression définitive de son compte depuis les paramètres.`,
      status: "open",
    });
    setConfirmDelete(false);
    toast({
      title: "Demande enregistrée",
      description:
        "Un ticket de suppression prioritaire a été transmis au support.",
    });
  };

  if (subPage === "advanced")
    return (
      <DashboardAdvancedSettings
        profile={profile}
        onUpdate={onUpdate}
        onBack={() => setSubPage(null)}
      />
    );

  if (subPage === "messages")
    return (
      <DashboardFormMessages
        profile={profile}
        onBack={() => setSubPage(null)}
      />
    );

  if (subPage === "domain")
    return (
      <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-5">
        <button
          type="button"
          onClick={() => setSubPage(null)}
          className="inline-flex items-center gap-2 text-xs font-medium text-light-primary dark:text-dark-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Retour aux paramètres du compte
        </button>

        <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Domaine personnalisé
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Connectez votre propre nom de domaine (ex: liens.monentreprise.com)
                </p>
              </div>
            </div>
            <span className="font-mono text-[11px] font-medium text-light-primary">
              PRO
            </span>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface block">
              Nom de domaine
            </label>
            <Input
              value={customDomain}
              onChange={(e) => setCustomDomain(e.target.value)}
              placeholder="liens.monsite.com"
              className="rounded-lg font-mono text-sm border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface"
            />
          </div>

          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/60 dark:border-dark-outline-variant p-4 space-y-2.5 text-xs">
            <p className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              Configuration DNS (Enregistrement CNAME)
            </p>
            <div className="grid grid-cols-3 gap-2 font-mono bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-3 rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant">
              <div>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-[10px]">
                  Type
                </span>
                <strong className="text-light-on-surface dark:text-dark-on-surface">
                  CNAME
                </strong>
              </div>
              <div>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-[10px]">
                  Hôte
                </span>
                <strong className="text-light-on-surface dark:text-dark-on-surface">
                  liens (ou @)
                </strong>
              </div>
              <div>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-[10px]">
                  Cible
                </span>
                <strong className="text-light-primary dark:text-dark-primary">
                  cname.avylink.app
                </strong>
              </div>
            </div>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              Une fois l&apos;enregistrement DNS ajouté chez votre hébergeur (OVH, Namecheap, Cloudflare), enregistrez le domaine ci-dessous. Le certificat SSL HTTPS est généré automatiquement.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSaveDomain}
            disabled={savingDomain}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-lg bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs font-semibold transition-colors disabled:opacity-60"
          >
            {savingDomain ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Enregistrer le domaine
          </button>
        </div>
      </div>
    );

  const generalItems = [
    {
      icon: UserCircle2,
      label: "Paramètres du profil",
      desc: "Photo, bannière de couverture, nom, bio et lien personnel",
      onClick: () => navigate("/dashboard/profil"),
    },
    {
      icon: Palette,
      label: "Apparence & personnalisation du portfolio",
      desc: "Couleurs, polices, mise en page, cartes et arrière-plan",
      onClick: () => navigate("/dashboard/apparence"),
    },
    {
      icon: Globe,
      label: "Configuration DNS / Domaine",
      desc: "Guide CNAME et certificat SSL",
      onClick: () => setSubPage("domain"),
    },
    {
      icon: MessageSquare,
      label: "Messages de formulaire",
      desc: "Consulter les soumissions reçues",
      onClick: () => setSubPage("messages"),
    },
    {
      icon: Wallet,
      label: "Mon portefeuille",
      desc: "Revenus et retraits Mobile Money",
      onClick: () => navigate("/dashboard/portefeuille"),
    },
    {
      icon: Settings2,
      label: "Réglages avancés (SEO & Pixels)",
      desc: "Balises SEO, Google Analytics, Pixels publicitaires",
      onClick: () => setSubPage("advanced"),
    },
  ];

  const contactItems = [
    {
      icon: Presentation,
      label: "Présentation AvyLink (15 slides)",
      onClick: () => setShowPresentation(true),
    },
    {
      icon: BookOpen,
      label: "Guide d'utilisation AvyLink",
      onClick: () => navigate("/dashboard/aide"),
    },
    {
      icon: HelpCircle,
      label: "Centre d'aide",
      onClick: () => navigate("/dashboard/aide"),
    },
    {
      icon: Headphones,
      label: "Contacter le support",
      onClick: () => navigate("/dashboard/support"),
    },
    {
      icon: Mail,
      label: "Envoyer un email au support",
      href: "mailto:avydigitalbusiness@gmail.com",
    },
    {
      icon: Facebook,
      label: "AvyLink sur Facebook",
      href: "https://facebook.com",
    },
    {
      icon: Instagram,
      label: "AvyLink sur Instagram",
      href: "https://instagram.com",
    },
  ];

  const initial = (profile?.display_name || user?.email || "U")[0].toUpperCase();
  const planLabel = profile?.plan ? `Plan ${profile.plan}` : "Plan Gratuit";

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-6 pb-20 md:pb-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
        <div>
          <h2 className="text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
            Paramètres du compte
          </h2>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            Profil actif, domaine personnalisé et préférences de l&apos;espace
          </p>
        </div>
        <button
          type="button"
          onClick={handleSaveNotifs}
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs font-semibold transition-colors shrink-0 disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Check className="w-3.5 h-3.5" />
          )}
          Enregistrer
        </button>
      </div>

      {/* Identity & Direct Link to Profile Settings */}
      <section className="p-4 sm:p-5 rounded-xl bg-obsidian text-on-obsidian flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={profile.display_name || "Profil"}
              className="w-12 h-12 rounded-lg object-cover border border-white/20 shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-lg bg-light-primary text-light-on-primary flex items-center justify-center text-lg font-semibold shrink-0">
              {initial}
            </div>
          )}
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-on-obsidian truncate">
              {profile?.display_name || "Mon profil"}
            </h3>
            <p className="font-mono text-xs text-obsidian-muted truncate">
              {user?.email} · {planLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate("/dashboard/profil")}
            className="px-3.5 py-2 rounded-lg bg-light-primary text-light-on-primary text-xs font-medium hover:bg-light-primary-container transition-colors"
          >
            Modifier le profil
          </button>
          {profile?.plan !== "business" && (
            <button
              type="button"
              onClick={() => navigate("/dashboard/abonnement")}
              className="px-3.5 py-2 rounded-lg bg-dark-surface-container-low text-on-obsidian text-xs font-medium hover:bg-dark-surface-container transition-colors border border-dark-outline-variant/60"
            >
              Abonnement
            </button>
          )}
        </div>
      </section>

      {/* Studio & Profile Shortcuts */}
      <section className="space-y-2.5">
        <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
          Profil &amp; Studio
        </h3>
        <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant overflow-hidden">
          {generalItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <item.icon className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                    {item.label}
                  </p>
                  <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {item.desc}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" />
            </button>
          ))}
        </div>
      </section>

      {/* Custom Domain Inline Card */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
            Domaine personnalisé
          </h3>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSubPage("domain")}
              className="text-xs font-medium text-light-primary dark:text-dark-primary hover:underline"
            >
              Guide DNS
            </button>
            <span className="font-mono text-[11px] text-light-on-surface-variant">
              PRO
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Input
            id="custom-domain"
            type="text"
            value={customDomain}
            onChange={(e) => setCustomDomain(e.target.value)}
            placeholder="liens.monsite.com"
            className="flex-1 min-w-0 rounded-lg border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest font-mono text-xs sm:text-sm"
          />
          <button
            type="button"
            onClick={handleSaveDomain}
            disabled={savingDomain}
            className="px-4 py-2 rounded-lg bg-light-primary text-light-on-primary text-xs font-medium shrink-0 hover:bg-light-primary-container transition-colors disabled:opacity-60"
          >
            {savingDomain ? "..." : "Enregistrer"}
          </button>
        </div>
      </section>

      {/* Preferences: Theme & Language */}
      <section className="space-y-2.5">
        <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
          Préférences d&apos;affichage
        </h3>
        <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant">
          <div className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
            <span className="text-xs sm:text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
              Thème de l&apos;interface
            </span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low">
              {[
                { id: "light", label: "Clair", Icon: Sun },
                { id: "dark", label: "Sombre", Icon: Moon },
              ].map((t) => {
                const active = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTheme(t.id);
                      toast({ title: `Mode ${t.label.toLowerCase()} activé` });
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                      active
                        ? "bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface shadow-sm"
                        : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"
                    }`}
                  >
                    <t.Icon className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
            <span className="text-xs sm:text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
              Langue
            </span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low">
              {(
                [
                  { id: "fr", label: "Français" },
                  { id: "en", label: "English" },
                ] as const
              ).map((l) => {
                const active = lang === l.id;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      setLang(l.id);
                      toast({
                        title:
                          l.id === "fr"
                            ? "Langue : Français"
                            : "Language: English",
                      });
                    }}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                      active
                        ? "bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-primary dark:text-dark-primary shadow-sm"
                        : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"
                    }`}
                  >
                    {l.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-3.5 sm:p-4 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs sm:text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                  Palette de couleur principale
                </p>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  Modifie la couleur d&apos;accentuation de toute l&apos;interface (boutons, onglets et menus)
                </p>
              </div>
              {appPalette !== DEFAULT_APP_PALETTE_ID && (
                <button
                  type="button"
                  disabled={savingPalette}
                  onClick={() =>
                    handleSelectPalette(DEFAULT_APP_PALETTE_ID, "Cobalt Exécutif")
                  }
                  className="text-[11px] font-medium text-light-primary dark:text-dark-primary hover:underline shrink-0"
                >
                  Réinitialiser
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {APP_PALETTES.map((pal) => {
                const isSelected = appPalette === pal.id;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    disabled={savingPalette}
                    onClick={() => handleSelectPalette(pal.id, pal.name)}
                    className={`group relative p-2.5 rounded-lg border text-left transition-all ${
                      isSelected
                        ? "border-light-primary dark:border-dark-primary bg-cobalt-soft/50 dark:bg-dark-primary/15"
                        : "border-light-outline-variant/80 dark:border-dark-outline-variant hover:border-light-primary/60 bg-light-surface-container-low/50 dark:bg-dark-surface-container-low"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-2">
                      <div className="flex items-center -space-x-1">
                        <span
                          className="w-5 h-5 rounded-md border border-white/80 dark:border-obsidian shadow-xs"
                          style={{ backgroundColor: pal.primaryHex }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-md border border-white/80 dark:border-obsidian"
                          style={{ backgroundColor: pal.softHex }}
                        />
                      </div>
                      {isSelected && (
                        <span className="w-4 h-4 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {pal.name}
                    </p>
                    <p className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {pal.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <label
                  htmlFor="custom-app-palette-color"
                  className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
                >
                  Couleur personnalisée
                </label>
                <input
                  id="custom-app-palette-color"
                  type="color"
                  value={customHex}
                  onChange={(e) => setCustomHex(e.target.value.toUpperCase())}
                  className="w-8 h-8 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-transparent cursor-pointer p-0.5"
                />
                <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {customHex}
                </span>
              </div>
              <button
                type="button"
                disabled={savingPalette}
                onClick={() =>
                  handleSelectPalette(`custom:${customHex}`, `Personnalisée (${customHex})`)
                }
                className="px-3 py-1.5 rounded-lg bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs font-medium transition-colors disabled:opacity-60"
              >
                Appliquer cette couleur
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Notifications */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
            Notifications
          </h3>
          <span className="inline-flex items-center gap-1 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <Bell className="w-3.5 h-3.5" /> Alertes
          </span>
        </div>
        <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant">
          {[
            {
              key: "newVisitor" as const,
              label: "Ventes, pourboires & visiteurs",
              desc: "Alerte lors d'une nouvelle activité",
            },
            {
              key: "weeklyReport" as const,
              label: "Rapport hebdomadaire",
              desc: "Résumé des vues et clics chaque semaine",
            },
            {
              key: "tips" as const,
              label: "Recommandations",
              desc: "Suggestions pour optimiser votre portfolio",
            },
          ].map((item) => {
            const enabled = Boolean(notifs[item.key]);
            return (
              <div
                key={item.key}
                className="p-3.5 sm:p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                    {item.label}
                  </p>
                  <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {item.desc}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={item.label}
                  onClick={() =>
                    setNotifs((n: Record<string, boolean>) => ({
                      ...n,
                      [item.key]: !n[item.key],
                    }))
                  }
                  className={`w-10 h-5 rounded-full p-0.5 flex items-center transition-colors shrink-0 ${
                    enabled
                      ? "bg-light-primary justify-end"
                      : "bg-light-surface-container dark:bg-dark-surface-container justify-start"
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-light-on-primary shadow-sm" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* PWA Install Card */}
      <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-primary flex items-center justify-center shrink-0">
            <Download className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              Application mobile (PWA)
            </h3>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              Installez AvyLink directement sur votre écran d&apos;accueil
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate("/install")}
          className="px-3.5 py-2 rounded-lg bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs font-medium shrink-0 transition-colors"
        >
          Installer
        </button>
      </section>

      {/* Presentation Card */}
      <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0">
            <Presentation className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              Présentation AvyLink
            </h3>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              Visionnez ou lisez la présentation complète (diaporama &amp; PDF)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowPresentation(true)}
          className="px-3.5 py-2 rounded-lg bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs font-medium shrink-0 transition-colors"
        >
          Voir la présentation
        </button>
      </section>

      {/* Assistance & Useful Links */}
      <section className="space-y-2.5">
        <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
          Assistance &amp; liens utiles
        </h3>
        <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant overflow-hidden">
          {contactItems.map((item) => {
            const inner = (
              <>
                <div className="flex items-center gap-3 min-w-0">
                  <item.icon className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
                  <span className="text-xs sm:text-sm font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                    {item.label}
                  </span>
                </div>
                {"href" in item && item.href ? (
                  <ExternalLink className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" />
                )}
              </>
            );
            if ("onClick" in item && item.onClick) {
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className="w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors text-left"
                >
                  {inner}
                </button>
              );
            }
            return (
              <a
                key={item.label}
                href={item.href}
                target={item.href?.startsWith("http") ? "_blank" : undefined}
                rel="noopener noreferrer"
                className="w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors"
              >
                {inner}
              </a>
            );
          })}
        </div>
      </section>

      {/* Account Actions */}
      <section className="flex flex-col gap-2.5 pt-2">
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full py-2.5 px-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-xs sm:text-sm font-medium hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors inline-flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          Se déconnecter
        </button>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="w-full py-2.5 px-5 rounded-lg border border-rose-accent/30 bg-rose-soft/40 text-light-error text-xs sm:text-sm font-medium hover:bg-rose-soft/70 transition-colors inline-flex items-center justify-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Supprimer mon compte
          </button>
        ) : (
          <div className="rounded-xl bg-rose-soft/70 border border-light-error/30 p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-light-error shrink-0 mt-0.5" />
              <p className="text-xs text-light-error font-medium leading-relaxed">
                Confirmer la demande de suppression définitive de votre compte et de toutes vos pages AvyLink ?
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="flex-1 py-2 rounded-lg bg-light-surface-container-lowest text-light-on-surface text-xs font-semibold border border-light-outline-variant"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleRequestDeletion}
                className="flex-1 py-2 rounded-lg bg-light-error text-light-on-error text-xs font-semibold"
              >
                Confirmer la suppression
              </button>
            </div>
          </div>
        )}
      </section>

      <PresentationViewerModal
        open={showPresentation}
        onClose={() => setShowPresentation(false)}
      />
    </div>
  );
}
