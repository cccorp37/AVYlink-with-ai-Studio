import { useState, useEffect } from "react";
import {
  Crown,
  ExternalLink,
  Check,
  Plug,
  Zap,
  X,
  Save,
  Loader2,
  Settings2,
  BarChart3,
  CreditCard,
} from "lucide-react";
import SocialIcon from "@/components/SocialIcon";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { firestoreDB as supabase } from "@/lib/db";
import type { Tables } from "@/lib/types";

type Profile = Tables<"profiles">;
interface Props {
  profile: Profile | null;
  onUpdate: (updates: Partial<Profile>) => Promise<void>;
}

interface IntegrationDef {
  id: string;
  name: string;
  category: string;
  desc: string;
  socialKey?: string;
  lucideIcon?: "analytics" | "stripe";
  isPro: boolean;
  href: string;
  configFields: {
    key: string;
    label: string;
    placeholder: string;
    help: string;
  }[];
  profileField?: keyof Profile;
}

function IntegrationIcon({
  def,
  size = 24,
}: {
  def: IntegrationDef;
  size?: number;
}) {
  if (def.socialKey) return <SocialIcon platform={def.socialKey} size={size} />;
  if (def.lucideIcon === "analytics")
    return <BarChart3 size={size} className="text-amber-accent" />;
  if (def.lucideIcon === "stripe")
    return <CreditCard size={size} className="text-light-primary" />;
  return null;
}

