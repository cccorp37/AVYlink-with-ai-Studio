import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ExternalLink,
  ArrowUpRight,
  Loader2,
  AlertCircle,
  Globe,
  ShoppingBag,
  Tag,
  Briefcase,
  Calendar,
  BookOpen,
  FileArchive,
  QrCode,
  UserPlus,
  Clock,
  Star,
  HelpCircle,
  MessageCircle,
  Heart,
  ChevronDown,
  Share2,
  Play,
  CheckCircle2,
  X,
} from "lucide-react";
import { firestoreDB as supabase } from "@/lib/db";
import SocialIcon, {
  getPlatformColor,
  getPlatformLabel,
  PLATFORM_COLORS,
  formatSocialUrl,
} from "@/components/SocialIcon";
import type { Tables } from "@/lib/types";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { StorePaymentModal } from "@/components/StorePaymentModal";
import {
  ProfileShareQRModal,
  downloadVCard,
} from "@/components/ProfileShareQRModal";
import { AvyLinkLogo } from "@/components/AvyLinkLogo";
import { computeDepositBreakdown } from "@/lib/fees";
import {
  type AppearanceConfig,
  parseAppearanceConfig,
  GRADIENT_PRESETS,
  getPatternStyle,
  PORTFOLIO_FONT_MAP,
  isHexDark,
  isCssDark,
} from "@/lib/appearance";
import { normalizeExternalUrl, type GroupLinkItem } from "@/lib/linkIcon";

type ProfileLink = Tables<"profile_links">;
type Profile = Tables<"profiles"> & {
  cover_url?: string | null;
  is_verified?: boolean | null;
};

interface PageBlock {
  id: string;
  type: string;
  title: string | null;
  content: Record<string, unknown>;
  position: number;
  is_active: boolean;
  profile_id: string;
}

type MobileTab = "all" | "links" | "shop" | "info";
type BlockVerticalSize = "compact" | "normal" | "large" | "xl";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function extractYouTubeId(url: string): string | null {
  const match = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/,
  );
  return match ? match[1] : null;
}

function extractSpotifyData(url: string): { type: string; id: string } | null {
  const match = url.match(
    /spotify\.com\/(track|album|playlist|episode)\/([A-Za-z0-9]+)/,
  );
  return match ? { type: match[1], id: match[2] } : null;
}

function extractTikTokId(url: string): string | null {
  const match = url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/);
  return match ? match[1] : null;
}

function getLinkDisplayType(link: ProfileLink): string {
  const platform = link.icon || "website";
  if (platform === "youtube" || extractYouTubeId(link.url)) return "youtube";
  if (platform === "spotify" || link.url.includes("spotify.com"))
    return "spotify";
  if (platform === "tiktok" || link.url.includes("tiktok.com")) return "tiktok";
  return "standard";
}

async function incrementClick(linkId: string) {
  try {
    const { data } = await supabase
      .from("profile_links")
      .select("click_count")
      .eq("id", linkId)
      .single();
    if (data) {
      await supabase
        .from("profile_links")
        .update({ click_count: (data.click_count || 0) + 1 })
        .eq("id", linkId);
    }
  } catch {
    /* silent */
  }
}

function getBlockCategory(type: string): "links" | "shop" | "info" {
  if (type === "shop_item" || type === "tip_jar") return "shop";
  if (type === "form" || type === "testimonials" || type === "faq")
    return "info";
  return "links";
}

// ─── Rich Link Blocks ─────────────────────────────────────────────────────────

function YouTubeBlock({
  link,
  blockSize = "normal",
}: {
  link: ProfileLink;
  blockSize?: BlockVerticalSize;
}) {
  const videoId = extractYouTubeId(link.url);
  const [expanded, setExpanded] = useState(false);
  if (!videoId) return <StandardLinkBlock link={link} blockSize={blockSize} />;

  const frameHeightCls =
    blockSize === "compact"
      ? "aspect-[21/9]"
      : blockSize === "large"
        ? "aspect-video min-h-[290px]"
        : blockSize === "xl"
          ? "aspect-video min-h-[380px]"
          : "aspect-video";

  return (
    <article className="rounded-xl overflow-hidden bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant">
      {expanded ? (
        <div className={frameHeightCls}>
          <iframe
            src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
            title={link.title}
          />
        </div>
      ) : (
        <button
          type="button"
          className={`relative w-full ${frameHeightCls} group cursor-pointer block bg-obsidian`}
          onClick={() => setExpanded(true)}
        >
          <img
            src={`https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`}
            alt={link.title}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
            }}
          />
          <div className="absolute inset-0 bg-obsidian/30 group-hover:bg-obsidian/40 transition-colors flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-light-surface-container-lowest text-rose-accent flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
              <Play className="w-5 h-5 fill-current ml-0.5" />
            </div>
          </div>
          <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-obsidian/90 text-on-obsidian font-mono text-[10px] font-semibold">
            YouTube
          </span>
        </button>
      )}
      <div className="p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-rose-soft flex items-center justify-center shrink-0">
            <SocialIcon platform="youtube" size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
              {link.title}
            </p>
            <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              YouTube · {link.click_count || 0} vues
            </p>
          </div>
        </div>
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 p-2 rounded-full hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors text-light-on-surface-variant"
          onClick={() => incrementClick(link.id)}
        >
          <ArrowUpRight className="w-4 h-4" />
        </a>
      </div>
    </article>
  );
}

function SpotifyBlock({
  link,
  blockSize = "normal",
}: {
  link: ProfileLink;
  blockSize?: BlockVerticalSize;
}) {
  const spotifyData = extractSpotifyData(link.url);
  if (!spotifyData) return <StandardLinkBlock link={link} blockSize={blockSize} />;
  const embedH =
    blockSize === "compact"
      ? 80
      : blockSize === "large"
        ? 232
        : blockSize === "xl"
          ? 352
          : 152;
  return (
    <div className="rounded-xl overflow-hidden border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
      <iframe
        src={`https://open.spotify.com/embed/${spotifyData.type}/${spotifyData.id}?utm_source=generator&theme=0`}
        width="100%"
        height={embedH}
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"
        className="block"
        title={link.title}
      />
      <div className="px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <SocialIcon platform="spotify" size={18} />
          <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
            {link.title}
          </p>
        </div>
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="p-1.5 rounded-lg hover:bg-light-surface-container-low transition-colors text-light-on-surface-variant"
          onClick={() => incrementClick(link.id)}
        >
          <ArrowUpRight className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
}

function TikTokBlock({
  link,
  blockSize = "normal",
}: {
  link: ProfileLink;
  blockSize?: BlockVerticalSize;
}) {
  const videoId = extractTikTokId(link.url);
  if (!videoId) return <StandardLinkBlock link={link} blockSize={blockSize} />;
  const embedH =
    blockSize === "compact"
      ? 360
      : blockSize === "large"
        ? 620
        : blockSize === "xl"
          ? 740
          : 520;
  return (
    <div className="rounded-xl overflow-hidden border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
      <div className="flex justify-center bg-obsidian/5 py-2">
        <iframe
          src={`https://www.tiktok.com/embed/v2/${videoId}`}
          className="w-full max-w-sm"
          height={embedH}
          allow="encrypted-media"
          loading="lazy"
          title={link.title}
        />
      </div>
      <div className="p-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <SocialIcon platform="tiktok" size={18} />
          <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
            {link.title}
          </p>
        </div>
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="p-1.5 rounded-lg hover:bg-light-surface-container-low transition-colors text-light-on-surface-variant"
          onClick={() => incrementClick(link.id)}
        >
          <ArrowUpRight className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
}

function StandardLinkBlock({
  link,
  btnClass = "rounded-xl",
  cardStyle,
  showSubtitles = true,
  blockSize = "normal",
}: {
  link: ProfileLink;
  btnClass?: string;
  cardStyle?: React.CSSProperties;
  showSubtitles?: boolean;
  blockSize?: BlockVerticalSize;
}) {
  const platform = link.icon || "website";
  const color = getPlatformColor(platform);
  const label = getPlatformLabel(platform);
  const padCls =
    blockSize === "compact"
      ? "p-3"
      : blockSize === "large"
        ? "p-6 min-h-[88px]"
        : blockSize === "xl"
          ? "p-8 min-h-[120px]"
          : "p-4";
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      data-link-id={link.id}
      onClick={() => incrementClick(link.id)}
      style={cardStyle}
      className={`flex items-center justify-between gap-3 ${padCls} border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest hover:border-light-primary transition-all cursor-pointer group ${btnClass}`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0"
          style={{ backgroundColor: `${color}16` }}
        >
          <SocialIcon platform={platform} size={22} />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate group-hover:text-light-primary transition-colors">
            {link.title}
          </p>
          {showSubtitles && (
            <p className="text-xs opacity-70">{label}</p>
          )}
        </div>
      </div>
      <ArrowUpRight className="w-4 h-4 opacity-60 group-hover:text-light-primary transition-colors shrink-0" />
    </a>
  );
}

// ─── Page Block Components ────────────────────────────────────────────────────

function SocialIconsBlock({
  content,
  iconStyle = "tinted",
  accentColor = "#0055D4",
}: {
  content: Record<string, unknown>;
  iconStyle?: AppearanceConfig["social_icon_style"];
  accentColor?: string;
}) {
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
  const filled = networks.filter(
    (n) => content[n] && String(content[n]).trim() !== "",
  );
  if (filled.length === 0) return null;
  return (
    <div className="flex flex-wrap justify-center gap-2.5 py-1">
      {filled.map((n) => {
        const raw = String(content[n]);
        const href = formatSocialUrl(n, raw);
        const brandColor =
          (PLATFORM_COLORS as Record<string, string>)[n] || accentColor;
        const style: React.CSSProperties =
          iconStyle === "solid"
            ? { backgroundColor: brandColor, color: "#ffffff", borderColor: brandColor }
            : iconStyle === "monochrome"
              ? { backgroundColor: "rgba(15,23,42,0.08)" }
              : iconStyle === "outline"
                ? { backgroundColor: "transparent", borderColor: brandColor }
                : { backgroundColor: `${brandColor}16` };

        return (
          <a
            key={n}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            title={getPlatformLabel(n)}
            className="w-10 h-10 rounded-full flex items-center justify-center transition-transform hover:scale-105 border border-light-outline-variant/60 dark:border-dark-outline-variant"
            style={style}
          >
            <SocialIcon platform={n} size={18} />
          </a>
        );
      })}
    </div>
  );
}

function ContactFormBlock({
  block,
  profilePlan,
  blockSize = "normal",
}: {
  block: PageBlock;
  profilePlan?: string;
  blockSize?: BlockVerticalSize;
}) {
  const includeMessage =
    ((block.content as Record<string, unknown>)?.includeMessage as boolean) ??
    true;
  const isFree = profilePlan === "free";
  const showMessage = includeMessage && !isFree;

  const [form, setForm] = useState({ full_name: "", email: "", message: "" });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const c = block.content as Record<string, unknown>;
  const padCls =
    blockSize === "compact"
      ? "p-3.5 space-y-3"
      : blockSize === "large"
        ? "p-6 sm:p-7 space-y-5"
        : blockSize === "xl"
          ? "p-8 sm:p-9 space-y-6"
          : "p-5 space-y-4";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await supabase.from("form_submissions").insert({
        profile_id: block.profile_id,
        block_id: block.id,
        full_name: form.full_name,
        email: form.email,
        message: showMessage ? form.message : null,
      });
      setSubmitted(true);
    } catch {
      /* silent */
    }
    setSubmitting(false);
  };

  if (submitted) {
    return (
      <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-success/30 p-6 text-center space-y-2">
        <div className="w-10 h-10 rounded-full bg-success-soft text-success flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-5 h-5" />
        </div>
        <p className="font-semibold text-sm text-light-on-surface dark:text-dark-on-surface">
          {(c.successMessage as string) || "Merci pour votre message !"}
        </p>
      </div>
    );
  }

  return (
    <div className={`rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant ${padCls}`}>
      <div>
        <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
          {(c.formTitle as string) || block.title || "Envoyer un message"}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
          Réponse rapide par e-mail
        </p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="text"
          required
          placeholder="Votre nom"
          value={form.full_name}
          onChange={(e) =>
            setForm((f) => ({ ...f, full_name: e.target.value }))
          }
          className="w-full px-3.5 py-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/25"
        />
        <input
          type="email"
          required
          placeholder="Adresse e-mail"
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          className="w-full px-3.5 py-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/25"
        />
        {showMessage && (
          <textarea
            rows={3}
            placeholder="Décrivez brièvement votre besoin..."
            value={form.message}
            onChange={(e) =>
              setForm((f) => ({ ...f, message: e.target.value }))
            }
            className="w-full px-3.5 py-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/25 resize-none"
          />
        )}
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 px-5 rounded-lg bg-light-primary hover:bg-light-primary-container text-light-on-primary text-sm font-semibold transition-colors disabled:opacity-70"
        >
          {submitting ? "Envoi en cours..." : "Envoyer la demande"}
        </button>
      </form>
    </div>
  );
}

