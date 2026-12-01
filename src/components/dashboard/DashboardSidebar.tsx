import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  UserCircle2,
  LayoutGrid,
  Link2,
  Palette,
  BarChart3,
  Settings,
  LogOut,
  Eye,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Shield,
  LayoutTemplate,
  Plug,
  MessageSquare,
  Users,
  Zap,
  Activity,
  FileCode,
  Wallet,
  ShoppingBag,
  Crown,
  HelpCircle,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import { signOut } from "@/lib/auth";
import { useState } from "react";
import type { Tables } from "@/lib/types";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { PageSwitcher } from "./PageSwitcher";
import { useLanguage } from "@/hooks/useLanguage";

type Profile = Tables<"profiles"> & { is_verified?: boolean | null };

interface NavItem {
  to: string;
  key: string;
  fallback: string;
  icon: typeof Home;
  end?: boolean;
}

const primaryNavGroups: { title: string; items: NavItem[] }[] = [
  {
    title: "Essentiels",
    items: [
      { to: "/dashboard", key: "overview", fallback: "Tableau de bord", icon: Home, end: true },
      { to: "/dashboard/profil", key: "profile_settings", fallback: "Paramètres du profil", icon: UserCircle2 },
      { to: "/dashboard/page", key: "my_page", fallback: "Blocs & Contenu", icon: LayoutGrid },
      { to: "/dashboard/liens", key: "links", fallback: "Mes Liens", icon: Link2 },
      { to: "/dashboard/apparence", key: "appearance", fallback: "Apparence & Style", icon: Palette },
      { to: "/dashboard/modeles", key: "templates", fallback: "Modèles", icon: LayoutTemplate },
    ],
  },
  {
    title: "Vendre & Encaisser",
    items: [
      { to: "/dashboard/boutique", key: "shop", fallback: "Ma Boutique", icon: ShoppingBag },
      { to: "/dashboard/portefeuille", key: "wallet", fallback: "Portefeuille", icon: Wallet },
    ],
  },
  {
    title: "Audience & Compte",
    items: [
      { to: "/dashboard/analytics", key: "analytics", fallback: "Statistiques", icon: BarChart3 },
      { to: "/dashboard/abonnement", key: "subscription", fallback: "Abonnement", icon: Crown },
      { to: "/dashboard/parametres", key: "settings", fallback: "Paramètres du compte", icon: Settings },
    ],
  },
];

const advancedNavItems: NavItem[] = [
  { to: "/dashboard/heatmap", key: "heatmap", fallback: "Heatmap & A/B", icon: Activity },
  { to: "/dashboard/integrations", key: "integrations", fallback: "Intégrations", icon: Plug },
  { to: "/dashboard/equipe", key: "team", fallback: "Équipe", icon: Users },
  { to: "/dashboard/api", key: "api", fallback: "API & Webhooks", icon: Zap },
];

const adminItems = [
  { to: "/dashboard/admin", label: "Vue d'ensemble", icon: Shield, end: true },
  { to: "/dashboard/admin/users", label: "Utilisateurs", icon: Users },
  { to: "/dashboard/admin/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/dashboard/admin/notifications", label: "Notifications", icon: MessageSquare },
  { to: "/dashboard/admin/maintenance", label: "Maintenance", icon: Settings },
  { to: "/dashboard/admin/tickets", label: "Tickets", icon: MessageSquare },
  { to: "/dashboard/admin/source-code", label: "Code Source", icon: FileCode },
];

interface Props {
  profile: Profile | null;
  profiles: Profile[];
  onSwitchProfile: (p: Profile) => void;
  onProfileCreated: (p: Profile) => void;
  onProfileDeleted: (id: string) => void;
}

