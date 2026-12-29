import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  UserCircle2,
  LayoutGrid,
  Link2,
  Palette,
  LayoutTemplate,
  ShoppingBag,
  Wallet,
  BarChart3,
  Plug,
  Crown,
  Settings,
  Check,
  FileText,
  Layers,
  Plus,
  Store,
  ExternalLink,
  X,
  ShieldCheck,
  Activity,
  Users,
  Zap,
  HelpCircle,
  MessageSquare,
  Menu,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { Tables } from "@/lib/types";
import { firestoreDB as supabase } from "@/lib/db";
import { useToast } from "@/hooks/use-toast";
import { useAdmin } from "@/hooks/useAdmin";

type Profile = Tables<"profiles">;

const menuCategories = [
  {
    title: "Mon Portfolio",
    items: [
      { to: "/dashboard", label: "Tableau de bord", icon: Home },
      { to: "/dashboard/profil", label: "Paramètres du profil", icon: UserCircle2 },
      { to: "/dashboard/page", label: "Blocs & Contenu", icon: LayoutGrid },
      { to: "/dashboard/liens", label: "Mes Liens", icon: Link2 },
      { to: "/dashboard/apparence", label: "Apparence", icon: Palette },
      { to: "/dashboard/modeles", label: "Modèles", icon: LayoutTemplate },
    ],
  },
  {
    title: "Vendre & Audience",
    items: [
      { to: "/dashboard/boutique", label: "Ma Boutique", icon: Store },
      { to: "/dashboard/portefeuille", label: "Portefeuille", icon: Wallet },
      { to: "/dashboard/analytics", label: "Statistiques", icon: BarChart3 },
    ],
  },
  {
    title: "Compte & Outils",
    items: [
      { to: "/dashboard/abonnement", label: "Abonnement", icon: Crown },
      { to: "/dashboard/parametres", label: "Compte", icon: Settings },
      { to: "/dashboard/aide", label: "Aide", icon: HelpCircle },
      { to: "/dashboard/support", label: "Support", icon: MessageSquare },
      { to: "/dashboard/integrations", label: "Intégrations", icon: Plug },
      { to: "/dashboard/heatmap", label: "Heatmap", icon: Activity },
      { to: "/dashboard/equipe", label: "Équipe", icon: Users },
      { to: "/dashboard/api", label: "API", icon: Zap },
    ],
  },
];

interface Props {
  profiles: Profile[];
  activeProfile: Profile | null;
  onSwitchProfile: (profile: Profile) => void;
  onProfileCreated: (profile: Profile) => void;
}

