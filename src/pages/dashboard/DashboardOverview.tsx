import { useEffect, useState } from "react";
import {
  Eye,
  Link2,
  ArrowRight,
  Palette,
  ExternalLink,
  LayoutTemplate,
  Shield,
  QrCode,
  Share2,
  ShoppingBag,
  Copy,
  Check,
  TrendingUp,
  Wallet,
  CheckCircle2,
  Layers,
  UserCircle2,
  Crown,
} from "lucide-react";
import { useAdmin } from "@/hooks/useAdmin";
import { useToast } from "@/hooks/use-toast";
import { firestoreDB as supabase } from "@/lib/db";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useNavigate } from "react-router-dom";
import { PWAInstallButton } from "@/components/PWAInstallButton";
import { ProfileShareQRModal } from "@/components/ProfileShareQRModal";
import type { Tables } from "@/lib/types";

type Profile = Tables<"profiles">;
type ProfileLink = Tables<"profile_links">;

interface PageBlockSummary {
  id: string;
  type: string;
  title: string | null;
  is_active: boolean;
  content?: Record<string, unknown>;
}

interface Props {
  profile: Profile | null;
}

function GuidedSetup({
  profile,
  hasContent,
  onCopyUrl,
}: {
  profile: Profile | null;
  hasContent: boolean;
  onCopyUrl: () => void;
}) {
  const navigate = useNavigate();
  const profileDone = Boolean(profile?.display_name && profile?.username && profile?.bio);
  const avatarDone = Boolean(profile?.avatar_url);
  const themeDone = Boolean(profile?.theme && profile.theme !== "default");

  const steps = [
    {
      num: "01",
      title: "Compléter votre profil",
      desc: "Photo, couverture, nom et présentation",
      done: profileDone && avatarDone,
      actionLabel: "Ouvrir le profil",
      onClick: () => navigate("/dashboard/profil"),
    },
    {
      num: "02",
      title: "Ajouter liens & blocs",
      desc: "Réseaux sociaux, vidéos, boutique ou formulaire",
      done: hasContent,
      actionLabel: "Gérer le contenu",
      onClick: () => navigate("/dashboard/page"),
    },
    {
      num: "03",
      title: "Personnaliser le design",
      desc: "Couleurs, polices, mise en page et style",
      done: themeDone,
      actionLabel: "Personnaliser",
      onClick: () => navigate("/dashboard/apparence"),
    },
    {
      num: "04",
      title: "Partager votre lien",
      desc: profile?.username ? `avylink.app/u/${profile.username}` : "Copier votre URL publique",
      done: false,
      actionLabel: "Copier le lien",
      onClick: onCopyUrl,
    },
  ];

  const completedCount = [profileDone && avatarDone, hasContent, themeDone].filter(Boolean).length;

  return (
    <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
            Démarrer en 4 étapes simples
          </h2>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            Suivez ces étapes pour publier un portfolio professionnel
          </p>
        </div>
        <span className="font-mono text-xs text-light-primary dark:text-dark-primary tabular-nums">
          {completedCount} / 3 configurées
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {steps.map((step) => (
          <button
            key={step.num}
            type="button"
            onClick={step.onClick}
            className="p-3.5 rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant bg-light-surface-container-low/40 dark:bg-dark-surface-container-low/40 hover:border-light-primary transition-colors text-left flex items-start justify-between gap-3 group"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {step.done ? (
                <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
              ) : (
                <span className="font-mono text-[11px] font-semibold text-light-primary dark:text-dark-primary mt-0.5 shrink-0">
                  {step.num}
                </span>
              )}
              <div className="min-w-0">
                <p className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                  {step.title}
                </p>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 line-clamp-1">
                  {step.desc}
                </p>
              </div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-light-on-surface-variant group-hover:text-light-primary shrink-0 mt-0.5 transition-colors" />
          </button>
        ))}
      </div>
    </section>
  );
}

function getLast7Days() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({
      label: d
        .toLocaleDateString("fr-FR", { weekday: "short" })
        .replace(".", "")
        .slice(0, 3),
      date: d.toISOString().split("T")[0],
    });
  }
  return days;
}

