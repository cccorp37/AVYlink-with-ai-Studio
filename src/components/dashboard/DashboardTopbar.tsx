import {
  ArrowLeft,
  Bell,
  Eye,
  Plus,
  X,
  Sun,
  Moon,
  Languages,
  UserCircle2,
  Settings,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import type { Tables } from "@/lib/types";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import { signOut } from "@/lib/auth";
import { useLocation, useNavigate } from "react-router-dom";

type Profile = Tables<"profiles">;

interface Props {
  profile: Profile | null;
  title: string;
}

const ROUTE_SUBTITLES: Record<string, string> = {
  "/dashboard": "Vue générale de votre activité et raccourcis",
  "/dashboard/profil": "Photo de profil, couverture, nom, bio et lien personnel",
  "/dashboard/page": "Organisez et modifiez les blocs visibles sur votre page",
  "/dashboard/liens": "Ajoutez et classez vos liens principaux",
  "/dashboard/apparence": "Couleurs, polices, mise en page et style visuel",
  "/dashboard/modeles": "Choisissez un modèle prêt à l'emploi en un clic",
  "/dashboard/boutique": "Gérez vos articles, services et rendez-vous",
  "/dashboard/portefeuille": "Consultez votre solde et retirez vers Mobile Money",
  "/dashboard/analytics": "Visites, clics et provenance de votre audience",
  "/dashboard/abonnement": "Formule active, facturation et fonctionnalités",
  "/dashboard/parametres": "Domaine personnalisé, notifications et compte",
};

export function DashboardTopbar({ profile, title }: Props) {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [readIds, setReadIds] = useState<number[]>([]);
  const [avatarErr, setAvatarErr] = useState(false);

  useEffect(() => {
    setAvatarErr(false);
  }, [profile?.avatar_url]);

  const isOverview = location.pathname === "/dashboard";
  const firstName =
    profile?.display_name?.split(" ")[0] ||
    user?.email?.split("@")[0] ||
    "Créateur";

  const profileUrl = profile?.username
    ? `${window.location.origin}/u/${profile.username}`
    : null;

  const subtitle =
    ROUTE_SUBTITLES[location.pathname] ||
    (profile?.username ? `avylink.app/u/${profile.username}` : "AvyLink Studio");

  const notifications = [
    { id: 1, text: t("notif_welcome"), time: t("now"), unread: !readIds.includes(1) },
    { id: 2, text: t("notif_complete_profile"), time: "2 min", unread: !readIds.includes(2) },
    { id: 3, text: t("notif_tip_social"), time: "5 min", unread: false },
  ];

  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <header className="sticky top-0 z-20 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md border-b border-light-outline-variant/70 dark:border-dark-outline-variant/70 px-4 md:px-6 lg:px-8 py-3 flex items-center justify-between gap-3 flex-shrink-0">
      {/* Left: Back (on subpages) + Clear Title & Helper Subtitle */}
      <div className="flex items-center gap-3 min-w-0">
        {!isOverview && (
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Retour"
            className="w-8 h-8 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface flex items-center justify-center hover:border-light-primary transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}

        <div className="min-w-0">
          <h1 className="font-semibold text-base sm:text-lg tracking-tight text-light-on-surface dark:text-dark-on-surface truncate leading-tight">
            {isOverview ? `Bonjour, ${firstName}` : title}
          </h1>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
            {subtitle}
          </p>
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Language Toggle */}
        <button
          type="button"
          onClick={() => setLang(lang === "fr" ? "en" : "fr")}
          className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary font-mono text-xs transition-colors"
          title={lang === "fr" ? "Switch to English" : "Passer en Français"}
        >
          <Languages className="w-3.5 h-3.5" />
          <span className="uppercase">{lang}</span>
        </button>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface flex items-center justify-center hover:border-light-primary transition-colors"
          title={theme === "dark" ? "Mode clair" : "Mode sombre"}
        >
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileMenuOpen(false);
              setNotifOpen(!notifOpen);
            }}
            aria-label="Notifications"
            className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface flex items-center justify-center hover:border-light-primary transition-colors"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-light-primary" />
            )}
          </button>

          {notifOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
              <div className="absolute right-0 top-full mt-2 w-80 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded-xl border border-light-outline-variant dark:border-dark-outline-variant shadow-lg z-50 overflow-hidden">
                <div className="p-3.5 border-b border-light-outline-variant/60 dark:border-dark-outline-variant flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {t("notifications")}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="p-1 rounded-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
                  >
                    <X className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
                  </button>
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`px-4 py-3 ${n.unread ? "" : "opacity-60"}`}
                    >
                      <div className="flex items-start gap-2">
                        {n.unread && (
                          <span className="w-1.5 h-1.5 rounded-full bg-light-primary dark:bg-dark-primary mt-1.5 shrink-0" />
                        )}
                        <div className={!n.unread ? "ml-3.5" : ""}>
                          <p className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                            {n.text}
                          </p>
                          <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                            {n.time}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="p-2.5 border-t border-light-outline-variant/60 dark:border-dark-outline-variant">
                  <button
                    type="button"
                    onClick={() => setReadIds([1, 2, 3])}
                    className="w-full text-xs font-medium text-light-primary dark:text-dark-primary hover:underline py-1"
                  >
                    {t("mark_all_read")}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Desktop View Public Page */}
        {profileUrl && (
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-xs font-medium hover:border-light-primary transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Voir la page</span>
          </a>
        )}

        {/* Desktop Primary CTA */}
        <button
          type="button"
          onClick={() => navigate("/dashboard/page?add=1")}
          className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs font-medium transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Ajouter un bloc</span>
        </button>

        {/* Profile Dropdown Menu (Always makes "Paramètres du profil" obvious!) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen(false);
              setProfileMenuOpen(!profileMenuOpen);
            }}
            aria-label="Menu du profil"
            className="inline-flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-primary transition-colors"
          >
            <div className="w-7 h-7 rounded-md overflow-hidden shrink-0 flex items-center justify-center bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold">
              {profile?.avatar_url && !avatarErr ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.display_name || "Profil"}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarErr(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                (profile?.display_name || user?.email || "U")[0].toUpperCase()
              )}
            </div>
            <span className="hidden sm:inline text-xs font-medium text-light-on-surface dark:text-dark-on-surface max-w-[96px] truncate">
              Mon profil
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-light-on-surface-variant hidden sm:inline" />
          </button>

          {profileMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setProfileMenuOpen(false)} />
              <div className="absolute right-0 top-full mt-2 w-60 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded-xl border border-light-outline-variant dark:border-dark-outline-variant shadow-lg z-50 overflow-hidden py-1.5">
                <div className="px-3.5 py-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
                  <p className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {profile?.display_name || "Mon profil"}
                  </p>
                  <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    @{profile?.username || "..."}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    navigate("/dashboard/profil");
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low flex items-center gap-2.5"
                >
                  <UserCircle2 className="w-4 h-4 text-light-primary" />
                  <span>Paramètres du profil</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    navigate("/dashboard/apparence");
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low flex items-center gap-2.5"
                >
                  <Eye className="w-4 h-4 text-light-on-surface-variant" />
                  <span>Apparence &amp; Design</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    navigate("/dashboard/parametres");
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low flex items-center gap-2.5"
                >
                  <Settings className="w-4 h-4 text-light-on-surface-variant" />
                  <span>Paramètres du compte</span>
                </button>

                <div className="my-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant" />

                <button
                  type="button"
                  onClick={async () => {
                    setProfileMenuOpen(false);
                    await signOut();
                    navigate("/");
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium text-rose-accent hover:bg-rose-soft/50 flex items-center gap-2.5"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Déconnexion</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