export function MobileBottomNav({
  profiles,
  activeProfile,
  onSwitchProfile,
  onProfileCreated,
}: Props) {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAdmin } = useAdmin();
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [showMenuDrawer, setShowMenuDrawer] = useState(false);
  const [creating, setCreating] = useState(false);
  const [avatarErr, setAvatarErr] = useState(false);
  const { toast } = useToast();
  const currentPlan = activeProfile?.plan || "free";
  const isPaid = currentPlan !== "free";
  const limit = currentPlan === "starter" ? 3 : isPaid ? 999 : 1;
  const canCreate = profiles.length < limit;

  const createPage = async () => {
    if (!isPaid) {
      setShowSwitcher(false);
      navigate("/dashboard/abonnement");
      return;
    }
    if (!canCreate) {
      toast({
        title: `Limite de ${limit} pages atteinte`,
        variant: "destructive",
      });
      return;
    }
    setCreating(true);
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    if (!authUser) {
      setCreating(false);
      return;
    }
    const base = `${activeProfile?.username || "page"}-${profiles.length + 1}`
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "");
    let username = base.length >= 3 ? base : `page-${Date.now().toString(36)}`;
    for (let i = 2; i < 50; i += 1) {
      const { data } = await supabase
        .from("profiles")
        .select("id")
        .eq("username", username)
        .maybeSingle();
      if (!data) break;
      username = `${base}-${i}`;
    }
    const { data, error } = await supabase
      .from("profiles")
      .insert({
        user_id: authUser.id,
        display_name: `Nouvelle page ${profiles.length + 1}`,
        username,
        plan: currentPlan,
      })
      .select()
      .single();
    if (error) {
      toast({
        title: "Impossible d'ajouter la page",
        description: error.message,
        variant: "destructive",
      });
    } else if (data) {
      onProfileCreated(data);
      setShowSwitcher(false);
      navigate("/dashboard/profil");
      toast({ title: "Nouvelle page créée", description: `/${username}` });
    }
    setCreating(false);
  };

  const studioActive =
    location.pathname.startsWith("/dashboard/page") ||
    location.pathname.startsWith("/dashboard/liens") ||
    location.pathname.startsWith("/dashboard/apparence") ||
    location.pathname.startsWith("/dashboard/modeles");
  const profileActive = location.pathname.startsWith("/dashboard/profil");
  const shopActive =
    location.pathname.startsWith("/dashboard/boutique") ||
    location.pathname.startsWith("/dashboard/portefeuille");

  return (
    <>
      {/* Structured Mobile Menu Sheet */}
      <AnimatePresence>
        {showMenuDrawer && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="md:hidden fixed inset-0 z-[55] bg-obsidian/50 backdrop-blur-xs"
              onClick={() => setShowMenuDrawer(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 60 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 60 }}
              transition={{ duration: 0.22 }}
              className="md:hidden fixed bottom-[calc(4.15rem+env(safe-area-inset-bottom))] left-3 right-3 z-[56] rounded-xl border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl overflow-hidden bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-4 space-y-3 max-h-[75vh] flex flex-col"
            >
              <div className="flex items-center justify-between px-1 shrink-0">
                <div>
                  <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                    Menu du Studio
                  </p>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Accès rapide à toutes les sections
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMenuDrawer(false)}
                  className="w-8 h-8 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Create Row */}
              <div className="grid grid-cols-2 gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowMenuDrawer(false);
                    navigate("/dashboard/page?add=1");
                  }}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-light-primary text-light-on-primary text-xs font-medium"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Ajouter un bloc</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMenuDrawer(false);
                    navigate("/dashboard/boutique");
                  }}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface text-xs font-medium"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Nouveau produit</span>
                </button>
              </div>

              {activeProfile?.username && (
                <a
                  href={`/u/${activeProfile.username}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setShowMenuDrawer(false)}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shrink-0"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {activeProfile.avatar_url && !avatarErr ? (
                      <img
                        src={activeProfile.avatar_url}
                        alt=""
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarErr(true)}
                        className="w-8 h-8 rounded-md object-cover border border-white/25"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-md bg-white/20 flex items-center justify-center text-xs font-semibold text-white">
                        {(activeProfile.display_name || activeProfile.username || "U")[0].toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">
                        Ouvrir mon portfolio public
                      </p>
                      <p className="font-mono text-[11px] text-obsidian-muted truncate">
                        /u/{activeProfile.username}
                      </p>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </a>
              )}

              <div className="overflow-y-auto space-y-4 pr-1 flex-1">
                {menuCategories.map((cat) => (
                  <div key={cat.title} className="space-y-1.5">
                    <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant px-1">
                      {cat.title}
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {cat.items.map((item) => {
                        const active =
                          item.to === "/dashboard"
                            ? location.pathname === "/dashboard"
                            : location.pathname.startsWith(item.to);
                        return (
                          <button
                            type="button"
                            key={item.to}
                            onClick={() => {
                              setShowMenuDrawer(false);
                              navigate(item.to);
                            }}
                            className={`flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-lg border text-center transition-colors ${
                              active
                                ? "border-light-primary bg-cobalt-soft/60 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary"
                                : "border-light-outline-variant/60 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface"
                            }`}
                          >
                            <item.icon className="w-4 h-4" />
                            <span className="text-[11px] font-medium leading-tight line-clamp-2">
                              {item.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowMenuDrawer(false);
                      navigate("/dashboard/admin");
                    }}
                    className="w-full flex items-center justify-center gap-2 p-2.5 rounded-lg border border-rose-accent/30 bg-rose-soft text-rose-accent text-xs font-medium"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Espace Administration</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowMenuDrawer(false);
                  setShowSwitcher(true);
                }}
                className="w-full py-2 px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-xs font-medium text-light-on-surface dark:text-dark-on-surface flex items-center justify-between shrink-0"
              >
                <span className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                  Changer ou créer une page
                </span>
                <span className="font-mono text-[11px] text-light-primary">
                  {profiles.length}
                </span>
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Page Switcher Overlay */}
      <AnimatePresence>
        {showSwitcher && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="md:hidden fixed inset-0 z-[55] bg-obsidian/50 backdrop-blur-xs"
              onClick={() => setShowSwitcher(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 60 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 60 }}
              className="md:hidden fixed bottom-[calc(4.15rem+env(safe-area-inset-bottom))] left-3 right-3 z-[56] rounded-xl border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl overflow-hidden bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest"
            >
              <div className="px-4 py-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                    Mes pages
                  </p>
                  <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {profiles.length} page{profiles.length > 1 ? "s" : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSwitcher(false)}
                  className="p-1.5 rounded-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low text-light-on-surface-variant"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="py-1.5 max-h-48 overflow-y-auto">
                {profiles.map((p) => (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => {
                      onSwitchProfile(p);
                      setShowSwitcher(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                      p.id === activeProfile?.id
                        ? "bg-cobalt-soft/50 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary"
                        : "text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low"
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4 text-light-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">
                        {p.display_name || p.username || "Sans nom"}
                      </p>
                      {p.username && (
                        <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          /{p.username}
                        </p>
                      )}
                    </div>
                    {p.id === activeProfile?.id && (
                      <Check className="w-4 h-4 text-light-primary shrink-0" />
                    )}
                  </button>
                ))}
              </div>
              <div className="p-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
                {isPaid ? (
                  <button
                    type="button"
                    onClick={createPage}
                    disabled={creating || !canCreate}
                    className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium text-light-primary border border-dashed border-light-primary/40 hover:bg-cobalt-soft/40"
                  >
                    <Plus className="w-4 h-4" />
                    {canCreate ? "Ajouter une page" : `Limite ${limit} pages atteinte`}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setShowSwitcher(false);
                      navigate("/dashboard/abonnement");
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium bg-light-primary text-light-on-primary"
                  >
                    <Plus className="w-4 h-4" /> Débloquer le mode multipage
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Clean 5-Item Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigation principale"
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 safe-area-inset-bottom bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-lowest/95 backdrop-blur-md border-t border-light-outline-variant/80 dark:border-dark-outline-variant px-2 py-1.5"
      >
        <div className="grid grid-cols-5 items-center">
          <NavLink
            to="/dashboard"
            end
            onClick={() => {
              setShowMenuDrawer(false);
              setShowSwitcher(false);
            }}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium transition-colors ${
                isActive
                  ? "text-light-primary dark:text-dark-primary"
                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
              }`
            }
          >
            <Home className="w-[18px] h-[18px]" />
            <span>Accueil</span>
          </NavLink>

          <NavLink
            to="/dashboard/profil"
            onClick={() => {
              setShowMenuDrawer(false);
              setShowSwitcher(false);
            }}
            className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium transition-colors ${
              profileActive
                ? "text-light-primary dark:text-dark-primary"
                : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
            }`}
          >
            <UserCircle2 className="w-[18px] h-[18px]" />
            <span>Profil</span>
          </NavLink>

          <NavLink
            to="/dashboard/page"
            onClick={() => {
              setShowMenuDrawer(false);
              setShowSwitcher(false);
            }}
            className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium transition-colors ${
              studioActive
                ? "text-light-primary dark:text-dark-primary"
                : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
            }`}
          >
            <LayoutGrid className="w-[18px] h-[18px]" />
            <span>Page</span>
          </NavLink>

          <NavLink
            to="/dashboard/boutique"
            onClick={() => {
              setShowMenuDrawer(false);
              setShowSwitcher(false);
            }}
            className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium transition-colors ${
              shopActive
                ? "text-light-primary dark:text-dark-primary"
                : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
            }`}
          >
            <Store className="w-[18px] h-[18px]" />
            <span>Boutique</span>
          </NavLink>

          <button
            type="button"
            aria-label="Ouvrir le menu complet"
            onClick={() => {
              setShowSwitcher(false);
              setShowMenuDrawer(!showMenuDrawer);
            }}
            className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium transition-colors ${
              showMenuDrawer
                ? "text-light-primary dark:text-dark-primary"
                : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
            }`}
          >
            {showMenuDrawer ? (
              <X className="w-[18px] h-[18px]" />
            ) : (
              <Menu className="w-[18px] h-[18px]" />
            )}
            <span>Menu</span>
          </button>
        </div>
      </nav>
    </>
  );
}
