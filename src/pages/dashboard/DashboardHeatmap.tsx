import { useState, useEffect } from "react";
import {
  Loader2,
  Activity,
  FlaskConical,
  Play,
  Pause,
  Trophy,
  Plus,
  Flame,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { firestoreDB as supabase } from "@/lib/db";
import type { Tables } from "@/lib/types";

type Profile = Tables<"profiles">;
interface Props {
  profile: Profile | null;
}

interface ClickRow {
  id?: string;
  x_percent: number | string;
  y_percent: number | string;
}

interface AbTestRow {
  id: string;
  name: string;
  status: string;
  winner?: string | null;
  started_at?: string | null;
  variant_a_views?: number;
  variant_b_views?: number;
  variant_a_clicks?: number;
  variant_b_clicks?: number;
}

function HeatmapVisualization({ clicks }: { clicks: ClickRow[] }) {
  if (clicks.length === 0) {
    return (
      <div className="aspect-[9/16] max-w-[280px] mx-auto bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-2xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center">
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant text-center px-5 leading-relaxed">
          Pas encore de données de clics.
          <br />
          Les clics sur ta page publique apparaîtront ici.
        </p>
      </div>
    );
  }

  return (
    <div className="aspect-[9/16] max-w-[280px] mx-auto bg-obsidian rounded-2xl border-4 border-dark-surface-container relative overflow-hidden">
      <div className="absolute top-2 inset-x-0 flex justify-center">
        <div className="w-16 h-1.5 rounded-full bg-white/15" />
      </div>
      {clicks.map((click, i) => {
        const x = Number(click.x_percent);
        const y = Number(click.y_percent);
        return (
          <div
            key={click.id || i}
            className="absolute w-6 h-6 rounded-full opacity-70"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              transform: "translate(-50%, -50%)",
              background:
                "radial-gradient(circle, rgba(225,29,72,0.85), rgba(245,158,11,0.4), transparent)",
            }}
          />
        );
      })}
      <div className="absolute bottom-3 inset-x-4 flex justify-between font-mono text-[10px] text-obsidian-muted">
        <span>{clicks.length} clics</span>
        <span>Dernières 24h</span>
      </div>
    </div>
  );
}

