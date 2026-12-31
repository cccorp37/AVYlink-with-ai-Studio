import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  History,
  Loader2,
  Plus,
  Presentation,
  Printer,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { firestoreDB as supabase } from "@/lib/db";
import {
  buildUpdatedDocumentation,
  DEFAULT_CHANGELOG,
  generateDocumentationMarkdown,
  getLiveAppSnapshot,
  type ChangelogEntry,
} from "@/data/appDocumentation";
import PresentationViewerModal, {
  AVYLINK_FULL_DOC_PDF_URL,
  AVYLINK_PRESENTATION_PDF_URL,
} from "@/components/PresentationViewerModal";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";

interface DocMetaRecord {
  customNote?: string;
  customChangelog?: ChangelogEntry[];
  lastSyncedAt?: string;
  lastSignature?: string;
}

const DOC_SETTINGS_DOC_ID = "avylink_documentation";

export default function AdminDocumentation() {
  const { toast } = useToast();
  const snapshot = useMemo(() => getLiveAppSnapshot(), []);
  const sections = useMemo(() => buildUpdatedDocumentation(), []);

  const [search, setSearch] = useState("");
  const [activeSectionId, setActiveSectionId] = useState<string>(sections[0]?.id || "");
  const [showPresentation, setShowPresentation] = useState(false);

  // Live Firestore platform stats
  const [liveCounts, setLiveCounts] = useState<{
    profiles: number;
    blocks: number;
    storeItems: number;
    orders: number;
  } | null>(null);

  // Admin persisted notes & changelog additions
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [savingMeta, setSavingMeta] = useState(false);
  const [customNote, setCustomNote] = useState("");
  const [customChangelog, setCustomChangelog] = useState<ChangelogEntry[]>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [autoSyncedNotice, setAutoSyncedNotice] = useState(false);

  // New changelog entry form
  const [showAddEntry, setShowAddEntry] = useState(false);
  const [newVersion, setNewVersion] = useState("2.5.1");
  const [newTitle, setNewTitle] = useState("");
  const [newDetails, setNewDetails] = useState("");

  const combinedChangelog = useMemo(
    () => [...customChangelog, ...DEFAULT_CHANGELOG],
    [customChangelog],
  );

  useEffect(() => {
    const loadLiveCounts = async () => {
      try {
        const [p, b, s, o] = await Promise.all([
          supabase.from("profiles").select("id"),
          supabase.from("page_blocks").select("id"),
          supabase.from("store_items").select("id"),
          supabase.from("orders").select("id"),
        ]);
        setLiveCounts({
          profiles: p.data?.length || 0,
          blocks: b.data?.length || 0,
          storeItems: s.data?.length || 0,
          orders: o.data?.length || 0,
        });
      } catch {
        setLiveCounts(null);
      }
    };

    const loadDocMeta = async () => {
      setLoadingMeta(true);
      try {
        const ref = doc(db, "app_settings", DOC_SETTINGS_DOC_ID);
        const snap = await getDoc(ref);
        const data = (snap.exists() ? snap.data() : {}) as DocMetaRecord;
        setCustomNote(data.customNote || "");
        setCustomChangelog(
          Array.isArray(data.customChangelog) ? data.customChangelog : [],
        );
        setLastSyncedAt(data.lastSyncedAt || null);

        // Auto-detect changes in app structure (templates, palettes, blocks, fees)
        // and update Firestore documentation metadata timestamp automatically.
        if (data.lastSignature !== snapshot.docSignature) {
          const nowIso = new Date().toISOString();
          await setDoc(
            ref,
            {
              ...data,
              lastSignature: snapshot.docSignature,
              lastSyncedAt: nowIso,
            },
            { merge: true },
          );
          setLastSyncedAt(nowIso);
          setAutoSyncedNotice(true);
        }
      } catch (err) {
        console.warn("Documentation metadata load warning:", err);
      } finally {
        setLoadingMeta(false);
      }
    };

    void loadLiveCounts();
    void loadDocMeta();
  }, [snapshot.docSignature]);

  const filteredSections = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter((sec) => {
      if (sec.title.toLowerCase().includes(q)) return true;
      if (sec.summary.toLowerCase().includes(q)) return true;
      return sec.blocks.some(
        (b) =>
          (b.heading || "").toLowerCase().includes(q) ||
          (b.paragraphs || []).some((p) => p.toLowerCase().includes(q)) ||
          (b.bullets || []).some((item) => item.toLowerCase().includes(q)),
      );
    });
  }, [sections, search]);

  const persistMeta = async (
    nextNote: string,
    nextEntries: ChangelogEntry[],
    successMsg: string,
  ) => {
    setSavingMeta(true);
    try {
      const nowIso = new Date().toISOString();
      await setDoc(
        doc(db, "app_settings", DOC_SETTINGS_DOC_ID),
        {
          customNote: nextNote,
          customChangelog: nextEntries,
          lastSignature: snapshot.docSignature,
          lastSyncedAt: nowIso,
        },
        { merge: true },
      );
      setLastSyncedAt(nowIso);
      toast({ title: successMsg });
    } catch (err: any) {
      toast({
        title: "Impossible d'enregistrer",
        description: err?.message || "Vérifiez votre connexion Firestore.",
        variant: "destructive",
      });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleAddChangelogEntry = async () => {
    const cleanTitle = newTitle.trim();
    const lines = newDetails
      .split("\n")
      .map((l) => l.trim().replace(/^[-•*]\s*/, ""))
      .filter(Boolean);
    if (!cleanTitle || lines.length === 0) {
      toast({
        title: "Champs requis",
        description: "Indiquez un titre et au moins une ligne de détail.",
        variant: "destructive",
      });
      return;
    }
    const entry: ChangelogEntry = {
      id: `custom_${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      version: newVersion.trim() || "2.x",
      title: cleanTitle,
      details: lines,
    };
    const nextEntries = [entry, ...customChangelog];
    setCustomChangelog(nextEntries);
    setNewTitle("");
    setNewDetails("");
    setShowAddEntry(false);
    await persistMeta(customNote, nextEntries, "Entrée ajoutée au journal");
  };

  const handleDeleteChangelogEntry = async (id: string) => {
    const nextEntries = customChangelog.filter((e) => e.id !== id);
    setCustomChangelog(nextEntries);
    await persistMeta(customNote, nextEntries, "Entrée supprimée");
  };

  const handleDownloadMarkdown = () => {
    const md = generateDocumentationMarkdown(
      sections,
      combinedChangelog,
      customNote,
    );
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `AvyLink-Documentation-${snapshot.docSignature}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: "Documentation Markdown téléchargée" });
  };

  const handlePrint = () => {
    window.print();
  };

  const scrollToSection = (id: string) => {
    setActiveSectionId(id);
    const el = document.getElementById(`doc-sec-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
                Documentation complète AvyLink
              </h1>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Actualisée et synchronisée automatiquement avec les fonctionnalités réelles de l&apos;application
                {lastSyncedAt
                  ? ` · Dernière synchro : ${new Date(lastSyncedAt).toLocaleString("fr-FR")}`
                  : ""}
              </p>
            </div>
          </div>
          {autoSyncedNotice && (
            <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-soft text-success text-xs font-medium">
              <RefreshCw className="w-3.5 h-3.5" />
              Documentation resynchronisée automatiquement (signature {snapshot.docSignature})
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={() => setShowPresentation(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest hover:border-light-primary text-xs font-medium transition-colors"
          >
            <Presentation className="w-3.5 h-3.5 text-light-primary" />
            Présentation (15 slides)
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest hover:border-light-primary text-xs font-medium transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimer / PDF
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs font-medium transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Exporter (.md)
          </button>
        </div>
      </div>

      {/* Auto-Synced Live Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Types de blocs", value: snapshot.blockTypeCount },
          { label: "Modèles actifs", value: snapshot.templateCount },
          { label: "Palettes app", value: snapshot.paletteCount },
          {
            label: "Frais dépôt / retrait",
            value: `+${snapshot.depositFeePct}% / +${snapshot.withdrawalFeePct}%`,
          },
          {
            label: "Profils Firestore",
            value: liveCounts ? liveCounts.profiles : "—",
          },
          {
            label: "Blocs & Articles",
            value: liveCounts
              ? `${liveCounts.blocks} / ${liveCounts.storeItems}`
              : "—",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-3.5"
          >
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {stat.label}
            </p>
            <p className="font-headline text-lg font-bold text-light-primary dark:text-dark-primary mt-0.5 tabular-nums">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Attached Original PDF Archives */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 print:hidden">
        <a
          href={AVYLINK_FULL_DOC_PDF_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-xl p-4 border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest hover:border-light-primary flex items-center justify-between gap-3 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                Documentation originale (PDF 21 pages)
              </p>
              <p className="text-xs text-light-on-surface-variant truncate">
                Archive importée avant actualisation complète
              </p>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-light-on-surface-variant shrink-0" />
        </a>

        <a
          href={AVYLINK_PRESENTATION_PDF_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-xl p-4 border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest hover:border-light-primary flex items-center justify-between gap-3 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0">
              <Presentation className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                Présentation officielle (PDF 15 slides)
              </p>
              <p className="text-xs text-light-on-surface-variant truncate">
                Également accessible sur la landing et dans Paramètres
              </p>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-light-on-surface-variant shrink-0" />
        </a>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar Table of Contents */}
        <aside className="lg:col-span-4 space-y-3 print:hidden">
          <div className="lg:sticky lg:top-20 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher dans la doc..."
                className="pl-9 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest"
              />
            </div>

            <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-2 max-h-[60vh] overflow-y-auto space-y-0.5">
              <p className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-light-on-surface-variant">
                Sommaire ({filteredSections.length})
              </p>
              {filteredSections.map((sec) => {
                const active = activeSectionId === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? "bg-cobalt-soft text-light-primary font-semibold"
                        : "text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface"
                    }`}
                  >
                    <span className="truncate">
                      {sec.number}. {sec.title}
                    </span>
                    {sec.badge && (
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${
                          sec.badge === "Nouveau"
                            ? "bg-success-soft text-success"
                            : "bg-light-primary/10 text-light-primary"
                        }`}
                      >
                        {sec.badge}
                      </span>
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => scrollToSection("changelog")}
                className="w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center gap-1.5 text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface"
              >
                <History className="w-3.5 h-3.5 shrink-0" />
                Journal des mises à jour
              </button>
            </div>
          </div>
        </aside>

        {/* Documentation Sections */}
        <div className="lg:col-span-8 space-y-4">
          {filteredSections.map((sec) => (
            <article
              key={sec.id}
              id={`doc-sec-${sec.id}`}
              className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-3 scroll-mt-20"
            >
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-light-outline-variant/50 pb-2.5">
                <div>
                  <h2 className="font-headline text-base sm:text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                    {sec.number}. {sec.title}
                  </h2>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                    {sec.summary}
                  </p>
                </div>
                {sec.badge && (
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${
                      sec.badge === "Nouveau"
                        ? "bg-success-soft text-success"
                        : "bg-cobalt-soft text-light-primary"
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    {sec.badge}
                  </span>
                )}
              </div>

              {sec.blocks.map((blk, bIdx) => (
                <div key={bIdx} className="space-y-2">
                  {blk.heading && (
                    <h3 className="text-xs sm:text-sm font-semibold text-light-primary dark:text-dark-primary pt-1">
                      {blk.heading}
                    </h3>
                  )}
                  {blk.paragraphs?.map((p, pIdx) => (
                    <p
                      key={pIdx}
                      className="text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed"
                    >
                      {p}
                    </p>
                  ))}
                  {blk.bullets && (
                    <ul className="space-y-1.5 pl-4 list-disc text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {blk.bullets.map((item, iIdx) => (
                        <li key={iIdx} className="leading-relaxed">
                          <span className="text-light-on-surface dark:text-dark-on-surface">
                            {item}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </article>
          ))}

          {/* Admin Editable Notes */}
          <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-3 print:hidden">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                  Notes internes administrateur
                </h2>
                <p className="text-xs text-light-on-surface-variant">
                  Enregistrées dans Firestore et incluses lors de l&apos;export Markdown
                </p>
              </div>
              {loadingMeta && <Loader2 className="w-4 h-4 animate-spin text-light-primary" />}
            </div>
            <textarea
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              rows={4}
              placeholder="Ajoutez vos consignes internes, procédures de déploiement, prochaines évolutions..."
              className="w-full rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-light-primary/40"
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={savingMeta}
                onClick={() =>
                  persistMeta(
                    customNote,
                    customChangelog,
                    "Notes enregistrées dans Firestore",
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs font-medium disabled:opacity-60 transition-colors"
              >
                {savingMeta ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                Enregistrer les notes
              </button>
            </div>
          </section>

          {/* Changelog */}
          <section
            id="doc-sec-changelog"
            className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-4 scroll-mt-20"
          >
            <div className="flex items-center justify-between gap-2 border-b border-light-outline-variant/50 pb-2.5">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-light-primary" />
                <h2 className="font-headline text-base sm:text-lg font-bold">
                  Journal des modifications (Changelog)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAddEntry((v) => !v)}
                className="print:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cobalt-soft text-light-primary text-xs font-medium hover:opacity-90 transition-opacity"
              >
                <Plus className="w-3.5 h-3.5" />
                Ajouter une mise à jour
              </button>
            </div>

            {showAddEntry && (
              <div className="print:hidden p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant/70 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <Input
                    value={newVersion}
                    onChange={(e) => setNewVersion(e.target.value)}
                    placeholder="Version (ex: 2.5.1)"
                    className="rounded-lg text-xs"
                  />
                  <Input
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Titre de la mise à jour"
                    className="sm:col-span-2 rounded-lg text-xs"
                  />
                </div>
                <textarea
                  value={newDetails}
                  onChange={(e) => setNewDetails(e.target.value)}
                  rows={3}
                  placeholder="Une modification par ligne..."
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-light-primary/40"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddEntry(false)}
                    className="px-3 py-1.5 rounded-lg border border-light-outline-variant text-xs font-medium"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    disabled={savingMeta}
                    onClick={handleAddChangelogEntry}
                    className="px-3.5 py-1.5 rounded-lg bg-light-primary text-light-on-primary text-xs font-medium disabled:opacity-60"
                  >
                    Publier dans le journal
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {combinedChangelog.map((entry) => {
                const isCustom = entry.id.startsWith("custom_");
                return (
                  <div
                    key={entry.id}
                    className="relative pl-4 border-l-2 border-light-primary/40 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-cobalt-soft text-light-primary">
                            v{entry.version}
                          </span>
                          <span className="font-mono text-[11px] text-light-on-surface-variant">
                            {entry.date}
                          </span>
                          {isCustom && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-soft text-on-amber-accent font-medium">
                              Admin
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface mt-1">
                          {entry.title}
                        </h3>
                      </div>
                      {isCustom && (
                        <button
                          type="button"
                          onClick={() => handleDeleteChangelogEntry(entry.id)}
                          aria-label="Supprimer cette entrée"
                          className="print:hidden p-1.5 rounded-lg text-light-on-surface-variant hover:text-light-error hover:bg-rose-soft/50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {entry.details.map((d, idx) => (
                        <li key={idx}>{d}</li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      <PresentationViewerModal
        open={showPresentation}
        onClose={() => setShowPresentation(false)}
      />
    </div>
  );
}
