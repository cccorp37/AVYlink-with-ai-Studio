import { useState, useEffect } from "react";
import {
  Loader2,
  Key,
  Plus,
  Trash2,
  Copy,
  Webhook,
  Globe,
  Zap,
  AlertTriangle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { firestoreDB as supabase } from "@/lib/db";

const EVENTS = [
  {
    id: "page_view",
    label: "Vue de page",
    desc: "Quand quelqu'un visite votre profil",
  },
  {
    id: "link_click",
    label: "Clic sur lien",
    desc: "Quand un visiteur clique sur un lien",
  },
  {
    id: "form_submit",
    label: "Soumission formulaire",
    desc: "Quand un formulaire est rempli",
  },
  {
    id: "profile_update",
    label: "Mise à jour profil",
    desc: "Quand vous modifiez votre profil",
  },
];

function generateApiKey(): string {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "avl_";
  for (let i = 0; i < 32; i++)
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  return result;
}

interface ApiKeyRow {
  id: string;
  name: string;
  key_preview: string;
  is_active: boolean;
}

interface WebhookRow {
  id: string;
  url: string;
  events: string[];
}

export default function DashboardAPI() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [apiKeys, setApiKeys] = useState<ApiKeyRow[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [newKeyName, setNewKeyName] = useState("");
  const [creatingKey, setCreatingKey] = useState(false);
  const [newWebhookUrl, setNewWebhookUrl] = useState("");
  const [newWebhookEvents, setNewWebhookEvents] = useState<string[]>([]);
  const [creatingWebhook, setCreatingWebhook] = useState(false);
  const [justCreatedKey, setJustCreatedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    const [keysRes, webhooksRes] = await Promise.all([
      supabase
        .from("api_keys")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("webhooks")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]);
    setApiKeys((keysRes.data as ApiKeyRow[]) || []);
    setWebhooks((webhooksRes.data as WebhookRow[]) || []);
    setLoading(false);
  };

  const handleCreateKey = async () => {
    if (!user || !newKeyName.trim()) return;
    setCreatingKey(true);
    const fullKey = generateApiKey();
    const preview = fullKey.slice(0, 8) + "..." + fullKey.slice(-4);
    const { error } = await supabase.from("api_keys").insert({
      user_id: user.id,
      name: newKeyName.trim(),
      key_hash: fullKey,
      key_preview: preview,
    });
    if (error) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    } else {
      setJustCreatedKey(fullKey);
      toast({
        title: "Clé API créée",
        description: "Copiez-la maintenant, elle ne sera plus visible.",
      });
      setNewKeyName("");
      loadData();
    }
    setCreatingKey(false);
  };

  const handleDeleteKey = async (id: string) => {
    await supabase.from("api_keys").delete().eq("id", id);
    toast({ title: "Clé supprimée" });
    loadData();
  };

  const handleCreateWebhook = async () => {
    if (!user || !newWebhookUrl.trim() || newWebhookEvents.length === 0) return;
    setCreatingWebhook(true);
    const { error } = await supabase.from("webhooks").insert({
      user_id: user.id,
      url: newWebhookUrl.trim(),
      events: newWebhookEvents,
    });
    if (error) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({ title: "Webhook créé" });
      setNewWebhookUrl("");
      setNewWebhookEvents([]);
      loadData();
    }
    setCreatingWebhook(false);
  };

  const handleDeleteWebhook = async (id: string) => {
    await supabase.from("webhooks").delete().eq("id", id);
    toast({ title: "Webhook supprimé" });
    loadData();
  };

  const toggleEvent = (eventId: string) => {
    setNewWebhookEvents((prev) =>
      prev.includes(eventId)
        ? prev.filter((e) => e !== eventId)
        : [...prev, eventId],
    );
  };

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-6 pb-20 md:pb-8">
      {/* Header */}
      <div className="flex items-center gap-3 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
        <div className="w-10 h-10 rounded-xl bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0">
          <Zap className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-display text-3xl text-light-on-surface dark:text-dark-on-surface leading-tight">
            API &amp; Webhooks
          </h1>
          <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Gère tes clés API et configure des webhooks temps réel
          </p>
        </div>
      </div>

      {/* Just created key alert */}
      {justCreatedKey && (
        <div className="bg-amber-soft border border-amber-accent/40 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-on-amber-accent">
            <AlertTriangle className="w-4 h-4" /> Copiez votre clé API
            maintenant — elle ne sera plus affichée.
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-xs bg-light-surface-container-lowest rounded-lg px-3 py-2 text-light-on-surface font-mono break-all border border-amber-accent/30">
              {justCreatedKey}
            </code>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(justCreatedKey);
                toast({ title: "Copié !" });
              }}
              className="p-2.5 rounded-lg bg-obsidian text-on-obsidian hover:opacity-90"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setJustCreatedKey(null)}
            className="text-xs font-semibold text-on-amber-accent hover:underline"
          >
            Fermer cet avertissement
          </button>
        </div>
      )}

      {/* API Keys */}
      <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Key className="w-4 h-4 text-light-primary dark:text-dark-primary" />
          <h2 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
            Clés API
          </h2>
        </div>

        <div className="flex gap-2.5">
          <Input
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            placeholder="Nom de la clé (ex: Production)"
            className="rounded-lg flex-1 border-light-outline-variant dark:border-dark-outline-variant"
          />
          <button
            type="button"
            onClick={handleCreateKey}
            disabled={creatingKey || !newKeyName.trim()}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs font-semibold transition-colors disabled:opacity-60"
          >
            {creatingKey ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            Créer
          </button>
        </div>

        {loading ? (
          <div className="p-6 flex justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-light-primary" />
          </div>
        ) : apiKeys.length === 0 ? (
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-center py-4">
            Aucune clé API créée
          </p>
        ) : (
          <div className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant border border-light-outline-variant/60 dark:border-dark-outline-variant rounded-xl overflow-hidden">
            {apiKeys.map((key) => (
              <div
                key={key.id}
                className="flex items-center gap-3 p-3.5 bg-light-surface-container-low/40 dark:bg-dark-surface-container-low/40"
              >
                <Key className="w-4 h-4 text-light-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                    {key.name}
                  </p>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono">
                    {key.key_preview}
                  </p>
                </div>
                <span
                  className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${
                    key.is_active
                      ? "bg-success-soft text-success"
                      : "bg-light-surface-container text-light-on-surface-variant"
                  }`}
                >
                  {key.is_active ? "Actif" : "Inactif"}
                </span>
                <button
                  type="button"
                  onClick={() => handleDeleteKey(key.id)}
                  className="p-2 rounded-full text-light-on-surface-variant hover:text-light-error hover:bg-rose-soft/60 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Webhooks */}
      <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Webhook className="w-4 h-4 text-light-primary dark:text-dark-primary" />
          <h2 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
            Webhooks
          </h2>
        </div>

        <Input
          value={newWebhookUrl}
          onChange={(e) => setNewWebhookUrl(e.target.value)}
          placeholder="https://votre-serveur.com/webhook"
          className="rounded-lg font-mono text-xs border-light-outline-variant dark:border-dark-outline-variant"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {EVENTS.map((event) => {
            const active = newWebhookEvents.includes(event.id);
            return (
              <button
                key={event.id}
                type="button"
                onClick={() => toggleEvent(event.id)}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  active
                    ? "border-light-primary bg-cobalt-soft/50 text-light-primary"
                    : "border-light-outline-variant/70 dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary/40"
                }`}
              >
                <p className="text-xs font-semibold">{event.label}</p>
                <p className="text-[11px] opacity-80 mt-0.5">{event.desc}</p>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleCreateWebhook}
          disabled={
            creatingWebhook ||
            !newWebhookUrl.trim() ||
            newWebhookEvents.length === 0
          }
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs font-semibold transition-colors disabled:opacity-60"
        >
          {creatingWebhook ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Globe className="w-4 h-4" />
          )}
          Ajouter le webhook
        </button>

        {webhooks.length > 0 && (
          <div className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant border border-light-outline-variant/60 dark:border-dark-outline-variant rounded-xl overflow-hidden">
            {webhooks.map((wh) => (
              <div
                key={wh.id}
                className="flex items-center gap-3 p-3.5 bg-light-surface-container-low/40 dark:bg-dark-surface-container-low/40"
              >
                <Globe className="w-4 h-4 text-light-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-mono text-xs font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                    {wh.url}
                  </p>
                  <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {wh.events?.join(", ")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteWebhook(wh.id)}
                  className="p-2 rounded-full text-light-on-surface-variant hover:text-light-error hover:bg-rose-soft/60 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