export function DashboardSidebar({
  profile,
  profiles,
  onSwitchProfile,
  onProfileCreated,
  onProfileDeleted,
}: Props) {
  const { user } = useAuth();
  const { isAdmin } = useAdmin();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const isAdvancedRoute = advancedNavItems.some((item) =>
    location.pathname.startsWith(item.to),
  );
  const [advancedOpen, setAdvancedOpen] = useState(isAdvancedRoute);
  const { t } = useLanguage();

  const profileUrl = profile?.username
    ? `${window.location.origin}/u/${profile.username}`
    : null;

  const isPremium = profile?.plan && profile.plan !== "free";

  return (
    <aside
      className={`hidden md:flex flex-col bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-r border-light-outline-variant/80 dark:border-dark-outline-variant transition-all duration-200 relative flex-shrink-0 ${
        collapsed ? "w-[74px]" : "w-64"
      }`}
    >
      {/* Collapse Toggle */}
      <button
        type="button"
        onClick={() => setCollapsed(!collapsed)}
        aria-label={collapsed ? "Déplier la barre latérale" : "Réduire la barre latérale"}
        className="absolute -right-3 top-6 w-6 h-6 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm flex items-center justify-center z-10 hover:border-light-primary transition-colors duration-state-change"
      >
        {collapsed ? (
          <ChevronRight className="w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
        ) : (
          <ChevronLeft className="w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
        )}
      </button>

      {/* Brand */}
      <div
        className={`flex items-center gap-2.5 px-5 pt-5 pb-3 flex-shrink-0 ${
          collapsed ? "justify-center px-2" : ""
        }`}
      >
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="w-8 h-8 rounded-lg bg-obsidian dark:bg-dark-primary text-on-obsidian dark:text-dark-on-primary flex items-center justify-center font-semibold text-sm shrink-0 tracking-tight">
            A
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <span className="font-semibold text-[15px] tracking-tight text-light-on-surface dark:text-dark-on-surface block leading-none">
                AvyLink
              </span>
              <span className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider">
                Studio
              </span>
            </div>
          )}
        </button>
      </div>

      {/* Page Switcher */}
      <div className="flex-shrink-0 pb-2">
        <PageSwitcher
          profiles={profiles}
          activeProfile={profile}
          onSwitch={onSwitchProfile}
          onCreated={onProfileCreated}
          onDeleted={onProfileDeleted}
          collapsed={collapsed}
        />
      </div>

      {/* Grouped Navigation */}
      <nav aria-label="Navigation principale" className="flex-1 overflow-y-auto px-3 py-2 space-y-5">
        {primaryNavGroups.map((group) => (
          <div key={group.title} className="space-y-0.5">
            {!collapsed && (
              <span className="block px-3 pb-1.5 font-mono text-[10px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider">
                {group.title}
              </span>
            )}
            {group.items.map((item) => {
              const label = t(item.key) || item.fallback;
              const isActive = item.end
                ? location.pathname === item.to
                : location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  title={collapsed ? label : undefined}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors duration-state-change ${
                    collapsed ? "justify-center px-0" : ""
                  } ${
                    isActive
                      ? "bg-cobalt-soft/75 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-semibold"
                      : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low hover:text-light-on-surface dark:hover:text-dark-on-surface"
                  }`}
                >
                  <item.icon className="w-[17px] h-[17px] shrink-0" />
                  {!collapsed && <span className="truncate">{label}</span>}
                </NavLink>
              );
            })}
          </div>
        ))}

        {/* Collapsible Advanced Tools */}
        <div className="space-y-0.5 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant">
          {!collapsed ? (
            <button
              type="button"
              onClick={() => setAdvancedOpen((v) => !v)}
              className="w-full flex items-center justify-between px-3 py-1.5 font-mono text-[10px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider hover:text-light-on-surface"
            >
              <span>Outils avancés</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  advancedOpen ? "rotate-180" : ""
                }`}
              />
            </button>
          ) : null}

          {(advancedOpen || collapsed) &&
            advancedNavItems.map((item) => {
              const label = t(item.key) || item.fallback;
              const isActive = location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={collapsed ? label : undefined}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors duration-state-change ${
                    collapsed ? "justify-center px-0" : ""
                  } ${
                    isActive
                      ? "bg-cobalt-soft/75 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-semibold"
                      : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low hover:text-light-on-surface dark:hover:text-dark-on-surface"
                  }`}
                >
                  <item.icon className="w-[17px] h-[17px] shrink-0" />
                  {!collapsed && <span className="truncate">{label}</span>}
                </NavLink>
              );
            })}
        </div>

        {/* Admin Group */}
        {isAdmin && (
          <div className="space-y-0.5 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant">
            {!collapsed && (
              <span className="block px-3 pb-1 font-mono text-[10px] font-medium text-rose-accent uppercase tracking-wider">
                Administration
              </span>
            )}
            {adminItems.map((item) => {
              const isActive = item.end
                ? location.pathname === item.to
                : location.pathname.startsWith(item.to) && item.to !== "/dashboard/admin";
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors duration-state-change ${
                    collapsed ? "justify-center px-0" : ""
                  } ${
                    isActive
                      ? "bg-rose-soft text-rose-accent font-semibold"
                      : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-rose-soft/40 dark:hover:bg-rose-accent/15 hover:text-rose-accent"
                  }`}
                >
                  <item.icon className="w-[17px] h-[17px] shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </div>
        )}
      </nav>

      {/* Bottom Utilities */}
      <div className="p-3 space-y-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant flex-shrink-0">
        {!collapsed && profileUrl && (
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2 px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface text-xs font-medium flex items-center justify-center gap-1.5 hover:border-light-primary transition-colors duration-state-change"
          >
            <Eye className="w-3.5 h-3.5 text-light-primary dark:text-dark-primary" />
            <span className="truncate">Ouvrir la page publique</span>
          </a>
        )}

        {!isPremium && !collapsed && !isAdmin && (
          <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                Passer à Pro
              </span>
              <Crown className="w-3.5 h-3.5 text-light-primary dark:text-dark-primary" />
            </div>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug mb-2">
              Domaine personnalisé, thèmes avancés & boutique illimitée.
            </p>
            <button
              type="button"
              onClick={() => navigate("/dashboard/abonnement")}
              className="w-full py-1.5 rounded-md bg-obsidian dark:bg-dark-primary text-on-obsidian dark:text-dark-on-primary text-xs font-medium hover:opacity-90 transition-opacity"
            >
              Comparer les plans
            </button>
          </div>
        )}

        {!collapsed && (
          <button
            type="button"
            onClick={() => navigate("/dashboard/aide")}
            className="w-full py-1.5 px-3 rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-xs font-medium flex items-center gap-2 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low hover:text-light-on-surface transition-colors"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Guide &amp; Assistance</span>
          </button>
        )}

        {/* User row -> opens Profile Settings */}
        <div
          className={`pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/60 flex items-center gap-2 ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <button
            type="button"
            onClick={() => navigate("/dashboard/profil")}
            title="Paramètres du profil"
            className="flex items-center gap-2 flex-1 min-w-0 text-left hover:opacity-85 transition-opacity"
          >
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.display_name || "Profil"}
                className="w-8 h-8 rounded-full object-cover border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-obsidian dark:bg-dark-primary text-on-obsidian dark:text-dark-on-primary flex items-center justify-center text-xs font-semibold shrink-0">
                {(profile?.display_name || user?.email || "U")[0].toUpperCase()}
              </div>
            )}

            {!collapsed && (
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <p className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {profile?.display_name || user?.email?.split("@")[0]}
                  </p>
                  {profile?.is_verified && (
                    <VerifiedBadge style={(profile as any).verified_badge_style} size="sm" />
                  )}
                </div>
                <p className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {isAdmin
                    ? "Administrateur"
                    : profile?.plan === "free"
                      ? "Plan gratuit"
                      : `Plan ${profile?.plan || "free"}`}
                </p>
              </div>
            )}
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={async () => {
                await signOut();
                navigate("/");
              }}
              title="Déconnexion"
              className="p-1.5 rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-rose-soft hover:text-rose-accent transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