export default function DashboardHeatmap({ profile }: Props) {
  const { toast } = useToast();
  const [clicks, setClicks] = useState<ClickRow[]>([]);
  const [abTests, setAbTests] = useState<AbTestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"heatmap" | "ab">("heatmap");
  const [newTestName, setNewTestName] = useState("");
  const [creatingTest, setCreatingTest] = useState(false);

  useEffect(() => {
    if (!profile) return;
    loadData();
  }, [profile]);

  const loadData = async () => {
    if (!profile) return;
    const [clicksRes, abRes] = await Promise.all([
      supabase
        .from("click_heatmap")
        .select("*")
        .eq("profile_id", profile.id)
        .order("clicked_at", { ascending: false })
        .limit(200),
      supabase
        .from("ab_tests")
        .select("*")
        .eq("profile_id", profile.id)
        .order("created_at", { ascending: false }),
    ]);
    setClicks((clicksRes.data as ClickRow[]) || []);
    setAbTests((abRes.data as AbTestRow[]) || []);
    setLoading(false);
  };

  const handleCreateTest = async () => {
    if (!profile || !newTestName.trim()) return;
    setCreatingTest(true);
    const { error } = await supabase.from("ab_tests").insert({
      profile_id: profile.id,
      name: newTestName.trim(),
      variant_a: { title: "Variante A", description: "Version originale" },
      variant_b: { title: "Variante B", description: "Version alternative" },
    });
    if (error) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({ title: "Test A/B créé" });
      setNewTestName("");
      loadData();
    }
    setCreatingTest(false);
  };

  const handleToggleTest = async (test: AbTestRow) => {
    const newStatus = test.status === "running" ? "paused" : "running";
    const updates: Record<string, unknown> = { status: newStatus };
    if (newStatus === "running" && !test.started_at)
      updates.started_at = new Date().toISOString();
    await supabase.from("ab_tests").update(updates).eq("id", test.id);
    toast({
      title: newStatus === "running" ? "Test démarré" : "Test mis en pause",
    });
    loadData();
  };

  const handleEndTest = async (test: AbTestRow) => {
    const winner =
      (test.variant_a_clicks || 0) >= (test.variant_b_clicks || 0) ? "A" : "B";
    await supabase
      .from("ab_tests")
      .update({
        status: "completed",
        winner,
        ended_at: new Date().toISOString(),
      })
      .eq("id", test.id);
    toast({ title: `Test terminé — Variante ${winner} gagne` });
    loadData();
  };

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-6 pb-20 md:pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-3xl text-light-on-surface dark:text-dark-on-surface leading-tight">
              Heatmap &amp; A/B Testing
            </h1>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Visualise les zones chaudes de clics et optimise tes conversions
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2">
          {[
            { id: "heatmap" as const, label: "Heatmap", Icon: Flame },
            { id: "ab" as const, label: "Tests A/B", Icon: FlaskConical },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
                tab === t.id
                  ? "bg-light-primary text-light-on-primary"
                  : "bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant"
              }`}
            >
              <t.Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-light-primary" />
        </div>
      ) : tab === "heatmap" ? (
        <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              Carte de chaleur des clics
            </h2>
            <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {clicks.length} clics enregistrés
            </span>
          </div>

          <HeatmapVisualization clicks={clicks} />

          <div className="grid grid-cols-3 gap-3">
            {[
              {
                label: "Zone haute",
                value: clicks.filter((c) => Number(c.y_percent) < 33).length,
                cls: "text-rose-accent",
              },
              {
                label: "Zone milieu",
                value: clicks.filter(
                  (c) => Number(c.y_percent) >= 33 && Number(c.y_percent) < 66,
                ).length,
                cls: "text-amber-accent",
              },
              {
                label: "Zone basse",
                value: clicks.filter((c) => Number(c.y_percent) >= 66).length,
                cls: "text-success",
              },
            ].map((zone) => (
              <div
                key={zone.label}
                className="p-3.5 rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container-low/50 text-center"
              >
                <p className={`font-display text-2xl tabular-nums ${zone.cls}`}>
                  {zone.value}
                </p>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {zone.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-4">
            <h2 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-light-primary dark:text-dark-primary" />
              Créer un test A/B
            </h2>
            <div className="flex gap-2.5">
              <Input
                value={newTestName}
                onChange={(e) => setNewTestName(e.target.value)}
                placeholder="Nom du test (ex: Titre du profil)"
                className="rounded-lg flex-1 border-light-outline-variant dark:border-dark-outline-variant"
              />
              <button
                type="button"
                onClick={handleCreateTest}
                disabled={creatingTest || !newTestName.trim()}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs font-semibold transition-colors disabled:opacity-60"
              >
                {creatingTest ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                Créer
              </button>
            </div>
          </div>

          {abTests.map((test) => {
            const totalA = test.variant_a_views || 0;
            const totalB = test.variant_b_views || 0;
            const clicksA = test.variant_a_clicks || 0;
            const clicksB = test.variant_b_clicks || 0;
            const rateA =
              totalA > 0 ? ((clicksA / totalA) * 100).toFixed(1) : "0.0";
            const rateB =
              totalB > 0 ? ((clicksB / totalB) * 100).toFixed(1) : "0.0";

            return (
              <div
                key={test.id}
                className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {test.name}
                    </h3>
                    <span
                      className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full mt-1 inline-block ${
                        test.status === "running"
                          ? "bg-success-soft text-success"
                          : test.status === "completed"
                            ? "bg-cobalt-soft text-light-primary"
                            : "bg-light-surface-container-low text-light-on-surface-variant"
                      }`}
                    >
                      {test.status === "running"
                        ? "En cours"
                        : test.status === "completed"
                          ? "Terminé"
                          : test.status === "paused"
                            ? "En pause"
                            : "Brouillon"}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {test.status !== "completed" && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleToggleTest(test)}
                          className="p-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low"
                        >
                          {test.status === "running" ? (
                            <Pause className="w-3.5 h-3.5" />
                          ) : (
                            <Play className="w-3.5 h-3.5" />
                          )}
                        </button>
                        {test.status === "running" && (
                          <button
                            type="button"
                            onClick={() => handleEndTest(test)}
                            className="p-2 rounded-full bg-amber-soft text-on-amber-accent hover:opacity-90"
                          >
                            <Trophy className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    {
                      label: "Variante A",
                      views: totalA,
                      clicks: clicksA,
                      rate: rateA,
                      isWinner: test.winner === "A",
                    },
                    {
                      label: "Variante B",
                      views: totalB,
                      clicks: clicksB,
                      rate: rateB,
                      isWinner: test.winner === "B",
                    },
                  ].map((variant) => (
                    <div
                      key={variant.label}
                      className={`p-4 rounded-xl border ${
                        variant.isWinner
                          ? "border-success bg-success-soft/30"
                          : "border-light-outline-variant/60 dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container-low/50"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                          {variant.label}
                        </span>
                        {variant.isWinner && (
                          <Trophy className="w-3.5 h-3.5 text-success" />
                        )}
                      </div>
                      <p className="font-display text-3xl text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {variant.rate}%
                      </p>
                      <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Taux de conversion
                      </p>
                      <div className="flex justify-between mt-2 font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <span>{variant.views} vues</span>
                        <span>{variant.clicks} clics</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {abTests.length === 0 && (
            <div className="text-center py-12 rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
              <FlaskConical className="w-8 h-8 text-light-on-surface-variant/30 mx-auto mb-2" />
              <p className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                Aucun test A/B pour le moment
              </p>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                Crée un test ci-dessus pour comparer deux variantes de ta page.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