function CountdownBlock({
  block,
  blockSize = "normal",
}: {
  block: PageBlock;
  blockSize?: BlockVerticalSize;
}) {
  const c = block.content as Record<string, unknown>;
  const targetDateStr = (c.target_date as string) || "";
  const subtitle = (c.subtitle as string) || "";
  const ctaText = (c.cta_text as string) || "";
  const ctaUrl = (c.cta_url as string) || "";

  const calculateRemaining = () => {
    const target = targetDateStr
      ? new Date(targetDateStr).getTime()
      : Date.now() + 86400000 * 3;
    const diff = Math.max(0, target - Date.now());
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / 1000 / 60) % 60);
    const seconds = Math.floor((diff / 1000) % 60);
    return { days, hours, minutes, seconds, expired: diff <= 0 };
  };

  const [timeLeft, setTimeLeft] = useState(calculateRemaining);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateRemaining());
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDateStr]);

  const padCls =
    blockSize === "compact"
      ? "p-3.5 space-y-2.5"
      : blockSize === "large"
        ? "p-6 sm:p-7 space-y-4"
        : blockSize === "xl"
          ? "p-8 sm:p-9 space-y-5"
          : "p-4 sm:p-5 space-y-3";

  return (
    <div className={`rounded-xl bg-obsidian text-on-obsidian ${padCls}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Clock className="w-4 h-4 text-amber-accent shrink-0" />
          <p className="text-sm font-semibold text-on-obsidian truncate">
            {block.title || "Compte à rebours"}
          </p>
        </div>
        <span className="px-2 py-0.5 rounded-md bg-amber-accent text-on-amber-accent font-mono text-[10px] font-bold uppercase tracking-wide shrink-0">
          {timeLeft.expired ? "Terminé" : "En cours"}
        </span>
      </div>
      {subtitle && <p className="text-xs text-obsidian-muted">{subtitle}</p>}
      <div className="grid grid-cols-4 gap-2 text-center">
        {[
          { label: "Jours", val: timeLeft.days },
          { label: "Heures", val: timeLeft.hours },
          { label: "Min", val: timeLeft.minutes },
          { label: "Sec", val: timeLeft.seconds },
        ].map((unit) => (
          <div
            key={unit.label}
            className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant py-2 px-1"
          >
            <p className="font-mono text-lg font-semibold text-amber-soft tabular-nums">
              {String(unit.val).padStart(2, "0")}
            </p>
            <p className="text-[10px] text-obsidian-muted uppercase">
              {unit.label}
            </p>
          </div>
        ))}
      </div>
      {ctaText && ctaUrl && (
        <a
          href={ctaUrl.startsWith("http") ? ctaUrl : `https://${ctaUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-2.5 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
        >
          {ctaText} <ArrowUpRight className="w-3.5 h-3.5" />
        </a>
      )}
    </div>
  );
}

