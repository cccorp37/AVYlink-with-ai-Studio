import { useState, useEffect } from "react";
import {
  Plus,
  Trash2,
  ExternalLink,
  GripVertical,
  Loader2,
  Check,
  Link2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { firestoreDB as supabase } from "@/lib/db";
import {
  extractMetadata,
  getPlatformIcon,
  getPlatformLabel,
  getPlatformColor,
} from "@/lib/metadata";
import { useToast } from "@/hooks/use-toast";
import { StudioTabs } from "@/components/dashboard/StudioTabs";
import type { Tables } from "@/lib/types";

type Profile = Tables<"profiles">;
type ProfileLink = Tables<"profile_links">;

interface Props {
  profile: Profile | null;
}

export default function DashboardLinks({ profile }: Props) {
  const { toast } = useToast();
  const [links, setLinks] = useState<ProfileLink[]>([]);
  const [url, setUrl] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [preview, setPreview] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  useEffect(() => {
    if (!profile) return;
    supabase
      .from("profile_links")
      .select("*")
      .eq("profile_id", profile.id)
      .order("position", { ascending: true })
      .then(({ data }) => {
        setLinks(data || []);
        setLoading(false);
      });
  }, [profile]);

  const handleExtract = async () => {
    if (!url.trim()) return;
    setIsExtracting(true);
    setPreview(null);
    try {
      const meta = await extractMetadata(url.trim());
      if (meta.success) setPreview(meta as unknown as Record<string, unknown>);
      else
        toast({
          title: "Impossible d'extraire",
          description: meta.error || "URL invalide",
          variant: "destructive",
        });
    } catch {
      toast({
        title: "Erreur",
        description: "Vérifie l'URL et réessaie",
        variant: "destructive",
      });
    } finally {
      setIsExtracting(false);
    }
  };

  const handleAddLink = async () => {
    if (!preview || !profile) return;
    const meta = preview as { url: string; title: string; platform: string };
    const normalizedUrl =
      meta.url?.startsWith("http://") || meta.url?.startsWith("https://")
        ? meta.url
        : `https://${meta.url}`;
    const tempId = "link_" + Date.now();
    const newLink: ProfileLink = {
      id: tempId,
      profile_id: profile.id,
      url: normalizedUrl,
      title: meta.title || "Lien",
      icon: meta.platform || "website",
      position: links.length,
      is_active: true,
      click_count: 0,
      created_at: new Date().toISOString(),
    };

    setLinks((prev) => [...prev, newLink]);
    setUrl("");
    setPreview(null);
    toast({ title: "Lien ajouté !" });

    try {
      const { data } = await supabase
        .from("profile_links")
        .insert({
          profile_id: profile.id,
          url: normalizedUrl,
          title: meta.title || "Lien",
          icon: meta.platform || "website",
          position: links.length,
          is_active: true,
        })
        .select()
        .single();
      if (data) {
        setLinks((prev) =>
          prev.map((l) => (l.id === tempId ? (data as ProfileLink) : l)),
        );
      }
    } catch (err) {
      console.error("Error inserting profile link:", err);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    await supabase.from("profile_links").delete().eq("id", id);
    setLinks((prev) => prev.filter((l) => l.id !== id));
    setDeletingId(null);
    toast({ title: "Lien supprimé" });
  };

  const handleToggle = async (link: ProfileLink) => {
    const updated = !link.is_active;
    await supabase
      .from("profile_links")
      .update({ is_active: updated })
      .eq("id", link.id);
    setLinks((prev) =>
      prev.map((l) => (l.id === link.id ? { ...l, is_active: updated } : l)),
    );
  };

  const handleEditSave = async (id: string) => {
    await supabase
      .from("profile_links")
      .update({ title: editTitle })
      .eq("id", id);
    setLinks((prev) =>
      prev.map((l) => (l.id === id ? { ...l, title: editTitle } : l)),
    );
    setEditingId(null);
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-4xl mx-auto space-y-5">
      <StudioTabs />

      {/* Add link card */}
      <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0">
            <Plus className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Ajouter un lien intelligent
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Colle n'importe quel lien — YouTube, Spotify, Instagram, site web...
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://youtube.com/watch?v=..."
            className="flex-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant/70 dark:border-dark-outline-variant h-11"
            onKeyDown={(e) => e.key === "Enter" && handleExtract()}
          />
          <Button
            onClick={handleExtract}
            disabled={isExtracting || !url.trim()}
            className="rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary px-6 h-11 font-label text-label-lg gap-2 shrink-0"
          >
            {isExtracting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{isExtracting ? "Analyse..." : "Analyser"}</span>
          </Button>
        </div>

        {preview &&
          (() => {
            const meta = preview as {
              url: string;
              title: string;
              description: string;
              image: string;
              platform: string;
            };
            const platform = meta.platform || "website";
            const icon = getPlatformIcon(platform);
            const color = getPlatformColor(platform);
            const label = getPlatformLabel(platform);
            return (
              <div className="rounded-xl border border-light-primary/30 bg-cobalt-soft/30 dark:bg-dark-primary/10 overflow-hidden">
                {meta.image && (
                  <img
                    src={meta.image}
                    alt={meta.title}
                    className="w-full h-36 object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                )}
                <div className="p-4 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{icon}</span>
                    <span
                      className="font-mono text-mono-sm px-2.5 py-0.5 rounded-full"
                      style={{ backgroundColor: `${color}15`, color }}
                    >
                      {label}
                    </span>
                  </div>
                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface line-clamp-2">
                    {meta.title || "Sans titre"}
                  </p>
                  {meta.description && (
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                      {meta.description}
                    </p>
                  )}
                  <div className="flex gap-2 pt-1">
                    <Button
                      size="sm"
                      onClick={handleAddLink}
                      className="flex-1 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary font-label text-label-sm"
                    >
                      <Plus className="w-4 h-4 mr-1" /> Ajouter à ma page
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-full"
                      onClick={() => {
                        setPreview(null);
                        setUrl("");
                      }}
                    >
                      Annuler
                    </Button>
                  </div>
                </div>
              </div>
            );
          })()}
      </section>

      {/* Links list */}
      <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-light-primary dark:text-dark-primary" />
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Mes liens
            </h3>
          </div>
          <span className="font-mono text-mono-sm px-2.5 py-0.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {links.length}
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-light-primary dark:text-dark-primary" />
          </div>
        ) : links.length === 0 ? (
          <div className="text-center py-10 border-2 border-dashed border-light-outline-variant dark:border-dark-outline-variant rounded-xl">
            <div className="w-12 h-12 rounded-full bg-cobalt-soft text-light-primary flex items-center justify-center mx-auto mb-3">
              <Link2 className="w-6 h-6" />
            </div>
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Aucun lien pour l'instant
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Ajoute ton premier lien en collant une URL ci-dessus
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {links.map((link) => {
              const platform = link.icon || "website";
              const icon = getPlatformIcon(platform);
              const color = getPlatformColor(platform);
              const isEditing = editingId === link.id;

              return (
                <article
                  key={link.id}
                  className={`flex items-center gap-3 p-3.5 rounded-xl border transition-colors ${
                    link.is_active
                      ? "bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-light-outline-variant/80 dark:border-dark-outline-variant hover:border-light-primary"
                      : "bg-light-surface-container-low/50 dark:bg-dark-surface-container-low/40 border-light-outline-variant/40 dark:border-dark-outline-variant/40 opacity-55"
                  }`}
                >
                  <GripVertical className="w-4 h-4 text-light-on-surface-variant/40 flex-shrink-0 cursor-grab" />
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 text-lg border border-light-outline-variant/40 dark:border-dark-outline-variant/40"
                    style={{ backgroundColor: `${color}15` }}
                  >
                    {icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    {isEditing ? (
                      <div className="flex items-center gap-2">
                        <Input
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="h-8 text-xs rounded-lg"
                          onKeyDown={(e) =>
                            e.key === "Enter" && handleEditSave(link.id)
                          }
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => handleEditSave(link.id)}
                          className="p-1.5 text-light-primary rounded-lg hover:bg-cobalt-soft"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <p
                          className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate cursor-pointer hover:text-light-primary transition-colors"
                          onClick={() => {
                            setEditingId(link.id);
                            setEditTitle(link.title);
                          }}
                        >
                          {link.title}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {link.url}
                        </p>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={!!link.is_active}
                      onClick={() => handleToggle(link)}
                      className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors ${
                        link.is_active
                          ? "bg-light-primary justify-end"
                          : "bg-light-surface-container dark:bg-dark-surface-container justify-start"
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                    </button>
                    <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary min-w-[26px] text-center tabular-nums">
                      {link.click_count}
                    </span>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-full hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low text-light-on-surface-variant hover:text-light-primary transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDelete(link.id)}
                      disabled={deletingId === link.id}
                      className="p-1.5 rounded-full hover:bg-rose-soft text-light-on-surface-variant hover:text-rose-accent transition-colors"
                    >
                      {deletingId === link.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
