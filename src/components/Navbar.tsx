import { Menu, X, LogOut, ArrowRight, Presentation } from "lucide-react";
import { PWAInstallButton } from "@/components/PWAInstallButton";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AuthModal from "@/components/AuthModal";
import PresentationViewerModal from "@/components/PresentationViewerModal";
import { useAuth } from "@/hooks/useAuth";
import { signOut } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { AvyLinkLogo } from "@/components/AvyLinkLogo";

const navLinks = [
  { label: "Fonctionnalités", href: "#features" },
  { label: "Modèles", href: "#demo" },
  { label: "Tarifs", href: "#pricing" },
  { label: "Avis", href: "#reviews" },
];

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const [authModal, setAuthModal] = useState<"login" | "signup" | null>(null);
  const [showPresentation, setShowPresentation] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, waitForAuth } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleSignOut = async () => {
    await signOut();
    toast({ title: "À bientôt !", description: "Vous êtes déconnecté." });
    navigate("/");
  };

  const handleAuthSuccess = async () => {
    const authedUser = await waitForAuth();
    if (authedUser) {
      navigate("/dashboard");
    }
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 px-gutter-lg lg:px-gutter-xl py-gutter-md transition-colors duration-state-change border-b ${
          scrolled
            ? "bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md border-light-outline-variant/80 dark:border-dark-outline-variant"
            : "bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-sm border-light-outline-variant/50 dark:border-dark-outline-variant/50"
        }`}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-gutter-lg">
          {/* Brand */}
          <a href="#top" className="flex items-center gap-gutter-sm shrink-0">
            <AvyLinkLogo size="md" showText />
          </a>

          {/* Desktop Nav */}
          <nav aria-label="Navigation du site" className="hidden md:flex items-center gap-gutter-xl">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => setShowPresentation(true)}
              className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary dark:text-dark-primary hover:opacity-80 transition-opacity"
            >
              <Presentation className="w-4 h-4" />
              Présentation
            </button>
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-gutter-sm shrink-0">
            <PWAInstallButton variant="outline" size="sm" />
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className="inline-flex items-center px-gutter-lg py-gutter-sm rounded-full bg-obsidian dark:bg-dark-primary text-on-obsidian dark:text-dark-on-primary font-label text-label-lg transition-colors duration-state-change"
                >
                  Mon Studio
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-rose-accent font-label text-label-sm transition-colors duration-state-change"
                >
                  <LogOut className="w-4 h-4" />
                  Déconnexion
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setAuthModal("login")}
                  className="inline-flex items-center px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:border-light-primary transition-colors duration-state-change"
                >
                  Connexion
                </button>
                <button
                  type="button"
                  onClick={() => setAuthModal("signup")}
                  className="inline-flex items-center gap-gutter-xs px-gutter-xl py-gutter-sm rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary font-label text-label-lg transition-colors duration-state-change"
                >
                  <span>Créer ma page</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            aria-label="Menu"
            onClick={() => setOpen(!open)}
            className="md:hidden w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Dropdown */}
        {open && (
          <div className="md:hidden mt-3 pt-3 pb-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant space-y-2">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="block px-3 py-2 rounded-lg font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low hover:text-light-on-surface"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setShowPresentation(true);
              }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg font-label text-label-lg text-light-primary dark:text-dark-primary hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low text-left"
            >
              <Presentation className="w-4 h-4" />
              Voir la présentation
            </button>
            <div className="pt-2 flex flex-col gap-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant">
              <PWAInstallButton variant="banner" />
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      navigate("/dashboard");
                    }}
                    className="w-full py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg"
                  >
                    Mon Studio
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full py-2.5 rounded-full border border-light-outline-variant text-light-on-surface font-label text-label-lg flex items-center justify-center gap-2"
                  >
                    <LogOut className="w-4 h-4" /> Déconnexion
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthModal("login");
                      setOpen(false);
                    }}
                    className="w-full py-2.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-label-lg"
                  >
                    Connexion
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthModal("signup");
                      setOpen(false);
                    }}
                    className="w-full py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg"
                  >
                    Créer ma page gratuitement
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {authModal && (
        <AuthModal
          defaultMode={authModal}
          onClose={() => setAuthModal(null)}
          onSuccess={handleAuthSuccess}
        />
      )}

      <PresentationViewerModal
        open={showPresentation}
        onClose={() => setShowPresentation(false)}
      />
    </>
  );
};

export default Navbar;
