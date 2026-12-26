import { useState, useEffect } from "react";
import {
  Crown,
  Check,
  Sparkles,
  Calculator,
  Tag,
  Receipt,
  X,
  Star,
  Rocket,
  Briefcase,
  Zap,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { PaymentModal } from "@/components/PaymentModal";
import { firestoreDB as supabase } from "@/lib/db";
import { useAuth } from "@/hooks/useAuth";
import type { Tables } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";

type Profile = Tables<"profiles">;

interface Props {
  profile: Profile | null;
}

interface PlanDef {
  id: "free" | "starter" | "premium" | "business";
  name: string;
  tagline: string;
  badge?: string;
  popular?: boolean;
  price: { monthly: number; yearly: number };
  commission: string;
  features: string[];
  Icon: typeof Star;
}

const PLANS: PlanDef[] = [
  {
    id: "free",
    name: "Gratuit",
    tagline: "Pour découvrir AvyLink et partager ses premiers liens",
    price: { monthly: 0, yearly: 0 },
    commission: "Standard",
    Icon: Star,
    features: [
      "Liens illimités & QR Code de base",
      "Carte de visite vCard (.vcf)",
      "Thèmes classiques",
      "Blocs essentiels (Texte, Entête, Réseaux)",
      "Statistiques de vues (7 jours)",
    ],
  },
  {
    id: "starter",
    name: "Starter",
    tagline: "Idéal pour les créateurs qui lancent leur audience",
    badge: "Nouveau",
    price: { monthly: 1500, yearly: 15000 },
    commission: "Frais réduits",
    Icon: Rocket,
    features: [
      "Tout le plan Gratuit inclus",
      "Pourboires Mobile Money (Tip Jar)",
      "Bouton WhatsApp Direct & Compte à rebours",
      "Modèles Créatifs & Grille Bento",
      "Suppression du logo AvyLink",
      "Statistiques sur 30 jours",
    ],
  },
  {
    id: "premium",
    name: "Premium",
    tagline: "Le choix n°1 des influenceurs, coachs et freelances",
    badge: "Populaire",
    popular: true,
    price: { monthly: 2500, yearly: 25000 },
    commission: "+2% dépôt · 10% retrait",
    Icon: Sparkles,
    features: [
      "Tout le plan Starter inclus",
      "Badge Vérifié officiel (5 styles au choix)",
      "Tous les modèles Pro, Festival & Néon",
      "Boutique Mobile Money (jusqu'à 15 articles)",
      "Domaine personnalisé & SEO avancé",
      "Pixels Marketing (Meta, TikTok, Google)",
      "Support prioritaire WhatsApp",
    ],
  },
  {
    id: "business",
    name: "Business",
    tagline: "La suite complète e-commerce, formations & agences",
    badge: "Puissance Max",
    price: { monthly: 5850, yearly: 58500 },
    commission: "Prioritaire",
    Icon: Briefcase,
    features: [
      "Tout le plan Premium inclus",
      "Boutique E-Commerce illimitée",
      "Vente de Packs de Formation & Fichiers Lourds",
      "Carte de chaleur (Heatmap) & A/B Testing",
      "Gestion d'équipe (jusqu'à 5 membres)",
      "Clés API & Webhooks temps réel",
      "Accompagnement VIP dédié 24/7",
    ],
  },
];

const PROMO_CODES: Record<string, { discountPercent: number; label: string }> =
  {
    AVYLINK20: { discountPercent: 20, label: "-20% Créateur AvyLink" },
    WELCOME10: { discountPercent: 10, label: "-10% Offre Bienvenue" },
    CREATOR25: { discountPercent: 25, label: "-25% Pack Ambassadeur" },
  };

const COMPARISON_ROWS = [
  {
    label: "Liens & QR Code Studio HD",
    free: true,
    starter: true,
    premium: true,
    business: true,
  },
  {
    label: "Carte de visite vCard (.vcf)",
    free: true,
    starter: true,
    premium: true,
    business: true,
  },
  {
    label: "Pourboires Mobile Money (Tip Jar)",
    free: true,
    starter: true,
    premium: true,
    business: true,
  },
  {
    label: "Masquer le branding AvyLink",
    free: false,
    starter: true,
    premium: true,
    business: true,
  },
  {
    label: "Modèles Pro, Bento & Festival",
    free: false,
    starter: true,
    premium: true,
    business: true,
  },
  {
    label: "Badge Vérifié personnalisable",
    free: false,
    starter: false,
    premium: true,
    business: true,
  },
  {
    label: "Boutique Mobile Money",
    free: "—",
    starter: "3 articles",
    premium: "15 articles",
    business: "Illimité",
  },
  {
    label: "Packs Formation & Fichiers lourds",
    free: false,
    starter: false,
    premium: false,
    business: true,
  },
  {
    label: "Pixels (TikTok, Facebook, Google)",
    free: false,
    starter: false,
    premium: true,
    business: true,
  },
  {
    label: "Heatmap, A/B Testing, API & Équipe",
    free: false,
    starter: false,
    premium: false,
    business: true,
  },
];

export default function DashboardSubscription({ profile }: Props) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const [paymentPlan, setPaymentPlan] = useState<PlanDef | null>(null);
  const [paymentOpen, setPaymentOpen] = useState(false);

  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountPercent: number;
    label: string;
  } | null>(null);

  const [simSalesPerMonth, setSimSalesPerMonth] = useState(15);
  const [simAvgPrice, setSimAvgPrice] = useState(5000);

  const [billingHistory, setBillingHistory] = useState<
    Record<string, unknown>[]
  >([]);
  const [usageStats, setUsageStats] = useState({
    links: 0,
    blocks: 0,
    products: 0,
  });

  const currentPlan = (profile?.plan || "free") as PlanDef["id"];

  useEffect(() => {
    if (!profile) return;
    Promise.all([
      supabase.from("profile_links").select("id").eq("profile_id", profile.id),
      supabase.from("page_blocks").select("id").eq("profile_id", profile.id),
      supabase.from("store_items").select("id").eq("profile_id", profile.id),
    ]).then(([l, b, s]) => {
      setUsageStats({
        links: l.data?.length || 0,
        blocks: b.data?.length || 0,
        products: s.data?.length || 0,
      });
    });

    if (user) {
      supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .then(({ data }) => {
          if (data) {
            setBillingHistory(
              (data as Record<string, unknown>[])
                .filter((t) => t.type === "subscription" || Number(t.amount) > 0)
                .slice(0, 8),
            );
          }
        });
    }
  }, [profile?.id, user?.id]);

  const handleApplyPromo = () => {
    const clean = promoInput.trim().toUpperCase();
    if (!clean) return;
    const found = PROMO_CODES[clean];
    if (!found) {
      toast({
        title: "Code promo invalide",
        description: "Essaie par exemple AVYLINK20 ou WELCOME10.",
        variant: "destructive",
      });
      return;
    }
    setAppliedPromo({ code: clean, ...found });
    toast({
      title: `Code ${clean} activé`,
      description: `Réduction immédiate de ${found.discountPercent}% sur tous les abonnements.`,
    });
  };

  const getDiscountedPrice = (rawPrice: number) => {
    if (!appliedPromo || rawPrice === 0) return rawPrice;
    return Math.round(rawPrice * (1 - appliedPromo.discountPercent / 100));
  };

  const handleUpgrade = (plan: PlanDef) => {
    if (plan.id === "free") return;
    setPaymentPlan(plan);
    setPaymentOpen(true);
  };

  const estMonthlyRevenue = simSalesPerMonth * simAvgPrice;

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-6 pb-20 md:pb-8">
      {/* Obsidian Top Plan Status Card */}
      <div className="rounded-xl bg-obsidian text-on-obsidian p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Crown className="w-5 h-5 text-amber-accent" />
            <h1 className="font-display text-2xl sm:text-3xl text-on-obsidian leading-tight">
              Abonnement &amp; Facturation
            </h1>
            <span className="px-2.5 py-0.5 rounded-full font-mono text-[11px] font-semibold uppercase bg-amber-accent text-on-amber-accent">
              Plan {currentPlan}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-obsidian-muted max-w-xl">
            Débloque la monétisation Mobile Money, le badge vérifié et les
            modèles Pro sans engagement.
          </p>
        </div>

        {/* Active Usage Counters */}
        <div className="grid grid-cols-3 gap-2 bg-dark-surface-container-low p-3 rounded-xl border border-dark-outline-variant shrink-0">
          <div className="text-center px-3">
            <p className="font-display text-2xl text-on-obsidian leading-none tabular-nums">
              {usageStats.links}
            </p>
            <p className="font-mono text-[10px] text-obsidian-muted mt-1">
              Liens
            </p>
          </div>
          <div className="text-center px-3 border-x border-dark-outline-variant">
            <p className="font-display text-2xl text-on-obsidian leading-none tabular-nums">
              {usageStats.blocks}
            </p>
            <p className="font-mono text-[10px] text-obsidian-muted mt-1">
              Blocs
            </p>
          </div>
          <div className="text-center px-3">
            <p className="font-display text-2xl text-amber-accent leading-none tabular-nums">
              {usageStats.products}
            </p>
            <p className="font-mono text-[10px] text-obsidian-muted mt-1">
              Produits
            </p>
          </div>
        </div>
      </div>

      {/* Billing Cycle Toggle + Promo Code Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-4">
        <div className="flex items-center gap-1 p-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low">
          <button
            type="button"
            onClick={() => setBilling("monthly")}
            className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
              billing === "monthly"
                ? "bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface shadow-sm"
                : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
            }`}
          >
            Mensuel
          </button>
          <button
            type="button"
            onClick={() => setBilling("yearly")}
            className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 ${
              billing === "yearly"
                ? "bg-light-primary text-light-on-primary"
                : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
            }`}
          >
            <span>Annuel</span>
            <span className="text-[10px] font-bold bg-success-soft text-success px-2 py-0.5 rounded-full">
              -17%
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {appliedPromo ? (
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-success-soft text-success text-xs font-semibold">
              <Tag className="w-3.5 h-3.5" />
              <span>
                {appliedPromo.code} ({appliedPromo.label})
              </span>
              <button
                type="button"
                onClick={() => {
                  setAppliedPromo(null);
                  setPromoInput("");
                }}
                className="p-0.5 hover:opacity-75"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-48">
                <Tag className="w-3.5 h-3.5 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Code promo (ex: AVYLINK20)"
                  className="pl-8 h-9 rounded-full text-xs border-light-outline-variant dark:border-dark-outline-variant"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyPromo}
                className="h-9 px-4 rounded-full bg-cobalt-soft text-light-primary text-xs font-semibold hover:opacity-90 shrink-0"
              >
                Appliquer
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 4-Tier Pricing Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {PLANS.map((plan) => {
          const isCurrentPlan = currentPlan === plan.id;
          const rawPrice = plan.price[billing];
          const finalPrice = getDiscountedPrice(rawPrice);
          const PlanIcon = plan.Icon;
          const isBusiness = plan.id === "business";

          return (
            <div
              key={plan.id}
              className={`rounded-xl p-5 relative flex flex-col justify-between transition-colors ${
                isBusiness
                  ? "bg-obsidian text-on-obsidian border border-obsidian"
                  : plan.popular
                    ? "bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-2 border-light-primary"
                    : isCurrentPlan
                      ? "bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-2 border-success"
                      : "bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant"
              }`}
            >
              {plan.badge && (
                <div
                  className={`absolute -top-2.5 left-4 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                    plan.popular
                      ? "bg-light-primary text-light-on-primary"
                      : isBusiness
                        ? "bg-amber-accent text-on-amber-accent"
                        : "bg-cobalt-soft text-light-primary"
                  }`}
                >
                  {plan.badge}
                </div>
              )}

              {isCurrentPlan && (
                <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full text-[10px] font-bold bg-success-soft text-success">
                  Actif
                </div>
              )}

              <div>
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${
                    isBusiness
                      ? "bg-amber-accent text-on-amber-accent"
                      : plan.popular
                        ? "bg-light-primary text-light-on-primary"
                        : "bg-cobalt-soft text-light-primary"
                  }`}
                >
                  <PlanIcon className="w-5 h-5" />
                </div>

                <h3
                  className={`font-display text-2xl leading-tight ${
                    isBusiness
                      ? "text-on-obsidian"
                      : "text-light-on-surface dark:text-dark-on-surface"
                  }`}
                >
                  {plan.name}
                </h3>
                <p
                  className={`text-xs mt-1 min-h-[34px] ${
                    isBusiness
                      ? "text-obsidian-muted"
                      : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  }`}
                >
                  {plan.tagline}
                </p>

                <div
                  className={`mt-4 mb-4 pb-4 border-b ${
                    isBusiness
                      ? "border-dark-outline-variant"
                      : "border-light-outline-variant/60 dark:border-dark-outline-variant"
                  }`}
                >
                  {rawPrice === 0 ? (
                    <div className="flex items-baseline gap-1">
                      <span className="font-display text-3xl text-light-on-surface dark:text-dark-on-surface">
                        0 XAF
                      </span>
                      <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        / toujours
                      </span>
                    </div>
                  ) : (
                    <div>
                      {appliedPromo && (
                        <p
                          className={`text-xs line-through ${
                            isBusiness
                              ? "text-obsidian-muted"
                              : "text-light-on-surface-variant"
                          }`}
                        >
                          {rawPrice.toLocaleString("fr-FR")} XAF
                        </p>
                      )}
                      <div className="flex items-baseline gap-1">
                        <span
                          className={`font-display text-3xl tabular-nums ${
                            isBusiness
                              ? "text-on-obsidian"
                              : "text-light-on-surface dark:text-dark-on-surface"
                          }`}
                        >
                          {finalPrice.toLocaleString("fr-FR")}
                        </span>
                        <span
                          className={`font-mono text-xs ${
                            isBusiness
                              ? "text-obsidian-muted"
                              : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                          }`}
                        >
                          XAF/{billing === "monthly" ? "mois" : "an"}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2 mb-6">
                  {plan.features.map((f) => (
                    <div
                      key={f}
                      className={`flex items-start gap-2 text-xs leading-snug ${
                        isBusiness
                          ? "text-on-obsidian/90"
                          : "text-light-on-surface dark:text-dark-on-surface"
                      }`}
                    >
                      <Check
                        className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                          isBusiness
                            ? "text-amber-accent"
                            : "text-light-primary dark:text-dark-primary"
                        }`}
                      />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleUpgrade(plan)}
                disabled={isCurrentPlan || plan.id === "free"}
                className={`w-full rounded-full py-2.5 text-xs font-semibold transition-colors ${
                  isCurrentPlan
                    ? "bg-success-soft text-success cursor-default"
                    : plan.id === "free"
                      ? "bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-default"
                      : isBusiness
                        ? "bg-amber-accent text-on-amber-accent hover:opacity-90"
                        : "bg-light-primary hover:bg-light-primary-container text-light-on-primary"
                }`}
              >
                {isCurrentPlan
                  ? "Ton plan actuel"
                  : plan.id === "free"
                    ? "Inclus de base"
                    : `Passer à ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Interactive Creator Earnings Simulator */}
      <div className="rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              Simulateur de revenus Créateur &amp; E-Commerce
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Estime combien ta page AvyLink peut te rapporter chaque mois via
              Orange Money &amp; MTN MoMo
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-center pt-1">
          <div className="space-y-4 md:col-span-2">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Ventes ou pourboires par mois
                </span>
                <span className="font-mono text-light-on-surface dark:text-dark-on-surface">
                  {simSalesPerMonth} ventes / mois
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={100}
                value={simSalesPerMonth}
                onChange={(e) => setSimSalesPerMonth(Number(e.target.value))}
                className="w-full accent-light-primary cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Prix moyen d&apos;un produit / coaching
                </span>
                <span className="font-mono text-light-on-surface dark:text-dark-on-surface">
                  {simAvgPrice.toLocaleString("fr-FR")} XAF
                </span>
              </div>
              <input
                type="range"
                min={1000}
                max={50000}
                step={500}
                value={simAvgPrice}
                onChange={(e) => setSimAvgPrice(Number(e.target.value))}
                className="w-full accent-light-primary cursor-pointer"
              />
            </div>
          </div>

          <div className="rounded-xl bg-obsidian text-on-obsidian p-4 text-center space-y-1.5">
            <p className="text-xs text-obsidian-muted font-medium">
              Revenu net estimé dans ton Wallet
            </p>
            <p className="font-display text-3xl text-on-obsidian tabular-nums">
              {estMonthlyRevenue.toLocaleString("fr-FR")} XAF
            </p>
            <p className="inline-flex items-center gap-1 text-[11px] text-amber-accent font-semibold">
              <Zap className="w-3 h-3" /> Abonnement rentabilisé dès la 1ère
              vente
            </p>
          </div>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
          <h2 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
            Comparatif détaillé des fonctionnalités
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[540px]">
            <thead>
              <tr className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                <th className="p-3.5">Fonctionnalité</th>
                <th className="p-3.5 text-center">Gratuit</th>
                <th className="p-3.5 text-center">Starter</th>
                <th className="p-3.5 text-center text-light-primary dark:text-dark-primary">
                  Premium
                </th>
                <th className="p-3.5 text-center">Business</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant text-xs">
              {COMPARISON_ROWS.map((row) => (
                <tr
                  key={row.label}
                  className="hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container-low/50"
                >
                  <td className="p-3.5 font-medium text-light-on-surface dark:text-dark-on-surface">
                    {row.label}
                  </td>
                  {(["free", "starter", "premium", "business"] as const).map(
                    (col) => {
                      const val = row[col];
                      return (
                        <td key={col} className="p-3.5 text-center">
                          {typeof val === "boolean" ? (
                            val ? (
                              <Check className="w-4 h-4 text-light-primary dark:text-dark-primary mx-auto" />
                            ) : (
                              <span className="text-light-on-surface-variant/40">
                                —
                              </span>
                            )
                          ) : (
                            <span className="font-mono font-semibold text-light-on-surface dark:text-dark-on-surface">
                              {val}
                            </span>
                          )}
                        </td>
                      );
                    },
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Billing & Transaction History */}
      <div className="rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-light-primary dark:text-dark-primary" />
            <h2 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              Historique de facturation &amp; paiements Mobile Money
            </h2>
          </div>
          <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Sécurisé par MeSomb (Orange Money &amp; MTN MoMo)
          </span>
        </div>

        {billingHistory.length === 0 ? (
          <div className="py-6 text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container-low/50 rounded-xl border border-light-outline-variant/40 dark:border-dark-outline-variant">
            Aucune facture d&apos;abonnement enregistrée pour le moment.
          </div>
        ) : (
          <div className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant">
            {billingHistory.map((tx) => {
              const isPaid =
                tx.status === "completed" ||
                tx.status === "success" ||
                tx.status === "SUCCESS";
              return (
                <div
                  key={String(tx.id)}
                  className="flex items-center justify-between py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {String(
                        tx.description ||
                          `Transaction #${String(tx.id).slice(0, 8)}`,
                      )}
                    </p>
                    <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {tx.created_at
                        ? new Date(String(tx.created_at)).toLocaleDateString(
                            "fr-FR",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            },
                          )
                        : "Récemment"}{" "}
                      • {String(tx.payment_method || "Mobile Money")}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {Number(tx.amount || 0).toLocaleString("fr-FR")} XAF
                    </p>
                    <span
                      className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full mt-0.5 ${
                        isPaid
                          ? "bg-success-soft text-success"
                          : "bg-amber-soft text-on-amber-accent"
                      }`}
                    >
                      {isPaid ? "Payé" : String(tx.status || "En attente")}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Payment Modal */}
      {paymentPlan && (
        <PaymentModal
          open={paymentOpen}
          onClose={() => setPaymentOpen(false)}
          onSuccess={() => {
            toast({ title: `Bienvenue dans le plan ${paymentPlan.name} !` });
            window.location.reload();
          }}
          amount={getDiscountedPrice(paymentPlan.price[billing])}
          type="subscription"
          metadata={{
            plan: paymentPlan.id,
            profile_id: profile?.id,
            billing_cycle: billing,
            promo_code: appliedPromo?.code || null,
          }}
          title={`Passer au plan ${paymentPlan.name}`}
          description={`${getDiscountedPrice(paymentPlan.price[billing]).toLocaleString("fr-FR")} XAF/${billing === "monthly" ? "mois" : "an"}${appliedPromo ? ` (Code ${appliedPromo.code} appliqué)` : ""}`}
        />
      )}
    </div>
  );
}