const INTEGRATIONS: IntegrationDef[] = [
  {
    id: "google_analytics",
    name: "Google Analytics",
    category: "Analytics",
    desc: "Suivez le trafic de votre page avec Google Analytics",
    lucideIcon: "analytics",
    isPro: false,
    href: "https://analytics.google.com",
    configFields: [
      {
        key: "measurement_id",
        label: "ID de mesure",
        placeholder: "G-XXXXXXXXXX",
        help: "Admin → Propriété → Flux de données",
      },
    ],
    profileField: "google_analytics_id",
  },
  {
    id: "facebook_pixel",
    name: "Facebook Pixel",
    category: "Pixels",
    desc: "Reciblage et conversions Facebook/Meta Ads",
    socialKey: "facebook",
    isPro: false,
    href: "https://business.facebook.com",
    configFields: [
      {
        key: "pixel_id",
        label: "ID du Pixel",
        placeholder: "123456789012345",
        help: "Facebook Events Manager → Pixels",
      },
    ],
    profileField: "facebook_pixel_id",
  },
  {
    id: "tiktok_pixel",
    name: "TikTok Pixel",
    category: "Pixels",
    desc: "Tracking des conversions TikTok Ads",
    socialKey: "tiktok",
    isPro: true,
    href: "https://ads.tiktok.com",
    configFields: [
      {
        key: "pixel_id",
        label: "TikTok Pixel ID",
        placeholder: "XXXXXXXXXXXXXXXXX",
        help: "TikTok Ads Manager → Assets → Events",
      },
    ],
    profileField: "tiktok_pixel_id",
  },
  {
    id: "snapchat_pixel",
    name: "Snapchat Pixel",
    category: "Pixels",
    desc: "Tracking des conversions Snapchat Ads",
    socialKey: "snapchat",
    isPro: true,
    href: "https://ads.snapchat.com",
    configFields: [
      {
        key: "pixel_id",
        label: "Snapchat Pixel ID",
        placeholder: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
        help: "Snapchat Ads Manager → Events Manager",
      },
    ],
    profileField: "snapchat_pixel_id",
  },
  {
    id: "pinterest_tag",
    name: "Pinterest Tag",
    category: "Pixels",
    desc: "Tracking des conversions Pinterest Ads",
    socialKey: "pinterest",
    isPro: true,
    href: "https://ads.pinterest.com",
    configFields: [
      {
        key: "tag_id",
        label: "Pinterest Tag ID",
        placeholder: "123456789",
        help: "Pinterest Ads → Conversions → Tag",
      },
    ],
    profileField: "pinterest_tag_id",
  },
  {
    id: "linkedin_insight",
    name: "LinkedIn Insight",
    category: "Pixels",
    desc: "Tracking LinkedIn Campaign Manager",
    socialKey: "linkedin",
    isPro: true,
    href: "https://www.linkedin.com/campaignmanager",
    configFields: [
      {
        key: "tag_id",
        label: "LinkedIn Insight Tag",
        placeholder: "123456",
        help: "LinkedIn Campaign Manager → Insight Tag",
      },
    ],
    profileField: "linkedin_insight_tag",
  },
  {
    id: "whatsapp",
    name: "WhatsApp Business",
    category: "Communication",
    desc: "Bouton WhatsApp direct sur votre page publique",
    socialKey: "whatsapp",
    isPro: false,
    href: "https://wa.me",
    configFields: [
      {
        key: "phone",
        label: "Numéro WhatsApp",
        placeholder: "+237690000000",
        help: "Format international avec indicatif pays",
      },
      {
        key: "message",
        label: "Message pré-rempli (optionnel)",
        placeholder: "Bonjour, je viens de votre AvyLink !",
        help: "Ce message sera pré-rempli quand un visiteur clique",
      },
    ],
  },
  {
    id: "spotify",
    name: "Spotify",
    category: "Musique",
    desc: "Affichez vos playlists Spotify sur votre page",
    socialKey: "spotify",
    isPro: false,
    href: "https://open.spotify.com",
    configFields: [
      {
        key: "profile_url",
        label: "URL du profil ou playlist",
        placeholder: "https://open.spotify.com/playlist/...",
        help: "Copiez le lien de partage Spotify",
      },
    ],
  },
  {
    id: "youtube",
    name: "YouTube",
    category: "Vidéo",
    desc: "Intégrez votre chaîne YouTube sur votre page",
    socialKey: "youtube",
    isPro: false,
    href: "https://youtube.com",
    configFields: [
      {
        key: "channel_url",
        label: "URL de la chaîne",
        placeholder: "https://youtube.com/@machaîne",
        help: "Lien vers votre chaîne YouTube",
      },
      {
        key: "channel_id",
        label: "ID de chaîne (optionnel)",
        placeholder: "UC...",
        help: "Nécessaire pour le bouton d'abonnement",
      },
    ],
  },
  {
    id: "stripe",
    name: "Stripe",
    category: "Paiement",
    desc: "Acceptez des paiements par carte sur votre page AvyLink",
    lucideIcon: "stripe",
    isPro: true,
    href: "https://stripe.com",
    configFields: [
      {
        key: "account_id",
        label: "ID du compte Stripe",
        placeholder: "acct_...",
        help: "Stripe Dashboard → Settings → Account details",
      },
    ],
  },
];

const CATEGORIES = [
  "Tous",
  "Analytics",
  "Pixels",
  "Communication",
  "Musique",
  "Vidéo",
  "Paiement",
];

interface IntegrationRecord {
  id: string;
  integration_id: string;
  is_connected: boolean;
  config: Record<string, string>;
}