function TestimonialsBlock({
  block,
  blockSize = "normal",
}: {
  block: PageBlock;
  blockSize?: BlockVerticalSize;
}) {
  const c = block.content as Record<string, unknown>;
  const items =
    (c.items as Array<{
      author: string;
      role?: string;
      comment: string;
      rating?: number;
    }>) || [];
  if (items.length === 0) return null;

  const cardPad =
    blockSize === "compact"
      ? "p-3 space-y-2"
      : blockSize === "large"
        ? "p-6 space-y-3.5"
        : blockSize === "xl"
          ? "p-8 space-y-4"
          : "p-4 space-y-2.5";

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Star className="w-4 h-4 text-amber-accent fill-amber-accent" />
        <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
          {block.title || "Avis & Témoignages"}
        </h3>
      </div>
      <div className="space-y-2.5">
        {items.map((item, idx) => (
          <article
            key={idx}
            className={`${cardPad} rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant`}
          >
            <div className="flex items-center gap-0.5 text-amber-accent">
              {Array.from({ length: item.rating || 5 }).map((_, s) => (
                <Star key={s} className="w-3.5 h-3.5 fill-amber-accent" />
              ))}
            </div>
            <p className="text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              &laquo; {item.comment} &raquo;
            </p>
            <div>
              <p className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                {item.author || "Client vérifié"}
              </p>
              {item.role && (
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {item.role}
                </p>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function FaqBlock({
  block,
  blockSize = "normal",
}: {
  block: PageBlock;
  blockSize?: BlockVerticalSize;
}) {
  const c = block.content as Record<string, unknown>;
  const items =
    (c.items as Array<{ question: string; answer: string }>) || [];
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  if (items.length === 0) return null;

  const btnPad =
    blockSize === "compact"
      ? "p-3"
      : blockSize === "large"
        ? "p-5"
        : blockSize === "xl"
          ? "p-6"
          : "p-4";

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
        <HelpCircle className="w-4 h-4 text-light-primary" />
        <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
          {block.title || "Questions fréquentes"}
        </h3>
      </div>
      <div className="space-y-2">
        {items.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className={`w-full flex items-center justify-between gap-3 ${btnPad} text-left text-sm font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container-low/50 transition-colors`}
              >
                <span>{item.question}</span>
                <ChevronDown
                  className={`w-4 h-4 text-light-on-surface-variant shrink-0 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-4 pb-4 pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TipJarBlock({
  block,
  onBuy,
  blockSize = "normal",
}: {
  block: PageBlock;
  onBuy?: (item: Record<string, unknown>) => void;
  blockSize?: BlockVerticalSize;
}) {
  const c = block.content as Record<string, unknown>;
  const presetAmounts = (c.amounts as number[]) || [500, 1000, 2500, 5000];
  const [selectedAmount, setSelectedAmount] = useState<number>(
    presetAmounts[1] || 1000,
  );
  const description =
    (c.description as string) ||
    "Soutenez mes ressources directement via Orange Money ou MTN MoMo";

  const padCls =
    blockSize === "compact"
      ? "p-3.5 space-y-2.5"
      : blockSize === "large"
        ? "p-6 sm:p-7 space-y-4"
        : blockSize === "xl"
          ? "p-8 sm:p-9 space-y-5"
          : "p-4 sm:p-5 space-y-3.5";

  return (
    <div
      id="tip-jar-block"
      className={`rounded-xl bg-amber-soft border border-amber-accent/40 ${padCls}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-on-amber-accent">
            {block.title || "Offrir un soutien"}
          </h4>
          <p className="text-xs text-on-amber-accent/80 mt-0.5">
            {description}
          </p>
        </div>
        <Heart className="w-5 h-5 text-rose-accent fill-rose-accent shrink-0" />
      </div>
      <div className="grid grid-cols-4 gap-2">
        {presetAmounts.map((amt) => (
          <button
            key={amt}
            type="button"
            onClick={() => setSelectedAmount(amt)}
            className={`py-2 px-2 rounded-lg font-mono text-xs font-semibold transition-colors tabular-nums ${
              selectedAmount === amt
                ? "bg-amber-accent text-on-amber-accent"
                : "bg-light-surface-container-lowest border border-amber-accent/40 text-on-amber-accent hover:bg-amber-accent/20"
            }`}
          >
            {amt.toLocaleString("fr-FR")}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() =>
          onBuy?.({
            id: `tip_${block.id}_${selectedAmount}`,
            name: `${block.title || "Soutien Créateur"} (${selectedAmount.toLocaleString("fr-FR")} XAF)`,
            description,
            price: selectedAmount,
            currency: "XAF",
            item_type: "service",
          })
        }
        className="w-full py-2.5 px-5 rounded-lg bg-obsidian text-on-obsidian text-xs font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5"
      >
        <Heart className="w-3.5 h-3.5 text-rose-accent fill-rose-accent" />
        Soutenir {selectedAmount.toLocaleString("fr-FR")} FCFA
      </button>
    </div>
  );
}

function PageBlockRenderer({
  block,
  profilePlan,
  onBuy,
  appearance,
}: {
  block: PageBlock;
  profilePlan?: string;
  onBuy?: (item: Record<string, unknown>) => void;
  appearance?: AppearanceConfig;
}) {
  if (!block.is_active) return null;
  const c = block.content;
  const blockSize = ((c.block_size as string) || "normal") as BlockVerticalSize;

  switch (block.type) {
    case "heading": {
      const headingText = (c.text as string) || block.title;
      if (!headingText && !c.subtitle) return null;
      const headingPadCls =
        blockSize === "compact"
          ? "pt-1 pb-0.5"
          : blockSize === "large"
            ? "pt-5 pb-3"
            : blockSize === "xl"
              ? "pt-8 pb-5"
              : "pt-2 pb-1";
      return (
        <div className={headingPadCls}>
          {headingText && (
            <h2 className="font-display text-2xl leading-tight">
              {headingText}
            </h2>
          )}
          {c.subtitle && (
            <p className="text-xs opacity-75 mt-0.5">
              {c.subtitle as string}
            </p>
          )}
        </div>
      );
    }

    case "social_icons": {
      const iconPadCls =
        blockSize === "compact"
          ? "py-0.5"
          : blockSize === "large"
            ? "py-4"
            : blockSize === "xl"
              ? "py-7"
              : "py-1.5";
      return (
        <div className={iconPadCls}>
          <SocialIconsBlock
            content={c}
            iconStyle={appearance?.social_icon_style}
            accentColor={appearance?.accent_color || "#0055D4"}
          />
        </div>
      );
    }

    case "divider": {
      const style = (c.style as string) || "solid";
      const divMarginCls =
        blockSize === "compact"
          ? "my-1"
          : blockSize === "large"
            ? "my-6"
            : blockSize === "xl"
              ? "my-10"
              : "my-3";
      return (
        <div
          className={`${divMarginCls} border-t border-light-outline-variant/60 dark:border-dark-outline-variant ${
            style === "dashed"
              ? "border-dashed"
              : style === "dotted"
                ? "border-dotted"
                : ""
          }`}
        />
      );
    }

    case "text": {
      const bodyText = (c.text as string) || "";
      if (!bodyText && !block.title) return null;
      const textPadCls =
        blockSize === "compact"
          ? "p-3"
          : blockSize === "large"
            ? "p-6 sm:p-7 min-h-[140px]"
            : blockSize === "xl"
              ? "p-8 sm:p-10 min-h-[220px]"
              : "p-4 sm:p-5";
      return (
        <div className={`rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant ${textPadCls}`}>
          {block.title && block.title !== bodyText && (
            <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface mb-1.5">
              {block.title}
            </p>
          )}
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed whitespace-pre-wrap">
            {bodyText || block.title}
          </p>
        </div>
      );
    }

    case "form":
      return (
        <ContactFormBlock
          block={block}
          profilePlan={profilePlan}
          blockSize={blockSize}
        />
      );

    case "video": {
      const url = c.url as string;
      if (!url) return null;
      const fakeLink = {
        id: block.id,
        url,
        title: block.title || "Vidéo",
        icon: "youtube",
        click_count: 0,
      } as ProfileLink;
      const ytId = extractYouTubeId(url);
      if (ytId) return <YouTubeBlock link={fakeLink} blockSize={blockSize} />;
      const tkId = extractTikTokId(url);
      if (tkId) return <TikTokBlock link={fakeLink} blockSize={blockSize} />;
      return <StandardLinkBlock link={fakeLink} blockSize={blockSize} />;
    }

    case "music":
    case "podcast": {
      const url = c.url as string;
      if (!url) return null;
      const fakeLink = {
        id: block.id,
        url,
        title:
          block.title || (block.type === "podcast" ? "Podcast" : "Musique"),
        icon: "spotify",
        click_count: 0,
      } as ProfileLink;
      const spData = extractSpotifyData(url);
      if (spData) return <SpotifyBlock link={fakeLink} blockSize={blockSize} />;
      return <StandardLinkBlock link={fakeLink} blockSize={blockSize} />;
    }

    case "group": {
      const links = (c.links as GroupLinkItem[]) || [];
      const description = c.description as string;
      if (links.length === 0) return null;
      const grpPadCls =
        blockSize === "compact"
          ? "p-3 space-y-2"
          : blockSize === "large"
            ? "p-6 space-y-4"
            : blockSize === "xl"
              ? "p-8 space-y-5"
              : "p-4 space-y-3";
      return (
        <div className={`rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant ${grpPadCls}`}>
          {block.title && (
            <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              {block.title}
            </p>
          )}
          {description && (
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {description}
            </p>
          )}
          <div className="space-y-2">
            {links.map((link, i) =>
              link.url ? (
                <a
                  key={i}
                  href={normalizeExternalUrl(link.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 p-3 rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container-low/50 hover:border-light-primary transition-colors group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {link.icon_url ? (
                      <div className="w-8 h-8 rounded-lg bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0 overflow-hidden relative">
                        <ExternalLink className="w-4 h-4" />
                        <img
                          src={link.icon_url}
                          alt=""
                          loading="lazy"
                          className="w-8 h-8 rounded-lg object-cover border border-light-outline-variant/60 bg-white absolute inset-0"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0">
                        <ExternalLink className="w-4 h-4" />
                      </div>
                    )}
                    <p className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface truncate group-hover:text-light-primary">
                      {link.title || link.url}
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-light-on-surface-variant shrink-0" />
                </a>
              ) : null,
            )}
          </div>
        </div>
      );
    }

    case "tiktok": {
      const rawUrl = (c.url as string) || "";
      const username = (c.username as string) || "";
      const url =
        rawUrl ||
        (username ? `https://tiktok.com/@${username.replace(/^@/, "")}` : "");
      if (!url) return null;
      const tkId = extractTikTokId(url);
      const fakeLink = {
        id: block.id,
        url,
        title:
          block.title || (username ? `@${username.replace(/^@/, "")}` : "TikTok"),
        icon: "tiktok",
        click_count: 0,
      } as ProfileLink;
      if (tkId) return <TikTokBlock link={fakeLink} blockSize={blockSize} />;
      return <StandardLinkBlock link={fakeLink} blockSize={blockSize} />;
    }

    case "instagram": {
      const rawUrl = (c.url as string) || "";
      const username = (c.username as string) || "";
      const url =
        rawUrl ||
        (username
          ? `https://instagram.com/${username.replace(/^@/, "")}`
          : "");
      if (!url) return null;
      return (
        <StandardLinkBlock
          blockSize={blockSize}
          link={
            {
              id: block.id,
              url: url.startsWith("http") ? url : `https://${url}`,
              title:
                block.title ||
                (username ? `@${username.replace(/^@/, "")}` : "Instagram"),
              icon: "instagram",
              click_count: 0,
            } as ProfileLink
          }
        />
      );
    }

    case "youtube_sub": {
      const channelId = c.channelId as string;
      const channelName = c.channelName as string;
      const channelUrl = c.url as string;
      const href =
        channelUrl ||
        (channelId?.startsWith("http")
          ? channelId
          : channelId
            ? `https://youtube.com/channel/${channelId}?sub_confirmation=1`
            : "https://youtube.com");
      const ytPad =
        blockSize === "compact"
          ? "p-3"
          : blockSize === "large"
            ? "p-6 min-h-[96px]"
            : blockSize === "xl"
              ? "p-8 min-h-[132px]"
              : "p-4";
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex items-center gap-3.5 ${ytPad} rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest hover:border-rose-accent/60 transition-colors group`}
        >
          <div className="w-11 h-11 rounded-lg bg-rose-soft flex items-center justify-center shrink-0">
            <SocialIcon platform="youtube" size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
              {block.title || channelName || "S'abonner sur YouTube"}
            </p>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Chaîne YouTube
            </p>
          </div>
          <span className="px-3.5 py-1.5 rounded-lg bg-rose-accent text-white text-xs font-semibold shrink-0">
            S&apos;abonner
          </span>
        </a>
      );
    }

    case "social_embed": {
      const url = c.url as string;
      if (!url) return null;
      const embedH =
        blockSize === "compact"
          ? 340
          : blockSize === "large"
            ? 560
            : blockSize === "xl"
              ? 680
              : 460;
      if (
        url.includes("instagram.com/p/") ||
        url.includes("instagram.com/reel/")
      ) {
        const match = url.match(/instagram\.com\/(p|reel)\/([A-Za-z0-9_-]+)/);
        if (match) {
          return (
            <div className="rounded-xl overflow-hidden border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
              <iframe
                src={`https://www.instagram.com/${match[1]}/${match[2]}/embed/`}
                width="100%"
                height={embedH}
                frameBorder="0"
                scrolling="no"
                loading="lazy"
                className="block"
                title={block.title || "Instagram"}
              />
              {block.title && (
                <p className="px-4 py-2.5 text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {block.title}
                </p>
              )}
            </div>
          );
        }
      }
      if (url.includes("tiktok.com/") && url.includes("/video/")) {
        const tkId = extractTikTokId(url);
        if (tkId) {
          return (
            <TikTokBlock
              blockSize={blockSize}
              link={
                {
                  id: block.id,
                  url,
                  title: block.title || "TikTok",
                  icon: "tiktok",
                  click_count: 0,
                } as ProfileLink
              }
            />
          );
        }
      }
      if (url.includes("facebook.com/")) {
        return (
          <div className="rounded-xl overflow-hidden border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
            <iframe
              src={`https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(url)}&show_text=true&width=500`}
              width="100%"
              height={embedH}
              style={{ border: "none", overflow: "hidden" }}
              scrolling="no"
              frameBorder="0"
              allowFullScreen
              loading="lazy"
              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
              title={block.title || "Facebook"}
            />
            {block.title && (
              <p className="px-4 py-2.5 text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {block.title}
              </p>
            )}
          </div>
        );
      }
      return (
        <StandardLinkBlock
          blockSize={blockSize}
          link={
            {
              id: block.id,
              url,
              title: block.title || "Publication",
              icon: "instagram",
              click_count: 0,
            } as ProfileLink
          }
        />
      );
    }

    case "shop_item": {
      const itemType = (c.item_type as string) || "article";
      const price = (c.price as number) || 0;
      const clientPrice = computeDepositBreakdown(price).totalToPay;
      const TypeIcon =
        itemType === "service"
          ? Briefcase
          : itemType === "appointment"
            ? Calendar
            : itemType === "formation_pack"
              ? BookOpen
              : itemType === "heavy_digital"
                ? FileArchive
                : Tag;
      const typeLabel =
        itemType === "service"
          ? "Service"
          : itemType === "appointment"
            ? "Rendez-vous"
            : itemType === "formation_pack"
              ? "Pack Formation"
              : itemType === "heavy_digital"
                ? "Fichier Lourd"
                : "Article";
      const ctaLabel =
        itemType === "appointment"
          ? "Réserver"
          : itemType === "formation_pack" || itemType === "heavy_digital"
            ? "Télécharger"
            : "Acheter";
      const shopImgAspect =
        blockSize === "compact"
          ? "aspect-[21/9]"
          : blockSize === "large"
            ? "aspect-[4/3]"
            : blockSize === "xl"
              ? "aspect-[4/3] min-h-[300px]"
              : "aspect-[16/10]";
      const shopBodyPad =
        blockSize === "compact"
          ? "p-3.5 space-y-2.5"
          : blockSize === "large"
            ? "p-6 space-y-4"
            : blockSize === "xl"
              ? "p-7 space-y-5"
              : "p-4 sm:p-5 space-y-3";
      return (
        <article className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant overflow-hidden flex flex-col">
          {c.image_url ? (
            <div className={`${shopImgAspect} w-full bg-light-surface-container-low overflow-hidden`}>
              <img
                src={c.image_url as string}
                alt={(c.name as string) || ""}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={(e) => {
                  const parent = (e.target as HTMLImageElement).parentElement;
                  if (parent) parent.style.display = "none";
                }}
              />
            </div>
          ) : null}
          <div className={`${shopBodyPad} flex-1 flex flex-col justify-between`}>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <TypeIcon className="w-3.5 h-3.5 text-light-primary" />
                  <span>{typeLabel}</span>
                  {c.file_size ? (
                    <>
                      <span>·</span>
                      <span>{c.file_size as string}</span>
                    </>
                  ) : null}
                </div>
                <span className="font-mono text-xs font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                  {clientPrice.toLocaleString("fr-FR")} FCFA
                </span>
              </div>

              {c.header_text ? (
                <p className="text-xs font-medium text-light-on-surface-variant">
                  {c.header_text as string}
                </p>
              ) : null}
              <h4 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                {(c.name as string) || block.title || "Article"}
              </h4>
              {c.description ? (
                <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-3">
                  {c.description as string}
                </p>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() =>
                onBuy?.({
                  id: c.store_item_id || block.id,
                  name: (c.name as string) || block.title || "Article",
                  description: (c.description as string) || null,
                  price,
                  currency: "XAF",
                  image_url: (c.image_url as string) || null,
                  item_type: itemType,
                  redirect_url:
                    (c.redirect_url as string) ||
                    (c.download_url as string) ||
                    null,
                  seller_name: (c.seller_name as string) || null,
                  seller_phone: (c.seller_phone as string) || null,
                  seller_email: (c.seller_email as string) || null,
                  header_text: (c.header_text as string) || null,
                })
              }
              className="w-full py-2.5 px-4 rounded-lg bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              {ctaLabel} — {clientPrice.toLocaleString("fr-FR")} FCFA
            </button>
          </div>
        </article>
      );
    }

    case "countdown":
      return <CountdownBlock block={block} blockSize={blockSize} />;

    case "testimonials":
      return <TestimonialsBlock block={block} blockSize={blockSize} />;

    case "faq":
      return <FaqBlock block={block} blockSize={blockSize} />;

    case "whatsapp_cta": {
      const phone = ((c.phone as string) || "").replace(/[^0-9]/g, "");
      const message =
        (c.message as string) ||
        "Bonjour, je viens depuis votre page AvyLink !";
      const buttonText =
        (c.button_text as string) || block.title || "Discuter sur WhatsApp";
      const subtitle = (c.subtitle as string) || "Réponse rapide en direct";
      const waHref = phone
        ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
        : `https://wa.me/?text=${encodeURIComponent(message)}`;
      const waPad =
        blockSize === "compact"
          ? "p-3"
          : blockSize === "large"
            ? "p-6 min-h-[96px]"
            : blockSize === "xl"
              ? "p-8 min-h-[132px]"
              : "p-4";
      return (
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex items-center justify-between gap-3 ${waPad} rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest hover:border-success transition-colors group`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-lg bg-success-soft text-success flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate group-hover:text-success transition-colors">
                {buttonText}
              </p>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {subtitle}
              </p>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-light-on-surface-variant group-hover:text-success shrink-0" />
        </a>
      );
    }

    case "tip_jar":
      return (
        <TipJarBlock block={block} onBuy={onBuy} blockSize={blockSize} />
      );

    default:
      return null;
  }
}

// ─── Font & Button Style Maps ─────────────────────────────────────────────────

const FONT_MAP: Record<string, string> = {
  ...Object.fromEntries(
    Object.entries(PORTFOLIO_FONT_MAP).map(([k, v]) => [k, v.family]),
  ),
  "dm-sans": "'DM Sans', sans-serif",
  serif: "'Instrument Serif', 'Playfair Display', Georgia, serif",
  "space-grotesk": "'Space Grotesk', sans-serif",
  cabinet: "'Outfit', 'DM Sans', sans-serif",
  satoshi: "'Instrument Sans', 'DM Sans', sans-serif",
};

const BUTTON_STYLES: Record<string, string> = {
  rounded: "rounded-xl",
  pill: "rounded-full",
  square: "rounded-lg",
  sharp: "rounded-none",
  soft: "rounded-2xl shadow-xs",
  glass: "rounded-xl backdrop-blur-md",
  neon: "rounded-xl border border-cyan-400/50 shadow-[0_0_15px_rgba(6,182,212,0.2)]",
  outline: "rounded-xl border-2 bg-transparent",
  shadow: "rounded-xl shadow-md",
};

// ─── Main Public Profile ──────────────────────────────────────────────────────

const PublicProfile = () => {
  const { username } = useParams<{ username: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [links, setLinks] = useState<ProfileLink[]>([]);
  const [blocks, setBlocks] = useState<PageBlock[]>([]);
  const [storeItems, setStoreItems] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [selectedBlockItem, setSelectedBlockItem] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [showQRModal, setShowQRModal] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>("all");
  const [mediaPreview, setMediaPreview] = useState<{
    url: string;
    label: string;
  } | null>(null);
  const [coverImgErr, setCoverImgErr] = useState(false);
  const [avatarImgErr, setAvatarImgErr] = useState(false);

  const recordedViewForIdRef = useRef<string | null>(null);
  const injectedPixelsKeyRef = useRef<string | null>(null);

  useEffect(() => {
    setCoverImgErr(false);
  }, [profile?.cover_url]);

  useEffect(() => {
    setAvatarImgErr(false);
  }, [profile?.avatar_url]);

  useEffect(() => {
    if (!username) return;
    let active = true;
    let profileId: string | null = null;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const loadData = async (pid: string) => {
      const [linksRes, blocksRes, storeRes] = await Promise.all([
        supabase
          .from("profile_links")
          .select("*")
          .eq("profile_id", pid)
          .eq("is_active", true)
          .order("position"),
        supabase
          .from("page_blocks")
          .select("*")
          .eq("profile_id", pid)
          .eq("is_active", true)
          .order("position"),
        supabase
          .from("store_items")
          .select("*")
          .eq("profile_id", pid)
          .eq("is_active", true)
          .order("created_at", { ascending: false }),
      ]);
      if (!active) return;
      setLinks(linksRes.data || []);
      setBlocks(
        (blocksRes.data || []).map((b) => ({
          ...b,
          profile_id: pid,
          content: (b.content as Record<string, unknown>) || {},
        })),
      );
      setStoreItems((storeRes.data as Record<string, unknown>[]) || []);
    };

    const fetchLatestProfile = async (): Promise<Profile | null> => {
      const rawUsername = decodeURIComponent(username || "")
        .replace(/^@/, "")
        .trim();
      const cleanUsername = rawUsername.toLowerCase();

      if (profileId) {
        const byId = await supabase
          .from("profiles")
          .select("*")
          .eq("id", profileId)
          .single();
        if (byId.data) return byId.data as Profile;
      }

      const byUser = await supabase
        .from("profiles")
        .select("*")
        .eq("username", cleanUsername)
        .single();
      if (byUser.data) return byUser.data as Profile;

      const byId = await supabase
        .from("profiles")
        .select("*")
        .eq("id", rawUsername)
        .single();
      if (byId.data) return byId.data as Profile;

      const all = await supabase.from("profiles").select("*");
      if (all.data && Array.isArray(all.data)) {
        const found = all.data.find(
          (p: Record<string, unknown>) =>
            (p.username &&
              String(p.username).toLowerCase() === cleanUsername) ||
            p.id === rawUsername ||
            (p.id && String(p.id).toLowerCase() === cleanUsername),
        );
        if (found) return found as Profile;
      }

      if (cleanUsername === "admin") {
        const { data: createdAdmin } = await supabase
          .from("profiles")
          .insert({
            id: "prof_admin_master",
            user_id: "admin_master_uid",
            username: "admin",
            display_name: "Administrateur AvyLink",
            bio: "Bienvenue sur la page officielle AvyLink Hub",
            plan: "business",
            theme: "modern",
            button_style: "rounded",
            font_style: "instrument_sans",
            is_verified: true,
            verified_badge_style: "star",
            created_at: new Date().toISOString(),
          })
          .select()
          .single();
        if (createdAdmin) return createdAdmin as Profile;
      }

      return null;
    };

    const refreshAll = async () => {
      try {
        const latest = await fetchLatestProfile();
        if (!active || !latest) return;
        setProfile(latest);
        const seoTitle = (latest as Record<string, unknown>).seo_title as
          | string
          | undefined;
        document.title =
          seoTitle || `${latest.display_name || latest.username} — AvyLink`;
        await loadData(latest.id);
      } catch {
        /* silent refresh */
      }
    };

    const loadProfile = async () => {
      const profileData = await fetchLatestProfile();
      if (!active) return;

      if (!profileData) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setProfile(profileData);
      const seoTitle = (profileData as Record<string, unknown>)
        .seo_title as string | undefined;
      document.title =
        seoTitle || `${profileData.display_name || profileData.username} — AvyLink`;
      profileId = profileData.id;
      await loadData(profileId);
      if (!active) return;
      setLoading(false);

      channel = supabase
        .channel(`public_profile_${profileId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "page_blocks",
            filter: `profile_id=eq.${profileId}`,
          },
          () => {
            if (profileId) loadData(profileId);
          },
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "profile_links",
            filter: `profile_id=eq.${profileId}`,
          },
          () => {
            if (profileId) loadData(profileId);
          },
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "store_items",
            filter: `profile_id=eq.${profileId}`,
          },
          () => {
            if (profileId) loadData(profileId);
          },
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "profiles",
            filter: `id=eq.${profileId}`,
          },
          (payload) => {
            if (payload.new && active) {
              setProfile(payload.new as Profile);
            } else if (profileId) {
              refreshAll();
            }
          },
        )
        .subscribe();
    };
    loadProfile();

    const onStorage = (e: StorageEvent) => {
      if (e.key === "avylink_realtime_ping") {
        refreshAll();
      }
    };
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        refreshAll();
      }
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    // Lightweight background sync every 12s while page is visible
    const pollInterval = window.setInterval(() => {
      if (document.visibilityState === "visible" && profileId) {
        refreshAll();
      }
    }, 12000);

    return () => {
      active = false;
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
      window.clearInterval(pollInterval);
      if (channel) supabase.removeChannel(channel);
    };
  }, [username]);

  // Record page view once per visited profile ID (never re-trigger on live updates)
  useEffect(() => {
    if (!profile || recordedViewForIdRef.current === profile.id) return;
    recordedViewForIdRef.current = profile.id;
    const device = /Mobi|Android/i.test(navigator.userAgent)
      ? "mobile"
      : "desktop";
    supabase
      .from("page_views")
      .insert({
        profile_id: profile.id,
        device,
        referrer: document.referrer || null,
      })
      .then(() => {});
  }, [profile?.id]);

  // Inject analytics & pixels once per pixel configuration
  useEffect(() => {
    if (!profile) return;
    const pixelsKey = [
      profile.id,
      profile.google_analytics_id,
      profile.facebook_pixel_id,
      profile.tiktok_pixel_id,
      profile.snapchat_pixel_id,
      profile.pinterest_tag_id,
      profile.linkedin_insight_tag,
    ].join("|");
    if (injectedPixelsKeyRef.current === pixelsKey) return;
    injectedPixelsKeyRef.current = pixelsKey;

    const scripts: HTMLScriptElement[] = [];
    const addScript = (id: string, src?: string, inline?: string) => {
      if (document.getElementById(id)) return;
      const s = document.createElement("script");
      s.id = id;
      s.async = true;
      if (src) s.src = src;
      if (inline) s.textContent = inline;
      document.head.appendChild(s);
      scripts.push(s);
    };

    if (profile.google_analytics_id) {
      addScript(
        "ga-loader",
        `https://www.googletagmanager.com/gtag/js?id=${profile.google_analytics_id}`,
      );
      addScript(
        "ga-config",
        undefined,
        `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${profile.google_analytics_id}');`,
      );
    }
    if (profile.facebook_pixel_id) {
      addScript(
        "fb-pixel",
        undefined,
        `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${profile.facebook_pixel_id}');fbq('track','PageView');`,
      );
    }
    if (profile.tiktok_pixel_id) {
      addScript(
        "tt-pixel",
        undefined,
        `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=i,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript",o.async=!0,o.src=i+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${profile.tiktok_pixel_id}');ttq.page();}(window,document,'ttq');`,
      );
    }
    if (profile.snapchat_pixel_id) {
      addScript(
        "snap-pixel",
        undefined,
        `(function(e,t,n){if(e.snaptr)return;var a=e.snaptr=function(){a.handleRequest?a.handleRequest.apply(a,arguments):a.queue.push(arguments)};a.queue=[];var s='script';var r=t.createElement(s);r.async=!0;r.src=n;var u=t.getElementsByTagName(s)[0];u.parentNode.insertBefore(r,u);})(window,document,'https://sc-static.net/scevent.min.js');snaptr('init','${profile.snapchat_pixel_id}',{});snaptr('track','PAGE_VIEW');`,
      );
    }
    if (profile.pinterest_tag_id) {
      addScript(
        "pin-tag",
        undefined,
        `!function(e){if(!window.pintrk){window.pintrk=function(){window.pintrk.queue.push(Array.prototype.slice.call(arguments))};var n=window.pintrk;n.queue=[],n.version="3.0";var t=document.createElement("script");t.async=!0,t.src=e;var r=document.getElementsByTagName("script")[0];r.parentNode.insertBefore(t,r)}}("https://s.pinimg.com/ct/core.js");pintrk('load','${profile.pinterest_tag_id}');pintrk('page');`,
      );
    }
    if (profile.linkedin_insight_tag) {
      addScript(
        "li-insight",
        undefined,
        `_linkedin_partner_id="${profile.linkedin_insight_tag}";window._linkedin_data_partner_ids=window._linkedin_data_partner_ids||[];window._linkedin_data_partner_ids.push(_linkedin_partner_id);(function(l){if(!l){window.lintrk=function(a,b){window.lintrk.q.push([a,b])};window.lintrk.q=[]}var s=document.getElementsByTagName("script")[0];var b=document.createElement("script");b.type="text/javascript";b.async=true;b.src="https://snap.licdn.com/li.lms-analytics/insight.min.js";s.parentNode.insertBefore(b,s);})(window.lintrk);`,
      );
    }

    return () => {
      scripts.forEach((s) => s.remove());
    };
  }, [profile]);

  // Heatmap click tracking
  useEffect(() => {
    if (!profile) return;
    const handleClick = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth) * 100;
      const y = (e.clientY / document.documentElement.scrollHeight) * 100;
      const target = e.target as HTMLElement;
      const elementType = target.tagName.toLowerCase();
      const elementId =
        target.closest("[data-link-id]")?.getAttribute("data-link-id") ||
        target.id ||
        undefined;
      supabase
        .from("click_heatmap")
        .insert({
          profile_id: profile.id,
          element_type: elementType,
          element_id: elementId,
          x_percent: Math.round(x * 100) / 100,
          y_percent: Math.round(y * 100) / 100,
          viewport_width: window.innerWidth,
          viewport_height: window.innerHeight,
        })
        .then(() => {});
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [profile]);

  if (loading) {
    return (
      <div className="min-h-screen bg-light-surface dark:bg-dark-surface flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-light-primary" />
      </div>
    );
  }

  if (notFound || !profile) {
    return (
      <div className="min-h-screen bg-light-surface dark:bg-dark-surface flex items-center justify-center p-4">
        <div className="text-center space-y-4 max-w-sm">
          <AlertCircle className="w-12 h-12 text-light-on-surface-variant mx-auto" />
          <h1 className="font-display text-3xl text-light-on-surface dark:text-dark-on-surface">
            Profil introuvable
          </h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Le profil <strong>@{username}</strong> n&apos;existe pas ou a été
            supprimé.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary text-sm font-semibold"
          >
            Retour à AvyLink
          </Link>
        </div>
      </div>
    );
  }

  const cfg = parseAppearanceConfig(profile as any);
  const fontFamily = FONT_MAP[profile.font_style] || FONT_MAP.instrument_sans;
  const avatarPos = cfg.header_alignment || profile.avatar_position || "left";
  const btnClass = BUTTON_STYLES[profile.button_style] || BUTTON_STYLES.rounded;
  const bgColor = profile.background_color || undefined;
  const bgImage = (profile as Record<string, unknown>).background_image_url as
    | string
    | undefined;
  const isOutline = profile.button_style === "outline";
  const layoutStyle = cfg.layout_style || "classic";
  const publicUrl = `${window.location.origin}/u/${profile.username}`;
  const activeGradient = GRADIENT_PRESETS.find((g) => g.id === cfg.bg_gradient_id);

  const isDarkTheme =
    profile.theme === "dark" ||
    profile.theme === "neon" ||
    (cfg.bg_mode === "gradient" &&
      (cfg.bg_css ? isCssDark(cfg.bg_css) : Boolean(activeGradient?.isDark))) ||
    (cfg.bg_mode === "solid" && isHexDark(bgColor)) ||
    (cfg.bg_mode === "image" && Boolean(bgImage));

  const accentColor = cfg.accent_color || "#0055D4";
  const textColor = cfg.text_color || undefined;
  const subtitleColor = cfg.subtitle_color || undefined;
  const resolvedCoverBg =
    cfg.cover_bg ||
    "linear-gradient(135deg, #0F172A 0%, #1E293B 55%, #0055D4 100%)";
  const resolvedAvatarBg = cfg.avatar_bg || accentColor;

  const patternCss =
    cfg.bg_pattern_id !== "none"
      ? getPatternStyle(cfg.bg_pattern_id, isDarkTheme)
      : {};

  const bgStyle: React.CSSProperties = {
    fontFamily,
    ...(textColor ? { color: textColor } : {}),
    ...(cfg.bg_mode === "image" && bgImage
      ? {
          backgroundImage: `url(${bgImage})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundAttachment: "fixed",
        }
      : cfg.bg_mode === "gradient" && (cfg.bg_css || activeGradient)
        ? { background: cfg.bg_css || activeGradient?.css }
        : cfg.bg_mode === "solid" && bgColor
          ? { backgroundColor: bgColor }
          : bgImage
            ? {
                backgroundImage: `url(${bgImage})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                backgroundAttachment: "fixed",
              }
            : bgColor
              ? { background: bgColor }
              : {}),
  };

  const containerMaxWidth =
    cfg.content_width === "compact"
      ? "lg:max-w-4xl"
      : cfg.content_width === "wide"
        ? "lg:max-w-7xl"
        : "lg:max-w-6xl";

  const spacingClass =
    cfg.block_spacing === "compact"
      ? "gap-3"
      : cfg.block_spacing === "airy"
        ? "gap-7"
        : "gap-5";

  const stackSpacingClass =
    cfg.block_spacing === "compact"
      ? "space-y-2.5"
      : cfg.block_spacing === "airy"
        ? "space-y-5"
        : "space-y-3.5";

  const avatarShapeCls =
    cfg.avatar_shape === "square"
      ? "rounded-none"
      : cfg.avatar_shape === "rounded"
        ? "rounded-xl"
        : cfg.avatar_shape === "squircle"
          ? "rounded-2xl"
          : "rounded-full";

  const avatarMobileSizeCls =
    cfg.avatar_size === "sm"
      ? "w-16 h-16"
      : cfg.avatar_size === "lg"
        ? "w-24 h-24"
        : "w-20 h-20";

  const avatarDesktopSizeCls =
    cfg.avatar_size === "sm"
      ? "w-20 h-20"
      : cfg.avatar_size === "lg"
        ? "w-28 h-28"
        : "w-24 h-24";

  const avatarBorderCls =
    cfg.avatar_border === "none"
      ? "border-0"
      : cfg.avatar_border === "thin"
        ? "border-2 border-light-surface dark:border-dark-surface"
        : cfg.avatar_border === "accent"
          ? "border-4"
          : "border-4 border-light-surface dark:border-dark-surface";

  const coverMobileHeightCls =
    cfg.cover_height === "hidden"
      ? "hidden"
      : cfg.cover_height === "compact"
        ? "h-28"
        : cfg.cover_height === "tall"
          ? "h-60"
          : layoutStyle === "hero_cover"
            ? "h-60"
            : "h-44";

  const coverDesktopHeightCls =
    cfg.cover_height === "hidden"
      ? "hidden"
      : cfg.cover_height === "compact"
        ? "h-24"
        : cfg.cover_height === "tall"
          ? "h-48"
          : "h-36";

  const headingScaleCls =
    cfg.heading_scale === "compact"
      ? "text-2xl"
      : cfg.heading_scale === "editorial"
        ? "text-4xl"
        : "text-3xl";

  const resolvedCardBg = cfg.card_bg || cfg.card_color;
  const isCardDark = resolvedCardBg ? isCssDark(resolvedCardBg) : isDarkTheme;
  const cardTextColor =
    cfg.text_color ||
    (resolvedCardBg ? (isCardDark ? "#F8FAFC" : "#0F172A") : undefined);

  const cardSurfaceStyle: React.CSSProperties = {
    ...(resolvedCardBg ? { background: resolvedCardBg } : {}),
    ...(cardTextColor ? { color: cardTextColor } : {}),
    ...(cfg.card_surface_style === "glass"
      ? {
          background: isCardDark
            ? "rgba(255,255,255,0.1)"
            : "rgba(255,255,255,0.72)",
          backdropFilter: "blur(12px)",
        }
      : cfg.card_surface_style === "outline" ||
          cfg.card_surface_style === "minimal"
        ? { background: "transparent" }
        : {}),
    ...(cfg.card_border_width === "none"
      ? { borderWidth: 0 }
      : cfg.card_border_width === "medium"
        ? { borderWidth: "2px" }
        : {}),
    ...(cfg.card_shadow === "elevated"
      ? { boxShadow: "0 10px 28px -8px rgba(15,23,42,0.16)" }
      : cfg.card_shadow === "subtle"
        ? { boxShadow: "0 1px 4px rgba(15,23,42,0.06)" }
        : cfg.card_shadow === "none"
          ? { boxShadow: "none" }
          : {}),
  };

  const primaryCtaStyle: React.CSSProperties = {
    background: cfg.button_bg || accentColor,
    color: cfg.button_text_color || "#ffffff",
    ...(cfg.button_border ? { border: cfg.button_border } : {}),
  };

  const blockStoreIds = new Set(
    blocks
      .filter((b) => b.type === "shop_item" && b.is_active)
      .map((b) => b.content?.store_item_id as string)
      .filter(Boolean),
  );
  const standaloneStoreItems = storeItems.filter(
    (item) => !blockStoreIds.has(String(item.id)),
  );
  const canShowStore =
    standaloneStoreItems.length > 0 &&
    (profile.plan === "starter" ||
      profile.plan === "premium" ||
      profile.plan === "business");

  const tipJarBlock = blocks.find((b) => b.type === "tip_jar");
  const primaryLink = links[0];

  const handleSaveContact = () =>
    downloadVCard({
      displayName: profile.display_name || profile.username,
      username: profile.username,
      bio: profile.bio,
      website: profile.website || publicUrl,
      profileUrl: publicUrl,
    });

  const handleSupportClick = () => {
    const el = document.getElementById("tip-jar-block");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSelectedBlockItem({
      id: `tip_${profile.id}_1000`,
      name: `Soutien à ${profile.display_name || profile.username} (1 000 XAF)`,
      description: "Soutenez ce créateur via Mobile Money",
      price: 1000,
      currency: "XAF",
      item_type: "service",
    });
  };

  const visibleBlocks = blocks.filter((b) => {
    if (mobileTab === "all") return true;
    return getBlockCategory(b.type) === mobileTab;
  });

  const showLinksSection = mobileTab === "all" || mobileTab === "links";
  const showShopSection = mobileTab === "all" || mobileTab === "shop";

  return (
    <div
      className={`min-h-screen relative ${isDarkTheme ? "dark" : ""}`}
      style={bgStyle}
    >
      {cfg.bg_pattern_id !== "none" && (
        <div
          className="fixed inset-0 pointer-events-none z-0"
          style={patternCss}
        />
      )}
      <div
        className={`min-h-screen flex flex-col relative z-10 ${
          cfg.bg_mode === "image" && bgImage
            ? ""
            : !bgColor && cfg.bg_mode === "theme"
              ? "bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
              : isDarkTheme
                ? "text-white"
                : "text-light-on-surface"
        }`}
        style={
          cfg.bg_mode === "image" && bgImage
            ? {
                backgroundColor: `rgba(0,0,0,${cfg.bg_image_overlay / 100})`,
                backdropFilter:
                  cfg.bg_image_blur > 0
                    ? `blur(${cfg.bg_image_blur}px)`
                    : undefined,
                color: textColor || "#ffffff",
              }
            : textColor
              ? { color: textColor }
              : undefined
        }
      >
        {/* Minimal Desktop Floating Top Bar */}
        <header className="hidden lg:block sticky top-0 z-30 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur border-b border-light-outline-variant/60 dark:border-dark-outline-variant px-8 py-3">
          <div className={`${containerMaxWidth} mx-auto flex items-center justify-between gap-4`}>
            <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              avylink.app/u/{profile.username}
            </span>
            <div className="flex items-center gap-2.5">
              {cfg.show_vcard_button && (
                <button
                  type="button"
                  onClick={handleSaveContact}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-xs font-semibold hover:border-light-primary transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Ajouter contact
                </button>
              )}
              {cfg.show_qr_button && (
                <button
                  type="button"
                  onClick={() => setShowQRModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-xs font-semibold hover:border-light-primary transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Partager
                </button>
              )}
              {cfg.show_support_button && (
                <button
                  type="button"
                  onClick={handleSupportClick}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-white text-xs font-semibold hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: accentColor }}
                >
                  <Heart className="w-3.5 h-3.5" />
                  Me soutenir
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Responsive Container */}
        <div
          className={`flex-1 w-full max-w-md ${containerMaxWidth} mx-auto lg:px-8 lg:py-8 lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start`}
        >
          {/* ── MOBILE HEADER (< lg) ── */}
          <div className="lg:hidden relative">
            {/* Floating Top QR + Share Pills */}
            <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
              {cfg.show_qr_button && (
                <button
                  type="button"
                  onClick={() => setShowQRModal(true)}
                  aria-label="Afficher le QR code du profil"
                  className="w-9 h-9 rounded-lg bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-lowest/95 text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-surface-container-low transition-colors"
                >
                  <QrCode className="w-4 h-4" />
                </button>
              )}
              {cfg.show_vcard_button && (
                <button
                  type="button"
                  onClick={handleSaveContact}
                  aria-label="Ajouter aux contacts"
                  className="w-9 h-9 rounded-lg bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-lowest/95 text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-surface-container-low transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                </button>
              )}
            </div>

            {layoutStyle === "minimal_card" ? (
              <div className="px-4 pt-16 pb-3">
                <div
                  className="rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-5 text-center space-y-3"
                  style={cardSurfaceStyle}
                >
                  <div className="relative inline-block mx-auto">
                    {profile.avatar_url && !avatarImgErr ? (
                      <button
                        type="button"
                        onClick={() =>
                          setMediaPreview({
                            url: profile.avatar_url!,
                            label: "Photo de profil",
                          })
                        }
                        className="block focus:outline-none"
                        title="Voir la photo de profil"
                      >
                        <img
                          src={profile.avatar_url}
                          alt={profile.display_name || ""}
                          referrerPolicy="no-referrer"
                          draggable={false}
                          onContextMenu={(e) => e.preventDefault()}
                          onError={() => setAvatarImgErr(true)}
                          className={`${avatarMobileSizeCls} ${avatarShapeCls} ${avatarBorderCls} object-cover select-none`}
                          style={
                            cfg.avatar_border === "accent"
                              ? { borderColor: accentColor }
                              : undefined
                          }
                        />
                      </button>
                    ) : (
                      <div
                        className={`${avatarMobileSizeCls} ${avatarShapeCls} ${avatarBorderCls} text-white flex items-center justify-center text-2xl font-display`}
                        style={{ background: resolvedAvatarBg }}
                      >
                        {(profile.display_name ||
                          profile.username ||
                          "?")[0].toUpperCase()}
                      </div>
                    )}
                    {profile.is_verified && (
                      <span className="absolute -bottom-0.5 -right-0.5">
                        <VerifiedBadge
                          style={
                            (profile as Record<string, unknown>)
                              .verified_badge_style as string
                          }
                          size="md"
                        />
                      </span>
                    )}
                  </div>
                  {cfg.status_enabled && cfg.status_text && (
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/60 text-[11px] font-medium">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            cfg.status_tone === "busy"
                              ? "bg-amber-500"
                              : cfg.status_tone === "booking"
                                ? "bg-blue-500"
                                : cfg.status_tone === "neutral"
                                  ? "bg-slate-400"
                                  : "bg-emerald-500"
                          }`}
                        />
                        {cfg.status_text}
                      </span>
                    </div>
                  )}
                  <div>
                    <h1 className={`font-display ${headingScaleCls} text-balance`}>
                      {profile.display_name || `@${profile.username}`}
                    </h1>
                    <p
                      className="font-mono text-xs opacity-75 mt-0.5"
                      style={subtitleColor ? { color: subtitleColor } : undefined}
                    >
                      @{profile.username}
                    </p>
                  </div>
                  {profile.bio && (
                    <p
                      className="text-sm opacity-85 leading-relaxed"
                      style={subtitleColor ? { color: subtitleColor } : undefined}
                    >
                      {profile.bio}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div
                  className={`relative ${coverMobileHeightCls} w-full overflow-hidden bg-obsidian group`}
                >
                  {profile.cover_url && !coverImgErr ? (
                    <img
                      src={profile.cover_url}
                      alt="Couverture"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      onError={() => setCoverImgErr(true)}
                      onClick={() =>
                        setMediaPreview({
                          url: profile.cover_url!,
                          label: "Photo de couverture",
                        })
                      }
                      className="w-full h-full object-cover cursor-pointer select-none"
                    />
                  ) : (
                    <div
                      className="w-full h-full"
                      style={{ background: resolvedCoverBg }}
                    />
                  )}
                  {cfg.cover_overlay !== "none" && (
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          cfg.cover_overlay === "dark"
                            ? "rgba(0,0,0,0.42)"
                            : cfg.cover_overlay === "subtle"
                              ? "rgba(0,0,0,0.16)"
                              : "linear-gradient(to top, rgba(0,0,0,0.55), transparent)",
                      }}
                    />
                  )}
                </div>

                <div
                  className={`px-4 ${
                    cfg.cover_height === "hidden" ? "pt-14" : "-mt-10"
                  } relative z-10 space-y-3`}
                >
                  <div
                    className={`flex items-end gap-3 ${
                      avatarPos === "center"
                        ? "justify-center"
                        : avatarPos === "right"
                          ? "justify-end"
                          : "justify-between"
                    }`}
                  >
                    <div className="relative shrink-0">
                      {profile.avatar_url && !avatarImgErr ? (
                        <button
                          type="button"
                          onClick={() =>
                            setMediaPreview({
                              url: profile.avatar_url!,
                              label: "Photo de profil",
                            })
                          }
                          className="block focus:outline-none"
                          title="Voir la photo de profil"
                        >
                          <img
                            src={profile.avatar_url}
                            alt={profile.display_name || ""}
                            referrerPolicy="no-referrer"
                            draggable={false}
                            onContextMenu={(e) => e.preventDefault()}
                            onError={() => setAvatarImgErr(true)}
                            className={`${avatarMobileSizeCls} ${avatarShapeCls} ${avatarBorderCls} object-cover bg-light-surface-container select-none`}
                            style={
                              cfg.avatar_border === "accent"
                                ? { borderColor: accentColor }
                                : undefined
                            }
                          />
                        </button>
                      ) : (
                        <div
                          className={`${avatarMobileSizeCls} ${avatarShapeCls} ${avatarBorderCls} text-white flex items-center justify-center text-2xl font-display`}
                          style={{ background: resolvedAvatarBg }}
                        >
                          {(profile.display_name ||
                            profile.username ||
                            "?")[0].toUpperCase()}
                        </div>
                      )}
                      {profile.is_verified && (
                        <span className="absolute -bottom-0.5 -right-0.5">
                          <VerifiedBadge
                            style={
                              (profile as Record<string, unknown>)
                                .verified_badge_style as string
                            }
                            size="md"
                          />
                        </span>
                      )}
                    </div>

                    {avatarPos !== "center" && profile.website && (
                      <a
                        href={
                          profile.website.startsWith("http")
                            ? profile.website
                            : `https://${profile.website}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-light-surface-container-lowest/90 dark:bg-dark-surface-container border border-light-outline-variant/60 text-xs font-semibold mb-1"
                      >
                        <Globe className="w-3 h-3" style={{ color: accentColor }} />
                        <span className="truncate max-w-[120px]">
                          {profile.website.replace(/^https?:\/\//, "")}
                        </span>
                      </a>
                    )}
                  </div>

                  <div
                    className={
                      avatarPos === "center"
                        ? "text-center"
                        : avatarPos === "right"
                          ? "text-right"
                          : "text-left"
                    }
                  >
                    {cfg.status_enabled && cfg.status_text && (
                      <div className="mb-1.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-light-surface-container-low/90 dark:bg-dark-surface-container-low border border-light-outline-variant/60 text-[11px] font-medium text-light-on-surface dark:text-dark-on-surface">
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              cfg.status_tone === "busy"
                                ? "bg-amber-500"
                                : cfg.status_tone === "booking"
                                  ? "bg-blue-500"
                                  : cfg.status_tone === "neutral"
                                    ? "bg-slate-400"
                                    : "bg-emerald-500"
                            }`}
                          />
                          {cfg.status_text}
                        </span>
                      </div>
                    )}
                    <h1 className={`font-display ${headingScaleCls} leading-tight text-balance`}>
                      {profile.display_name || `@${profile.username}`}
                    </h1>
                    <p
                      className="font-mono text-xs opacity-75 mt-0.5"
                      style={subtitleColor ? { color: subtitleColor } : undefined}
                    >
                      @{profile.username}
                    </p>
                    {profile.bio && (
                      <p
                        className="text-sm opacity-85 mt-2 leading-relaxed"
                        style={subtitleColor ? { color: subtitleColor } : undefined}
                      >
                        {profile.bio}
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Primary Dual Action Row on Mobile */}
            <div className="px-4 pt-3 grid grid-cols-2 gap-2">
              {primaryLink ? (
                <a
                  href={primaryLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => incrementClick(primaryLink.id)}
                  className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold truncate transition-opacity hover:opacity-90 min-h-[44px] ${btnClass}`}
                  style={primaryCtaStyle}
                >
                  <span className="truncate">{primaryLink.title}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                </a>
              ) : cfg.show_support_button ? (
                <button
                  type="button"
                  onClick={handleSupportClick}
                  className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold transition-opacity hover:opacity-90 min-h-[44px] ${btnClass}`}
                  style={primaryCtaStyle}
                >
                  <Heart className="w-3.5 h-3.5" />
                  Soutenir
                </button>
              ) : null}
              {cfg.show_vcard_button && (
                <button
                  type="button"
                  onClick={handleSaveContact}
                  className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-xs sm:text-sm font-semibold hover:bg-light-surface-container-low transition-colors min-h-[44px] ${btnClass}`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Ajouter contact
                </button>
              )}
            </div>

            {/* Sticky 4-Tab Portfolio Navigation (Mobile) */}
            {cfg.show_mobile_tabs && (
              <nav
                aria-label="Sections du portfolio"
                className="sticky top-0 z-20 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur border-b border-light-outline-variant/60 dark:border-dark-outline-variant px-4 py-2.5 mt-4"
              >
                <div className="grid grid-cols-4 gap-1.5" role="tablist">
                  {(
                    [
                      { id: "all", label: "Tout" },
                      { id: "links", label: "Liens" },
                      { id: "shop", label: "Boutique" },
                      { id: "info", label: "Infos" },
                    ] as const
                  ).map((tab) => {
                    const active = mobileTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setMobileTab(tab.id)}
                        className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                          active
                            ? "bg-obsidian text-on-obsidian"
                            : "bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </nav>
            )}
          </div>

          {/* ── DESKTOP STICKY IDENTITY ASIDE (lg+) ── */}
          <aside
            className="hidden lg:flex lg:col-span-4 lg:sticky lg:top-20 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant overflow-hidden flex-col"
            style={cardSurfaceStyle}
          >
            {layoutStyle !== "minimal_card" && (
              <div className={`${coverDesktopHeightCls} w-full bg-obsidian overflow-hidden relative group`}>
                {profile.cover_url && !coverImgErr ? (
                  <img
                    src={profile.cover_url}
                    alt="Bannière"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    onError={() => setCoverImgErr(true)}
                    onClick={() =>
                      setMediaPreview({
                        url: profile.cover_url!,
                        label: "Photo de couverture",
                      })
                    }
                    className="w-full h-full object-cover cursor-pointer select-none"
                  />
                ) : (
                  <div
                    className="w-full h-full"
                    style={{ background: resolvedCoverBg }}
                  />
                )}
              </div>
            )}

            <div
              className={`p-6 ${
                cfg.cover_height === "hidden" || layoutStyle === "minimal_card"
                  ? "pt-6"
                  : "-mt-12"
              } flex flex-col gap-4 ${
                avatarPos === "center"
                  ? "items-center text-center"
                  : avatarPos === "right"
                    ? "items-end text-right"
                    : "items-start text-left"
              }`}
            >
              <div className={`relative ${avatarDesktopSizeCls}`}>
                {profile.avatar_url && !avatarImgErr ? (
                  <button
                    type="button"
                    onClick={() =>
                      setMediaPreview({
                        url: profile.avatar_url!,
                        label: "Photo de profil",
                      })
                    }
                    className="block w-full h-full focus:outline-none"
                    title="Voir la photo de profil"
                  >
                    <img
                      src={profile.avatar_url}
                      alt={profile.display_name || ""}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      onError={() => setAvatarImgErr(true)}
                      className={`${avatarDesktopSizeCls} ${avatarShapeCls} ${avatarBorderCls} object-cover select-none`}
                      style={
                        cfg.avatar_border === "accent"
                          ? { borderColor: accentColor }
                          : undefined
                      }
                    />
                  </button>
                ) : (
                  <div
                    className={`${avatarDesktopSizeCls} ${avatarShapeCls} ${avatarBorderCls} text-white flex items-center justify-center text-3xl font-display`}
                    style={{ background: resolvedAvatarBg }}
                  >
                    {(profile.display_name ||
                      profile.username ||
                      "?")[0].toUpperCase()}
                  </div>
                )}
                {profile.is_verified && (
                  <span className="absolute bottom-0 right-0">
                    <VerifiedBadge
                      style={
                        (profile as Record<string, unknown>)
                          .verified_badge_style as string
                      }
                      size="md"
                    />
                  </span>
                )}
              </div>

              {cfg.status_enabled && cfg.status_text && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/60 text-xs font-medium">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      cfg.status_tone === "busy"
                        ? "bg-amber-500"
                        : cfg.status_tone === "booking"
                          ? "bg-blue-500"
                          : cfg.status_tone === "neutral"
                            ? "bg-slate-400"
                            : "bg-emerald-500"
                    }`}
                  />
                  {cfg.status_text}
                </span>
              )}

              <div>
                <h1 className={`font-display ${headingScaleCls} leading-tight text-balance`}>
                  {profile.display_name || `@${profile.username}`}
                </h1>
                <p
                  className="font-mono text-xs opacity-75 mt-1"
                  style={subtitleColor ? { color: subtitleColor } : undefined}
                >
                  @{profile.username}
                </p>
              </div>

              {profile.bio && (
                <p
                  className="text-sm opacity-85 leading-relaxed"
                  style={subtitleColor ? { color: subtitleColor } : undefined}
                >
                  {profile.bio}
                </p>
              )}

              {profile.website && (
                <a
                  href={
                    profile.website.startsWith("http")
                      ? profile.website
                      : `https://${profile.website}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline w-fit"
                  style={{ color: accentColor }}
                >
                  <Globe className="w-3.5 h-3.5" />
                  {profile.website.replace(/^https?:\/\//, "")}
                </a>
              )}

              <div className="flex flex-col gap-2 pt-1 w-full">
                {primaryLink ? (
                  <a
                    href={primaryLink.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => incrementClick(primaryLink.id)}
                    className={`w-full py-2.5 px-4 text-sm font-semibold flex items-center justify-center gap-2 transition-opacity hover:opacity-90 min-h-[44px] ${btnClass}`}
                    style={primaryCtaStyle}
                  >
                    <span className="truncate">{primaryLink.title}</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" />
                  </a>
                ) : cfg.show_vcard_button ? (
                  <button
                    type="button"
                    onClick={handleSaveContact}
                    className={`w-full py-2.5 px-4 text-sm font-semibold flex items-center justify-center gap-2 transition-opacity hover:opacity-90 min-h-[44px] ${btnClass}`}
                    style={primaryCtaStyle}
                  >
                    <UserPlus className="w-4 h-4" />
                    Ajouter aux contacts
                  </button>
                ) : null}
                {cfg.show_qr_button && (
                  <button
                    type="button"
                    onClick={() => setShowQRModal(true)}
                    className={`w-full py-2.5 px-4 border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold flex items-center justify-center gap-2 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors min-h-[40px] ${btnClass}`}
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    QR Code &amp; Partage
                  </button>
                )}
              </div>
            </div>
          </aside>

          {/* ── RIGHT / MAIN PORTFOLIO CONTENT ── */}
          <main className={`px-4 py-6 lg:px-0 lg:py-0 lg:col-span-8 flex flex-col ${spacingClass} min-w-0`}>
            {/* Page Blocks */}
            {visibleBlocks.length > 0 && (
              <div className={stackSpacingClass}>
                {visibleBlocks.map((block) => (
                  <PageBlockRenderer
                    key={block.id}
                    block={block}
                    profilePlan={profile.plan}
                    onBuy={setSelectedBlockItem}
                    appearance={cfg}
                  />
                ))}
              </div>
            )}

            {/* Links Section */}
            {showLinksSection && links.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold">
                    Liens &amp; médias
                  </h2>
                  <span className="font-mono text-xs opacity-65 tabular-nums">
                    {String(links.length).padStart(2, "0")}
                  </span>
                </div>

                <div
                  className={
                    layoutStyle === "bento" || layoutStyle === "showcase_grid"
                      ? "grid grid-cols-2 gap-3"
                      : stackSpacingClass
                  }
                >
                  {links.map((link, idx) => {
                    const displayType = getLinkDisplayType(link);
                    const isTwoCol =
                      layoutStyle === "bento" || layoutStyle === "showcase_grid";
                    if (displayType === "youtube") {
                      return (
                        <div
                          key={link.id}
                          className={isTwoCol ? "col-span-2" : ""}
                        >
                          <YouTubeBlock link={link} />
                        </div>
                      );
                    }
                    if (displayType === "spotify") {
                      return (
                        <div
                          key={link.id}
                          className={isTwoCol ? "col-span-2" : ""}
                        >
                          <SpotifyBlock link={link} />
                        </div>
                      );
                    }
                    if (displayType === "tiktok") {
                      return (
                        <div
                          key={link.id}
                          className={isTwoCol ? "col-span-2" : ""}
                        >
                          <TikTokBlock link={link} />
                        </div>
                      );
                    }

                    if (isTwoCol) {
                      const isFeatured = idx === 0;
                      return (
                        <a
                          key={link.id}
                          href={
                            link.url?.startsWith("http://") ||
                            link.url?.startsWith("https://")
                              ? link.url
                              : `https://${link.url}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          data-link-id={link.id}
                          onClick={() => incrementClick(link.id)}
                          style={cardSurfaceStyle}
                          className={`${
                            isFeatured
                              ? "col-span-2 flex-row items-center"
                              : "flex-col items-start justify-between min-h-[112px]"
                          } flex gap-3 p-4 border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest hover:border-light-primary transition-all cursor-pointer group ${btnClass}`}
                        >
                          <div
                            className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: `${getPlatformColor(link.icon || "website")}16`,
                            }}
                          >
                            <SocialIcon
                              platform={link.icon || "website"}
                              size={20}
                            />
                          </div>
                          <div className="flex-1 min-w-0 w-full">
                            <p className="text-sm font-semibold truncate group-hover:text-light-primary transition-colors">
                              {link.title}
                            </p>
                            {cfg.show_link_subtitles && (
                              <p className="text-[11px] opacity-70">
                                {getPlatformLabel(link.icon || "website")}
                              </p>
                            )}
                          </div>
                        </a>
                      );
                    }

                    return (
                      <a
                        key={link.id}
                        href={
                          link.url?.startsWith("http://") ||
                          link.url?.startsWith("https://")
                            ? link.url
                            : `https://${link.url}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        data-link-id={link.id}
                        onClick={() => incrementClick(link.id)}
                        style={cardSurfaceStyle}
                        className={`flex items-center justify-between gap-3 p-4 border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest hover:border-light-primary transition-all cursor-pointer group ${btnClass} ${
                          isOutline
                            ? "border-light-on-surface/20 hover:border-light-primary"
                            : ""
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div
                            className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: `${getPlatformColor(link.icon || "website")}16`,
                            }}
                          >
                            <SocialIcon
                              platform={link.icon || "website"}
                              size={22}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate group-hover:text-light-primary transition-colors">
                              {link.title}
                            </p>
                            {cfg.show_link_subtitles && (
                              <p className="text-xs opacity-70">
                                {getPlatformLabel(link.icon || "website")}
                              </p>
                            )}
                          </div>
                        </div>
                        <ArrowUpRight className="w-4 h-4 opacity-60 group-hover:text-light-primary transition-colors shrink-0" />
                      </a>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Standalone Store Items */}
            {showShopSection && canShowStore && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4" style={{ color: accentColor }} />
                    <h2 className="text-base font-semibold">
                      Boutique créateur
                    </h2>
                  </div>
                  <span className="font-mono text-xs opacity-65 tabular-nums">
                    {String(standaloneStoreItems.length).padStart(2, "0")}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {standaloneStoreItems.map((item) => {
                    const price = Number(item.price || 0);
                    const clientPrice = computeDepositBreakdown(price).totalToPay;
                    const itemType = String(item.item_type || "article");
                    const typeIcon =
                      itemType === "service" ? (
                        <Briefcase className="w-3 h-3" />
                      ) : itemType === "appointment" ? (
                        <Calendar className="w-3 h-3" />
                      ) : (
                        <Tag className="w-3 h-3" />
                      );
                    const typeLabel =
                      itemType === "service"
                        ? "Service"
                        : itemType === "appointment"
                          ? "Rendez-vous"
                          : "Article";
                    const stock =
                      item.stock !== null && item.stock !== undefined
                        ? Number(item.stock)
                        : null;

                    return (
                      <article
                        key={String(item.id)}
                        style={cardSurfaceStyle}
                        className="rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest overflow-hidden flex flex-col justify-between"
                      >
                        {item.image_url ? (
                          <div className="aspect-[4/3] w-full bg-light-surface-container-low overflow-hidden">
                            <img
                              src={String(item.image_url)}
                              alt={String(item.name || "")}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                const parent = (e.target as HTMLImageElement).parentElement;
                                if (parent) parent.style.display = "none";
                              }}
                            />
                          </div>
                        ) : null}

                        <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                {typeIcon}
                                <span>{typeLabel}</span>
                              </span>
                              <span className="font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                                {clientPrice.toLocaleString("fr-FR")}{" "}
                                {String(item.currency || "FCFA")}
                              </span>
                            </div>

                            {item.header_text ? (
                              <p className="text-xs font-medium opacity-75">
                                {String(item.header_text)}
                              </p>
                            ) : null}
                            <h3 className="text-sm font-semibold">
                              {String(item.name)}
                            </h3>
                            {item.description ? (
                              <p className="text-xs opacity-75 line-clamp-3 leading-relaxed">
                                {String(item.description)}
                              </p>
                            ) : null}
                            {stock !== null && stock <= 5 && stock > 0 && (
                              <p className="font-mono text-[11px] text-amber-accent font-semibold">
                                Plus que {stock} en stock
                              </p>
                            )}
                            {stock !== null && stock <= 0 && (
                              <p className="font-mono text-[11px] text-rose-accent font-semibold">
                                Rupture de stock
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={stock !== null && stock <= 0}
                            onClick={() => setSelectedItem(item)}
                            className={`w-full py-2.5 px-4 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-opacity hover:opacity-90 disabled:opacity-50 min-h-[40px] ${btnClass}`}
                            style={primaryCtaStyle}
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            {itemType === "appointment"
                              ? "Réserver"
                              : "Acheter"}{" "}
                            — {clientPrice.toLocaleString("fr-FR")}{" "}
                            {String(item.currency || "FCFA")}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {visibleBlocks.length === 0 &&
              (!showLinksSection || links.length === 0) &&
              (!showShopSection || !canShowStore) && (
                <div className="text-center py-12 rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant text-sm opacity-75">
                  Aucun élément publié dans cette section pour l&apos;instant.
                </div>
              )}

            {tipJarBlock && mobileTab === "all" && (
              <div className="sr-only" aria-hidden="true">
                {tipJarBlock.id}
              </div>
            )}
          </main>
        </div>

        {/* Footer branding */}
        {!(profile as Record<string, unknown>)?.hide_branding && (
          <footer className={`max-w-md ${containerMaxWidth} w-full mx-auto px-4 lg:px-8 py-6 border-t border-light-outline-variant/50 dark:border-dark-outline-variant flex items-center justify-between text-xs`}>
            <div className="flex items-center gap-2">
              <AvyLinkLogo size="xs" />
              <span className="font-mono opacity-80">
                {cfg.custom_footer_text || "Propulsé par AvyLink"}
              </span>
            </div>
            <Link
              to="/"
              className="font-semibold hover:underline"
              style={{ color: accentColor }}
            >
              Créer ma page
            </Link>
          </footer>
        )}

        {/* Avatar / Cover View Lightbox (download disabled to protect owner media) */}
        {mediaPreview && (
          <div
            className="fixed inset-0 z-50 bg-obsidian/80 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setMediaPreview(null)}
          >
            <div
              className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-xl max-w-lg w-full overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  {mediaPreview.label}
                </span>
                <button
                  type="button"
                  onClick={() => setMediaPreview(null)}
                  className="p-1.5 rounded-lg hover:bg-light-surface-container-low text-light-on-surface-variant"
                  aria-label="Fermer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="bg-obsidian/5 p-3 flex items-center justify-center max-h-[65vh] overflow-hidden">
                <img
                  src={mediaPreview.url}
                  alt={mediaPreview.label}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  className="max-h-[60vh] w-auto object-contain rounded-lg select-none"
                />
              </div>
              <div className="px-4 py-3 flex items-center justify-end gap-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant">
                <button
                  type="button"
                  onClick={() => setMediaPreview(null)}
                  className="px-4 py-2 rounded-lg border border-light-outline-variant text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low transition-colors"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        )}

        {/* QR & Share Modal */}
        <ProfileShareQRModal
          open={showQRModal}
          onClose={() => setShowQRModal(false)}
          username={profile.username}
          displayName={profile.display_name || profile.username}
          bio={profile.bio}
          avatarUrl={profile.avatar_url}
          website={profile.website}
        />

        {/* Store Payment Modal */}
        {selectedItem && profile && (
          <StorePaymentModal
            open={!!selectedItem}
            onClose={() => setSelectedItem(null)}
            item={{ ...selectedItem, profile_id: profile.id } as never}
            sellerProfileId={profile.id}
          />
        )}

        {/* Shop Block Item Payment Modal */}
        {selectedBlockItem && profile && (
          <StorePaymentModal
            open={!!selectedBlockItem}
            onClose={() => setSelectedBlockItem(null)}
            item={{ ...selectedBlockItem, profile_id: profile.id } as never}
            sellerProfileId={profile.id}
          />
        )}
      </div>
    </div>
  );
};

export default PublicProfile;
