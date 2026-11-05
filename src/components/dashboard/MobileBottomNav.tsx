import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  User,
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
  LayoutGrid,
  ExternalLink,
  X,
  ShieldCheck,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { Tables } from "@/lib/types";
import { firestoreDB as supabase } from "@/lib/db";
import { useToast } from "@/hooks/use-toast";
import { useAdmin } from "@/hooks/useAdmin";

type Profile = Tables<"profiles">;

const primaryMobileNav = [
  { to: "/dashboard", label: "Accueil", icon: LayoutDashboard, end: true },
  { to: "/dashboard/page", label: "Ma Page", icon: User },
  { to: "/dashboard/liens", label: "Liens", icon: Link2 },
  { to: "/dashboard/apparence", label: "Design", icon: Palette },
];

const allMenuSections = [
  { to: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard, color: "text-sky-500 bg-sky-500/10" },
  { to: "/dashboard/page", label: "Ma Page & Blocs", icon: User, color: "text-violet-500 bg-violet-500/10" },
  { to: "/dashboard/liens", label: "Mes Liens", icon: Link2, color: "text-blue-500 bg-blue-500/10" },
  { to: "/dashboard/apparence", label: "Apparence & Thèmes", icon: Palette, color: "text-fuchsia-500 bg-fuchsia-500/10" },
  { to: "/dashboard/modeles", label: "Modèles Pro", icon: LayoutTemplate, color: "text-amber-500 bg-amber-500/10" },
  { to: "/dashboard/boutique", label: "Ma Boutique", icon: ShoppingBag, color: "text-emerald-500 bg-emerald-500/10" },
  { to: "/dashboard/portefeuille", label: "Portefeuille", icon: Wallet, color: "text-teal-500 bg-teal-500/10" },
  { to: "/dashboard/analytics", label: "Statistiques", icon: BarChart3, color: "text-indigo-500 bg-indigo-500/10" },
  { to: "/dashboard/integrations", label: "Intégrations", icon: Plug, color: "text-cyan-500 bg-cyan-500/10" },
  { to: "/dashboard/abonnement", label: "Abonnement", icon: Crown, color: "text-amber-600 bg-amber-500/15" },
  { to: "/dashboard/parametres", label: "Paramètres", icon: Settings, color: "text-slate-500 bg-slate-500/10" },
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
      navigate("/dashboard/page");
      toast({ title: "Nouvelle page créée", description: `/${username}` });
    }
    setCreating(false);
  };

  return (
    <>
      {/* Full Navigation Drawer on Mobile */}
      <AnimatePresence>
        {showMenuDrawer && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="md:hidden fixed inset-0 z-[55] bg-black/40 backdrop-blur-xs"
              onClick={() => setShowMenuDrawer(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 80 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 80 }}
              transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
              className="md:hidden fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] left-3 right-3 z-[56] rounded-3xl border border-border/80 shadow-2xl overflow-hidden bg-card/98 backdrop-blur-2xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between px-1">
                <div>
                  <p className="font-dm font-bold text-sm text-foreground">
                    Navigation rapide
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Accède à tous tes outils AvyLink
                  </p>
                </div>
                <button
                  onClick={() => setShowMenuDrawer(false)}
                  className="p-1.5 rounded-xl bg-secondary text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {activeProfile?.username && (
                <a
                  href={`/u/${activeProfile.username}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setShowMenuDrawer(false)}
                  className="flex items-center justify-between p-3 rounded-2xl gradient-cta text-primary-foreground shadow-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {activeProfile.avatar_url ? (
                      <img
                        src={activeProfile.avatar_url}
                        alt=""
                        className="w-8 h-8 rounded-full object-cover border border-white/40"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs">
                        {(activeProfile.display_name || activeProfile.username || "U")[0].toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">
                        Voir mon portfolio public
                      </p>
                      <p className="text-[10px] opacity-85 truncate">
                        /u/{activeProfile.username}
                      </p>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 flex-shrink-0" />
                </a>
              )}

              <div className="grid grid-cols-3 gap-2 max-h-[52vh] overflow-y-auto py-1">
                {allMenuSections.map((item) => {
                  const active =
                    item.to === "/dashboard"
                      ? location.pathname === "/dashboard"
                      : location.pathname.startsWith(item.to);
                  return (
                    <button
                      key={item.to}
                      onClick={() => {
                        setShowMenuDrawer(false);
                        navigate(item.to);
                      }}
                      className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border text-center transition-all active:scale-95 ${
                        active
                          ? "border-primary bg-primary/10 text-primary shadow-xs"
                          : "border-border/50 bg-secondary/30 text-foreground hover:border-primary/30"
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center ${item.color}`}
                      >
                        <item.icon className="w-4.5 h-4.5" />
                      </div>
                      <span className="text-[11px] font-semibold leading-tight line-clamp-1">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
                {isAdmin && (
                  <button
                    onClick={() => {
                      setShowMenuDrawer(false);
                      navigate("/dashboard/admin");
                    }}
                    className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-center transition-all active:scale-95"
                  >
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-rose-500/20">
                      <ShieldCheck className="w-4.5 h-4.5" />
                    </div>
                    <span className="text-[11px] font-bold leading-tight">
                      Admin
                    </span>
                  </button>
                )}
              </div>

              <button
                onClick={() => {
                  setShowMenuDrawer(false);
                  setShowSwitcher(true);
                }}
                className="w-full py-2.5 px-3 rounded-xl border border-border/60 bg-secondary/50 text-xs font-bold text-foreground flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-primary" />
                  Changer ou créer une page
                </span>
                <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                  {profiles.length} page{profiles.length > 1 ? "s" : ""}
                </span>
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Page switcher overlay */}
      <AnimatePresence>
        {showSwitcher && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="md:hidden fixed inset-0 z-[55] bg-black/30 backdrop-blur-sm"
              onClick={() => setShowSwitcher(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 60 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 60 }}
              transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
              className="md:hidden fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] left-3 right-3 z-[56] rounded-2xl border border-border/80 shadow-2xl overflow-hidden bg-card/95 backdrop-blur-2xl"
            >
              <div className="px-4 py-3 border-b border-border/40 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    Mes pages
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {profiles.length} page{profiles.length > 1 ? "s" : ""}
                  </p>
                </div>
                <button
                  onClick={() => setShowSwitcher(false)}
                  className="p-1 rounded-lg hover:bg-secondary text-muted-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="py-1.5 max-h-48 overflow-y-auto">
                {profiles.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      onSwitchProfile(p);
                      setShowSwitcher(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                      p.id === activeProfile?.id
                        ? "bg-primary/8 text-primary"
                        : "text-foreground hover:bg-secondary/60"
                    }`}
                  >
                    <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">
                        {p.display_name || p.username || "Sans nom"}
                      </p>
                      {p.username && (
                        <p className="text-[10px] text-muted-foreground">
                          /{p.username}
                        </p>
                      )}
                    </div>
                    {p.id === activeProfile?.id && (
                      <Check className="w-4 h-4 text-primary flex-shrink-0" />
                    )}
                  </button>
                ))}
              </div>
              <div className="p-2 border-t border-border/40 bg-secondary/30">
                {isPaid ? (
                  <button
                    onClick={createPage}
                    disabled={creating || !canCreate}
                    className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold text-primary border border-dashed border-primary/40 hover:bg-primary/5"
                  >
                    <Plus className="w-3.5 h-3.5" />{" "}
                    {canCreate
                      ? "Ajouter une page"
                      : `Limite ${limit} pages atteinte`}
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setShowSwitcher(false);
                      navigate("/dashboard/abonnement");
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold gradient-cta text-primary-foreground"
                  >
                    <Plus className="w-3.5 h-3.5" /> Débloquer le mode multipage
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Modern Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 safe-area-inset-bottom bg-card/92 backdrop-blur-2xl border-t border-border/70 shadow-[0_-4px_24px_rgba(0,0,0,0.06)]">
        <div className="flex items-stretch px-1">
          {primaryMobileNav.map((item) => {
            const isActive = item.end
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => {
                  setShowMenuDrawer(false);
                  setShowSwitcher(false);
                }}
                className="flex-1 flex flex-col items-center justify-center py-2 gap-0.5 relative"
              >
                {isActive && (
                  <motion.div
                    layoutId="mobile-tab"
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[3px] rounded-b-full gradient-cta"
                    transition={{ type: "spring", bounce: 0.25, duration: 0.5 }}
                  />
                )}
                <div
                  className={`p-1 rounded-xl transition-all ${
                    isActive
                      ? "bg-primary/12 text-primary scale-105"
                      : "text-muted-foreground"
                  }`}
                >
                  <item.icon className="w-4.5 h-4.5" />
                </div>
                <span
                  className={`text-[10px] font-semibold tracking-tight transition-colors ${
                    isActive ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {item.label}
                </span>
              </NavLink>
            );
          })}

          {/* Boutique shortcut */}
          <NavLink
            to="/dashboard/boutique"
            onClick={() => {
              setShowMenuDrawer(false);
              setShowSwitcher(false);
            }}
            className="flex-1 flex flex-col items-center justify-center py-2 gap-0.5 relative"
          >
            {location.pathname.startsWith("/dashboard/boutique") && (
              <motion.div
                layoutId="mobile-tab"
                className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[3px] rounded-b-full gradient-cta"
              />
            )}
            <div
              className={`p-1 rounded-xl transition-all ${
                location.pathname.startsWith("/dashboard/boutique")
                  ? "bg-primary/12 text-primary scale-105"
                  : "text-muted-foreground"
              }`}
            >
              <ShoppingBag className="w-4.5 h-4.5" />
            </div>
            <span
              className={`text-[10px] font-semibold tracking-tight ${
                location.pathname.startsWith("/dashboard/boutique")
                  ? "text-primary"
                  : "text-muted-foreground"
              }`}
            >
              Boutique
            </span>
          </NavLink>

          {/* Full Menu button */}
          <button
            type="button"
            onClick={() => {
              setShowSwitcher(false);
              setShowMenuDrawer(!showMenuDrawer);
            }}
            className="flex-1 flex flex-col items-center justify-center py-2 gap-0.5 relative"
          >
            <div
              className={`p-1 rounded-xl transition-all ${
                showMenuDrawer
                  ? "gradient-cta text-primary-foreground shadow-xs"
                  : "text-muted-foreground"
              }`}
            >
              <LayoutGrid className="w-4.5 h-4.5" />
            </div>
            <span
              className={`text-[10px] font-semibold tracking-tight ${
                showMenuDrawer ? "text-primary font-bold" : "text-muted-foreground"
              }`}
            >
              Menu
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}