export default function DashboardIntegrations({ profile, onUpdate }: Props) {
  const { toast } = useToast();
  const [activeCategory, setActiveCategory] = useState("Tous");
  const [integrations, setIntegrations] = useState<IntegrationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [configuring, setConfiguring] = useState<string | null>(null);
  const [configForm, setConfigForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    const load = async () => {
      const { data } = await supabase
        .from("integrations")
        .select("*")
        .eq("profile_id", profile.id);
      setIntegrations(
        (data || []).map((d) => ({
          id: d.id,
          integration_id: d.integration_id,
          is_connected: d.is_connected,
          config: (d.config as Record<string, string>) || {},
        })),
      );
      setLoading(false);
    };
    load();
  }, [profile]);

  const getRecord = (integrationId: string) =>
    integrations.find((i) => i.integration_id === integrationId);
  const isConnected = (integrationId: string) =>
    !!getRecord(integrationId)?.is_connected;

  const openConfig = (def: IntegrationDef) => {
    if (def.isPro && profile?.plan === "free") {
      toast({
        title: "Fonctionnalité Premium",
        description: "Passez au plan Premium pour activer cette intégration.",
        variant: "destructive",
      });
      return;
    }
    const existing = getRecord(def.id);
    const initialConfig: Record<string, string> = {};
    def.configFields.forEach((f) => {
      if (existing?.config[f.key]) {
        initialConfig[f.key] = existing.config[f.key];
      } else if (def.profileField && f.key === def.configFields[0].key) {
        initialConfig[f.key] =
          ((profile as Record<string, unknown>)?.[
            def.profileField
          ] as string) || "";
      } else {
        initialConfig[f.key] = "";
      }
    });
    setConfigForm(initialConfig);
    setConfiguring(def.id);
  };

  const saveConfig = async (def: IntegrationDef) => {
    if (!profile) return;
    setSaving(true);
    const hasValues = Object.values(configForm).some((v) => v.trim());

    try {
      if (def.profileField && def.configFields[0]) {
        const value = configForm[def.configFields[0].key] || "";
        await onUpdate({
          [def.profileField]: value || null,
        } as Partial<Profile>);
      }

      const existing = getRecord(def.id);
      if (existing) {
        await supabase
          .from("integrations")
          .update({
            is_connected: hasValues,
            config: configForm,
          })
          .eq("id", existing.id);
        setIntegrations((prev) =>
          prev.map((i) =>
            i.id === existing.id
              ? { ...i, is_connected: hasValues, config: configForm }
              : i,
          ),
        );
      } else if (hasValues) {
        const { data } = await supabase
          .from("integrations")
          .insert({
            profile_id: profile.id,
            integration_id: def.id,
            is_connected: true,
            config: configForm,
          })
          .select()
          .single();
        if (data) {
          setIntegrations((prev) => [
            ...prev,
            {
              id: data.id,
              integration_id: data.integration_id,
              is_connected: data.is_connected,
              config: (data.config as Record<string, string>) || {},
            },
          ]);
        }
      }

      toast({
        title: hasValues
          ? `${def.name} connecté`
          : `${def.name} déconnecté`,
      });
      setConfiguring(null);
    } catch {
      toast({
        title: "Erreur",
        description: "Impossible de sauvegarder",
        variant: "destructive",
      });
    }
    setSaving(false);
  };

  const disconnect = async (def: IntegrationDef) => {
    const existing = getRecord(def.id);
    if (!existing) return;
    await supabase
      .from("integrations")
      .update({ is_connected: false, config: {} })
      .eq("id", existing.id);
    if (def.profileField) {
      await onUpdate({ [def.profileField]: null } as Partial<Profile>);
    }
    setIntegrations((prev) =>
      prev.map((i) =>
        i.id === existing.id ? { ...i, is_connected: false, config: {} } : i,
      ),
    );
    toast({ title: `${def.name} déconnecté` });
    setConfiguring(null);
  };

  const filtered = INTEGRATIONS.filter(
    (i) => activeCategory === "Tous" || i.category === activeCategory,
  );
  const connectedCount = integrations.filter((i) => i.is_connected).length;

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-6 pb-20 md:pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0">
            <Plug className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-3xl text-light-on-surface dark:text-dark-on-surface leading-tight">
              Intégrations
            </h1>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Connecte tes pixels, analytics et outils préférés
            </p>
          </div>
        </div>
        <div className="px-3.5 py-1.5 rounded-full bg-obsidian text-on-obsidian font-mono text-xs font-semibold w-fit">
          {connectedCount} actif{connectedCount > 1 ? "s" : ""}
        </div>
      </div>

      {/* Category filter */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors shrink-0 ${
              activeCategory === cat
                ? "bg-cobalt-soft text-light-primary"
                : "bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-light-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((integration) => {
            const connected = isConnected(integration.id);
            return (
              <div
                key={integration.id}
                className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-4 flex flex-col justify-between gap-4 hover:border-light-primary/40 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="w-11 h-11 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-center shrink-0">
                      <IntegrationIcon def={integration} size={24} />
                    </div>
                    <div className="flex items-center gap-1.5">
                      {integration.isPro && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-soft text-on-amber-accent font-mono text-[10px] font-semibold">
                          <Crown className="w-2.5 h-2.5" /> PRO
                        </span>
                      )}
                      {connected && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-soft text-success font-mono text-[10px] font-semibold">
                          <Check className="w-2.5 h-2.5" /> Actif
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {integration.name}
                    </h3>
                    <span className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {integration.category}
                    </span>
                  </div>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {integration.desc}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openConfig(integration)}
                    className={`flex-1 py-2 px-3 rounded-full text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
                      connected
                        ? "bg-success-soft text-success hover:opacity-90"
                        : integration.isPro && profile?.plan === "free"
                          ? "bg-amber-soft text-on-amber-accent hover:opacity-90"
                          : "bg-light-primary hover:bg-light-primary-container text-light-on-primary"
                    }`}
                  >
                    {connected ? (
                      <>
                        <Settings2 className="w-3.5 h-3.5" /> Configurer
                      </>
                    ) : integration.isPro && profile?.plan === "free" ? (
                      "Passer Pro"
                    ) : (
                      "Connecter"
                    )}
                  </button>
                  <a
                    href={integration.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Configuration modal */}
      {configuring &&
        (() => {
          const def = INTEGRATIONS.find((i) => i.id === configuring)!;
          const connected = isConnected(def.id);
          return (
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={(e) => {
                if (e.target === e.currentTarget) setConfiguring(null);
              }}
            >
              <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-xl w-full max-w-md shadow-2xl flex flex-col max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between p-5 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-center">
                      <IntegrationIcon def={def} size={22} />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {def.name}
                      </h3>
                      <p className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {def.category}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfiguring(null)}
                    className="p-1.5 rounded-full hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {def.desc}
                  </p>

                  {def.configFields.map((field) => (
                    <div key={field.key}>
                      <label className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface mb-1 block">
                        {field.label}
                      </label>
                      <Input
                        value={configForm[field.key] || ""}
                        onChange={(e) =>
                          setConfigForm((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        placeholder={field.placeholder}
                        className="rounded-lg font-mono text-xs border-light-outline-variant dark:border-dark-outline-variant"
                      />
                      <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                        {field.help}
                      </p>
                    </div>
                  ))}

                  {connected && (
                    <div className="flex items-center gap-2 p-3 bg-success-soft rounded-xl text-success text-xs font-semibold">
                      <Check className="w-4 h-4" /> Intégration active
                    </div>
                  )}
                </div>

                <div className="p-5 border-t border-light-outline-variant/60 dark:border-dark-outline-variant flex gap-2">
                  <button
                    type="button"
                    onClick={() => saveConfig(def)}
                    disabled={saving}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs font-semibold transition-colors disabled:opacity-60"
                  >
                    {saving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    {connected ? "Mettre à jour" : "Connecter"}
                  </button>
                  {connected && (
                    <button
                      type="button"
                      onClick={() => disconnect(def)}
                      className="px-4 py-2.5 rounded-full bg-rose-soft text-light-error text-xs font-semibold hover:opacity-90"
                    >
                      Déconnecter
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

      {/* Tips banner */}
      <div className="rounded-xl bg-obsidian text-on-obsidian p-5 flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-lg bg-amber-accent text-on-amber-accent flex items-center justify-center shrink-0">
          <Zap className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-on-obsidian mb-1">
            Comment ça marche ?
          </h3>
          <p className="text-xs text-obsidian-muted leading-relaxed">
            Clique sur &laquo; Connecter &raquo; pour configurer une
            intégration. Renseigne tes identifiants (Pixel ID, URL, etc.) et ils
            seront automatiquement injectés sur ta page publique à chaque
            visite.
          </p>
        </div>
      </div>
    </div>
  );
}