export default function DashboardOverview({ profile }: Props) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAdmin } = useAdmin();
  const [links, setLinks] = useState<ProfileLink[]>([]);
  const [allLinksClicks, setAllLinksClicks] = useState(0);
  const [blocks, setBlocks] = useState<PageBlockSummary[]>([]);
  const [totalViews, setTotalViews] = useState(0);
  const [viewData, setViewData] = useState<
    { day: string; views: number; isPeak?: boolean }[]
  >([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [pendingAmount, setPendingAmount] = useState(0);
  const [walletCurrency, setWalletCurrency] = useState("FCFA");
  const [salesCount, setSalesCount] = useState(0);
  const [copied, setCopied] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);

  useEffect(() => {
    if (!profile) return;

    supabase
      .from("profile_links")
      .select("*")
      .eq("profile_id", profile.id)
      .order("click_count", { ascending: false })
      .then(({ data }) => {
        const rows = (data as ProfileLink[]) || [];
        setAllLinksClicks(rows.reduce((s, l) => s + (l.click_count || 0), 0));
        setLinks(rows.slice(0, 5));
      });

    supabase
      .from("page_blocks")
      .select("id, type, title, is_active, content")
      .eq("profile_id", profile.id)
      .eq("is_active", true)
      .limit(5)
      .then(({ data }) => {
        setBlocks((data as PageBlockSummary[]) || []);
      });

    const since = new Date();
    since.setDate(since.getDate() - 7);

    supabase
      .from("page_views")
      .select("viewed_at, device")
      .eq("profile_id", profile.id)
      .gte("viewed_at", since.toISOString())
      .then(({ data }) => {
        const rows = data || [];
        setTotalViews(rows.length);
        const days = getLast7Days();
        const countByDate: Record<string, number> = {};
        rows.forEach((r) => {
          const d = r.viewed_at.split("T")[0];
          countByDate[d] = (countByDate[d] || 0) + 1;
        });
        const mapped = days.map((d) => ({
          day: d.label.charAt(0).toUpperCase() + d.label.slice(1),
          views: countByDate[d.date] || 0,
        }));
        const maxViews = Math.max(...mapped.map((m) => m.views), 0);
        setViewData(
          mapped.map((m, idx) => ({
            ...m,
            isPeak: maxViews > 0 ? m.views === maxViews : idx === mapped.length - 1,
          })),
        );
      });

    if (profile.user_id) {
      supabase
        .from("wallets")
        .select("balance, currency")
        .eq("user_id", profile.user_id)
        .single()
        .then(({ data }) => {
          if (data) {
            setWalletBalance(Number(data.balance || 0));
            setWalletCurrency(data.currency === "XAF" ? "FCFA" : data.currency || "FCFA");
          }
        });

      supabase
        .from("transactions")
        .select("type, amount, status")
        .eq("user_id", profile.user_id)
        .then(({ data }) => {
          const txns = (data as Array<{ type: string; amount: number; status: string }>) || [];
          const sales = txns.filter((t) => t.type === "sale_credit" && t.status === "success");
          setSalesCount(sales.length);
          const pending = txns
            .filter((t) => t.status === "pending" && t.amount > 0)
            .reduce((sum, t) => sum + Number(t.amount || 0), 0);
          setPendingAmount(pending);
        });
    }
  }, [profile]);

  const ctr = totalViews > 0 ? Math.min(100, Math.round((allLinksClicks / totalViews) * 100)) : 0;
  const publicUrl = profile?.username
    ? `${window.location.origin}/u/${profile.username}`
    : "";

  const handleCopyUrl = () => {
    if (!publicUrl) {
      navigate("/dashboard/profil");
      return;
    }
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    toast({ title: "Lien copié dans le presse-papier" });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (!publicUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: profile?.display_name || "Ma page AvyLink",
          text: profile?.bio || "Découvre ma page AvyLink",
          url: publicUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    handleCopyUrl();
  };

  const quickActions = [
    { label: "Mon profil", to: "/dashboard/profil", Icon: UserCircle2 },
    { label: "Liens", to: "/dashboard/liens", Icon: Link2 },
    { label: "Apparence", to: "/dashboard/apparence", Icon: Palette },
    { label: "Boutique", to: "/dashboard/boutique", Icon: ShoppingBag },
    { label: "Modèles", to: "/dashboard/modeles", Icon: LayoutTemplate },
  ];

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <PWAInstallButton variant="banner" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns */}
        <div className="lg:col-span-8 flex flex-col gap-5 min-w-0">
          {/* Executive Status & Metrics Card */}
          <section className="rounded-xl bg-obsidian text-on-obsidian p-5 sm:p-6 flex flex-col gap-5 border border-dark-outline-variant/60">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-col gap-1 min-w-0">
                <span className="font-mono text-[11px] text-obsidian-muted uppercase tracking-wider">
                  Page publique · En ligne
                </span>
                {profile?.username ? (
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="font-semibold text-lg sm:text-xl text-on-obsidian truncate text-left inline-flex items-center gap-2 hover:text-dark-primary transition-colors tracking-tight"
                  >
                    <span className="truncate">avylink.app/u/{profile.username}</span>
                    {copied ? (
                      <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Copy className="w-4 h-4 text-obsidian-muted shrink-0" />
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate("/dashboard/profil")}
                    className="font-semibold text-base text-on-obsidian underline text-left"
                  >
                    Définir votre nom d&apos;utilisateur dans Paramètres du profil
                  </button>
                )}
              </div>

              {profile?.username && (
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleShare}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-light-primary text-light-on-primary text-xs font-medium hover:bg-light-primary-container transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Partager</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQRModal(true)}
                    aria-label="Afficher le QR code"
                    className="w-9 h-9 rounded-lg bg-dark-surface-container-low text-on-obsidian flex items-center justify-center hover:bg-dark-surface-container transition-colors shrink-0 border border-dark-outline-variant/60"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                  <a
                    href={`/u/${profile.username}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Aperçu public"
                    className="w-9 h-9 rounded-lg bg-dark-surface-container-low text-on-obsidian flex items-center justify-center hover:bg-dark-surface-container transition-colors shrink-0 border border-dark-outline-variant/60"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              )}
            </div>

            {/* 4 Inline KPIs */}
            <div className="grid grid-cols-4 gap-3 sm:gap-5 pt-4 border-t border-dark-outline-variant/70">
              <div className="flex flex-col">
                <span className="font-semibold text-lg sm:text-xl text-on-obsidian tabular-nums">
                  {totalViews.toLocaleString("fr-FR")}
                </span>
                <span className="text-xs text-obsidian-muted">
                  Vues (7j)
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-lg sm:text-xl text-on-obsidian tabular-nums">
                  {allLinksClicks.toLocaleString("fr-FR")}
                </span>
                <span className="text-xs text-obsidian-muted">
                  Clics
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-lg sm:text-xl text-on-obsidian tabular-nums">
                  {salesCount.toLocaleString("fr-FR")}
                </span>
                <span className="text-xs text-obsidian-muted">
                  Ventes
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-lg sm:text-xl text-on-obsidian tabular-nums">
                  {ctr}%
                </span>
                <span className="text-xs text-obsidian-muted">
                  Conv.
                </span>
              </div>
            </div>
          </section>

          {/* Guided 4-Step Workflow for New & Non-Tech Users */}
          <GuidedSetup
            profile={profile}
            hasContent={links.length > 0 || blocks.length > 0}
            onCopyUrl={handleCopyUrl}
          />

          {/* Clean Executive Quick Navigation Row */}
          <section
            aria-label="Raccourcis Studio"
            className="grid grid-cols-5 gap-2 sm:gap-3"
          >
            {quickActions.map((action) => (
              <button
                key={action.to}
                type="button"
                onClick={() => navigate(action.to)}
                className="p-2.5 sm:p-3.5 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant flex flex-col items-center justify-center gap-1.5 hover:border-light-primary dark:hover:border-dark-primary transition-colors min-w-0"
              >
                <action.Icon className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
                <span className="text-[11px] sm:text-xs font-medium text-light-on-surface dark:text-dark-on-surface truncate w-full text-center">
                  {action.label}
                </span>
              </button>
            ))}
          </section>

          {/* Mobile Wallet Card */}
          <section className="lg:hidden rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 flex items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase">
                Solde disponible
              </span>
              <span className="font-semibold text-xl text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {walletBalance.toLocaleString("fr-FR")} {walletCurrency}
              </span>
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {pendingAmount > 0
                  ? `+ ${pendingAmount.toLocaleString("fr-FR")} ${walletCurrency} en attente`
                  : "Retrait Mobile Money disponible"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate("/dashboard/portefeuille")}
              className="px-4 py-2 rounded-lg bg-light-primary hover:bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-medium transition-colors shrink-0"
            >
              Retirer
            </button>
          </section>

          {/* 7-Day Activity Bar Chart */}
          <section className="p-5 sm:p-6 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant flex flex-col gap-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Vues · 7 derniers jours
                </span>
                <span className="font-semibold text-xl text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {totalViews.toLocaleString("fr-FR")}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 text-xs font-mono text-success tabular-nums">
                  <TrendingUp className="w-3.5 h-3.5" />
                  7j
                </span>
                <button
                  type="button"
                  onClick={() => navigate("/dashboard/analytics")}
                  className="text-xs font-medium text-light-primary dark:text-dark-primary flex items-center gap-1 hover:underline"
                >
                  Détails <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={viewData} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 11, fill: "#64748B", fontFamily: "Spline Sans Mono, monospace" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis hide allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: "rgba(0, 85, 212, 0.06)" }}
                    contentStyle={{
                      background: "#0F172A",
                      color: "#F8FAFC",
                      border: "none",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                    labelStyle={{ color: "#94A3B8" }}
                  />
                  <Bar dataKey="views" name="Vues" radius={[4, 4, 0, 0]} maxBarSize={36}>
                    {viewData.map((entry, idx) => (
                      <Cell
                        key={`cell-${idx}`}
                        fill={entry.isPeak ? "#0055D4" : "#CBD5E1"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Right 4 Columns */}
        <div className="lg:col-span-4 flex flex-col gap-5 min-w-0">
          {/* Desktop Clean Wallet Card */}
          <section className="hidden lg:flex rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider">
                Portefeuille
              </span>
              <Wallet className="w-4 h-4 text-light-primary dark:text-dark-primary" />
            </div>
            <div>
              <span className="font-semibold text-2xl text-light-on-surface dark:text-dark-on-surface tabular-nums block">
                {walletBalance.toLocaleString("fr-FR")} {walletCurrency}
              </span>
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums mt-0.5 block">
                {pendingAmount > 0
                  ? `+ ${pendingAmount.toLocaleString("fr-FR")} ${walletCurrency} en attente`
                  : "Retrait instantané Orange Money & MTN MoMo"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate("/dashboard/portefeuille")}
              className="w-full py-2 rounded-lg bg-light-primary hover:bg-light-primary-container dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-medium transition-colors"
            >
              Gérer les retraits
            </button>
          </section>

          {/* Top Performing Links / Blocks */}
          <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                Liens &amp; Blocs actifs
              </h2>
              <button
                type="button"
                onClick={() => navigate("/dashboard/page")}
                className="text-xs font-medium text-light-primary dark:text-dark-primary hover:underline"
              >
                Gérer
              </button>
            </div>

            {links.length === 0 && blocks.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Aucun lien ni bloc actif pour l&apos;instant
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/dashboard/page?add=1")}
                  className="mt-2.5 text-xs font-medium text-light-primary dark:text-dark-primary hover:underline"
                >
                  Ajouter un bloc →
                </button>
              </div>
            ) : (
              <div className="flex flex-col divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/60">
                {links.map((link) => (
                  <div
                    key={link.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Link2 className="w-3.5 h-3.5 text-light-primary dark:text-dark-primary shrink-0" />
                      <span className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                        {link.title}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-light-on-surface-variant tabular-nums shrink-0">
                      {link.click_count || 0} clics
                    </span>
                  </div>
                ))}
                {blocks.slice(0, Math.max(0, 5 - links.length)).map((block) => (
                  <div
                    key={block.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Layers className="w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" />
                      <span className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                        {block.title ||
                          (block.content?.name as string) ||
                          (block.content?.text as string) ||
                          block.type}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-success shrink-0">
                      Actif
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Admin Quick Card */}
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate("/dashboard/admin")}
              className="rounded-xl p-4 border border-rose-accent/30 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-left hover:border-rose-accent transition-colors flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-rose-soft text-rose-accent flex items-center justify-center shrink-0">
                  <Shield className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    Espace Administration
                  </p>
                  <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    Utilisateurs, paiements &amp; code source
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-rose-accent shrink-0" />
            </button>
          )}

          {/* Upgrade Banner */}
          {(!profile?.plan || profile?.plan === "free") && (
            <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                  AvyLink Pro
                </span>
                <Crown className="w-4 h-4 text-light-primary" />
              </div>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                Débloquez la boutique, le domaine personnalisé, les pixels marketing et le badge vérifié.
              </p>
              <button
                type="button"
                onClick={() => navigate("/dashboard/abonnement")}
                className="w-full py-2 rounded-lg bg-light-primary text-light-on-primary text-xs font-medium hover:bg-light-primary-container transition-colors"
              >
                Voir les formules
              </button>
            </section>
          )}
        </div>
      </div>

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
