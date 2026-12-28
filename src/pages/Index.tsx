import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { isFirebaseEmailLink } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Features from "@/components/Features";
import ProfileDemo from "@/components/ProfileDemo";
import Pricing from "@/components/Pricing";
import Reviews from "@/components/Reviews";
import CTA from "@/components/CTA";
import Footer from "@/components/Footer";

const Index = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (typeof window !== "undefined" && isFirebaseEmailLink(window.location.href)) {
      navigate(`/auth/email-link${window.location.search}`, { replace: true });
      return;
    }
    if (!loading && user) {
      navigate("/dashboard", { replace: true });
    }
  }, [user, loading, navigate]);

  if (loading) return null;

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased">
      <Navbar />
      <main id="top" className="flex-1 flex flex-col">
        <Hero />
        <Features />
        <ProfileDemo />
        <Pricing />
        <Reviews />
        <CTA />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
