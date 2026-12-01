import { useState } from "react";
import {
  ArrowLeft,
  Save,
  Loader2,
  Star,
  Search,
  BarChart2,
  Target,
  Link2,
  Smartphone,
  ChevronRight,
  CheckCircle2,
  Sparkles,
  Share2,
  Bookmark,
  Briefcase,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import type { Tables } from "@/lib/types";

type Profile = Tables<"profiles">;

interface Props {
  profile: Profile | null;
  onUpdate: (updates: Partial<Profile>) => Promise<void>;
  onBack: () => void;
}

type ActiveSection =
  | null
  | "favicon"
  | "seo"
  | "analytics"
  | "pixel"
  | "pixels_all"
  | "utm";

export default function DashboardAdvancedSettings({
  profile,
  onUpdate,
  onBack,
}: Props) {
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState<ActiveSection>(null);
  const [saving, setSaving] = useState(false);
  const p = profile as Record<string, unknown> | null;
  const [form, setForm] = useState({
    seo_title: (p?.seo_title as string) || "",
    seo_description: (p?.seo_description as string) || "",
    google_analytics_id: (p?.google_analytics_id as string) || "",
    facebook_pixel_id: (p?.facebook_pixel_id as string) || "",
    favicon_url: (p?.favicon_url as string) || "",
    tiktok_pixel_id: (p?.tiktok_pixel_id as string) || "",
    snapchat_pixel_id: (p?.snapchat_pixel_id as string) || "",
    pinterest_tag_id: (p?.pinterest_tag_id as string) || "",
    linkedin_insight_tag: (p?.linkedin_insight_tag as string) || "",
  });

  const save = async (fields: Partial<typeof form>) => {
    if (!profile) return;
    setSaving(true);
    await onUpdate(fields as Partial<Profile>);
    setSaving(false);
    toast({ title: "Réglages avancés sauvegardés" });
  };

  const SECTIONS = [
    {
      id: "favicon" as ActiveSection,
      icon: Star,
      title: "Icône de favori (Favicon)",
      desc: "Icône affichée dans les onglets du navigateur et l'écran d'accueil.",
    },
    {
      id: "seo" as ActiveSection,
      icon: Search,
      title: "Référencement SEO",
      desc: "Améliorez la visibilité de votre page auprès des moteurs de recherche.",
    },
    {
      id: "analytics" as ActiveSection,
      icon: BarChart2,
      title: "Google Analytics (GA4)",
      desc: "Mesurez précisément l'audience et les conversions avec GA4.",
    },
    {
      id: "pixel" as ActiveSection,
      icon: Target,
      title: "Meta / Facebook Pixel",
      desc: "Ajoutez le code pixel Facebook pour le reciblage et les conversions.",
    },
    {
      id: "pixels_all" as ActiveSection,
      icon: Smartphone,
      title: "Tous les Pixels publicitaires",
      desc: "TikTok, Snapchat, Pinterest, LinkedIn — tous vos pixels en un seul endroit.",
    },
    {
      id: "utm" as ActiveSection,
      icon: Link2,
      title: "Paramètres UTM automatiques",
      desc: "Suivi automatique des sources et campagnes dans Google Analytics.",
    },
  ];

  if (activeSection) {
    const section = SECTIONS.find((s) => s.id === activeSection)!;
    const SectionIcon = section.icon;

    return (
      <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-5">
        <button
          type="button"
          onClick={() => setActiveSection(null)}
          className="inline-flex items-center gap-2 text-sm font-medium text-light-primary dark:text-dark-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Retour aux réglages avancés
        </button>

        <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-light-outline-variant/50 dark:border-dark-outline-variant">
            <div className="w-10 h-10 rounded-xl bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0">
              <SectionIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-2xl text-light-on-surface dark:text-dark-on-surface leading-tight">
                {section.title}
              </h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {section.desc}
              </p>
            </div>
          </div>

          {activeSection === "favicon" && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface mb-1.5 block">
                  URL de l&apos;icône
                </label>
                <Input
                  value={form.favicon_url}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, favicon_url: e.target.value }))
                  }
                  placeholder="https://..."
                  className="rounded-lg border-light-outline-variant dark:border-dark-outline-variant"
                />
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1.5">
                  Format recommandé : 32×32 ou 64×64 px (PNG, ICO)
                </p>
              </div>
              {form.favicon_url && (
                <div className="flex items-center gap-3 p-3 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-xl">
                  <img
                    src={form.favicon_url}
                    alt="Favicon"
                    className="w-8 h-8 rounded object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                  <span className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                    Aperçu de l&apos;icône
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={() =>
                  save({ favicon_url: form.favicon_url } as Partial<Profile>)
                }
                disabled={saving}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Sauvegarder
              </button>
            </div>
          )}

          {activeSection === "seo" && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface mb-1.5 block">
                  Titre SEO
                </label>
                <Input
                  value={form.seo_title}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, seo_title: e.target.value }))
                  }
                  placeholder="Mon profil - Nom | AvyLink"
                  maxLength={60}
                  className="rounded-lg border-light-outline-variant dark:border-dark-outline-variant"
                />
                <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  {form.seo_title.length}/60 caractères
                </p>
              </div>
              <div>
                <label className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface mb-1.5 block">
                  Description SEO
                </label>
                <textarea
                  value={form.seo_description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, seo_description: e.target.value }))
                  }
                  placeholder="Découvrez mon profil AvyLink..."
                  maxLength={160}
                  rows={3}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm text-light-on-surface dark:text-dark-on-surface resize-none focus:outline-none focus:ring-2 focus:ring-light-primary/30"
                />
                <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  {form.seo_description.length}/160 caractères
                </p>
              </div>
              {(form.seo_title || form.seo_description) && (
                <div className="p-4 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5">
                    Aperçu Google
                  </p>
                  <p className="text-light-primary dark:text-dark-primary text-sm font-semibold">
                    {form.seo_title || "Titre de votre page"}
                  </p>
                  <p className="font-mono text-success text-xs mt-0.5">
                    avylink.app/u/{profile?.username || "..."}
                  </p>
                  <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant text-xs mt-1">
                    {form.seo_description || "Description..."}
                  </p>
                </div>
              )}
              <button
                type="button"
                onClick={() =>
                  save({
                    seo_title: form.seo_title,
                    seo_description: form.seo_description,
                  } as Partial<Profile>)
                }
                disabled={saving}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Sauvegarder
              </button>
            </div>
          )}

          {activeSection === "analytics" && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface mb-1.5 block">
                  ID de mesure Google Analytics
                </label>
                <Input
                  value={form.google_analytics_id}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      google_analytics_id: e.target.value,
                    }))
                  }
                  placeholder="G-XXXXXXXXXX"
                  className="rounded-lg font-mono border-light-outline-variant dark:border-dark-outline-variant"
                />
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1.5">
                  Admin → Propriété → Flux de données
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  save({
                    google_analytics_id: form.google_analytics_id,
                  } as Partial<Profile>)
                }
                disabled={saving}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Sauvegarder
              </button>
            </div>
          )}

          {activeSection === "pixel" && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface mb-1.5 block">
                  ID du pixel Facebook
                </label>
                <Input
                  value={form.facebook_pixel_id}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      facebook_pixel_id: e.target.value,
                    }))
                  }
                  placeholder="123456789012345"
                  className="rounded-lg font-mono border-light-outline-variant dark:border-dark-outline-variant"
                />
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1.5">
                  Facebook Events Manager → Pixels
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  save({
                    facebook_pixel_id: form.facebook_pixel_id,
                  } as Partial<Profile>)
                }
                disabled={saving}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Sauvegarder
              </button>
            </div>
          )}

          {activeSection === "pixels_all" && (
            <div className="space-y-4">
              {[
                {
                  key: "tiktok_pixel_id",
                  label: "TikTok Pixel ID",
                  placeholder: "XXXXXXXXXXXXXXXXX",
                  Icon: Sparkles,
                  help: "TikTok Ads Manager → Assets → Events",
                },
                {
                  key: "snapchat_pixel_id",
                  label: "Snapchat Pixel ID",
                  placeholder: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
                  Icon: Share2,
                  help: "Snapchat Ads Manager → Events Manager",
                },
                {
                  key: "pinterest_tag_id",
                  label: "Pinterest Tag ID",
                  placeholder: "123456789",
                  Icon: Bookmark,
                  help: "Pinterest Ads → Conversions → Tag",
                },
                {
                  key: "linkedin_insight_tag",
                  label: "LinkedIn Insight Tag",
                  placeholder: "123456",
                  Icon: Briefcase,
                  help: "LinkedIn Campaign Manager → Insight Tag",
                },
              ].map((pixel) => (
                <div
                  key={pixel.key}
                  className="p-4 rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <pixel.Icon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                    <label className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {pixel.label}
                    </label>
                  </div>
                  <Input
                    value={(form as Record<string, string>)[pixel.key] || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, [pixel.key]: e.target.value }))
                    }
                    placeholder={pixel.placeholder}
                    className="rounded-lg font-mono text-xs border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest"
                  />
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {pixel.help}
                  </p>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  save({
                    tiktok_pixel_id: form.tiktok_pixel_id,
                    snapchat_pixel_id: form.snapchat_pixel_id,
                    pinterest_tag_id: form.pinterest_tag_id,
                    linkedin_insight_tag: form.linkedin_insight_tag,
                  } as Partial<Profile>)
                }
                disabled={saving}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Sauvegarder tous les pixels
              </button>
            </div>
          )}

          {activeSection === "utm" && (
            <div className="space-y-4">
              <div className="p-4 bg-success-soft rounded-xl border border-success/20 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-success">
                    Paramètres UTM actifs automatiquement
                  </p>
                  <p className="text-xs text-success/80 mt-0.5">
                    Les paramètres UTM sont automatiquement ajoutés à tous vos
                    liens sortants.
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant">
                {[
                  ["utm_source", "avylink"],
                  ["utm_medium", "social"],
                  ["utm_campaign", "[titre du lien]"],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between px-4 py-3"
                  >
                    <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {k}
                    </span>
                    <span className="font-mono text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {v}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-light-primary dark:text-dark-primary hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Retour aux paramètres
      </button>

      <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant overflow-hidden">
        <div className="px-5 py-4 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
          <h2 className="font-display text-2xl text-light-on-surface dark:text-dark-on-surface">
            Réglages avancés
          </h2>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            Configuration SEO, Google Analytics et pixels de tracking
          </p>
        </div>

        <div className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant">
          {SECTIONS.map((section) => {
            const SectionIcon = section.icon;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => setActiveSection(section.id)}
                className="w-full flex items-start gap-3.5 px-5 py-4 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors text-left"
              >
                <div className="w-9 h-9 rounded-lg bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0 mt-0.5">
                  <SectionIcon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {section.title}
                  </p>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 leading-relaxed">
                    {section.desc}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 mt-1" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
