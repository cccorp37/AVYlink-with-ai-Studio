import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Package,
  Plus,
  Trash2,
  Loader2,
  Eye,
  EyeOff,
  ShoppingBag,
  Calendar,
  Briefcase,
  Tag,
  Crown,
  Sparkles,
  BookOpen,
  FileArchive,
  HardDrive,
  Upload,
  X,
  Wallet,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { firestoreDB as supabase } from "@/lib/db";
import { computeDepositBreakdown } from "@/lib/fees";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Tables } from "@/lib/types";

type Profile = Tables<"profiles">;

interface Props {
  profile: Profile | null;
}

interface StoreItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  image_url: string | null;
  is_active: boolean;
  stock: number | null;
  category: string | null;
  item_type: string;
  redirect_url: string | null;
  seller_name: string | null;
  seller_phone: string | null;
  seller_email: string | null;
  header_text: string | null;
}

interface RecentSale {
  id: string;
  description: string | null;
  amount: number;
  currency: string;
  created_at: string;
  payment_method: string | null;
}

const ITEM_TYPES = [
  {
    id: "article",
    label: "Article physique",
    Icon: Tag,
    desc: "Produit physique ou marchandise",
  },
  {
    id: "formation_pack",
    label: "Pack Formation",
    Icon: BookOpen,
    desc: "Cours vidéo, supports & fichiers volumineux",
  },
  {
    id: "heavy_digital",
    label: "Fichier Lourd",
    Icon: FileArchive,
    desc: "Archive ZIP, logiciel, templates",
  },
  {
    id: "service",
    label: "Service",
    Icon: Briefcase,
    desc: "Prestation de service",
  },
  {
    id: "appointment",
    label: "Rendez-vous",
    Icon: Calendar,
    desc: "Consultation / Honoraires",
  },
];

export default function DashboardStore({ profile }: Props) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [items, setItems] = useState<StoreItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [walletBalance, setWalletBalance] = useState(0);
  const [recentSales, setRecentSales] = useState<RecentSale[]>([]);
  const [revenue30d, setRevenue30d] = useState(0);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    image_url: "",
    stock: "",
    category: "",
    item_type: "article",
    redirect_url: "",
    seller_name: "",
    seller_phone: "",
    seller_email: "",
    header_text: "",
  });
  const [saving, setSaving] = useState(false);
  const [uploadingStoreImg, setUploadingStoreImg] = useState(false);
  const storeImgInputRef = useRef<HTMLInputElement>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>("all");

  const isBusiness = profile?.plan === "business";

  const handleStoreImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    setUploadingStoreImg(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${profile.user_id}/store_${Date.now()}.${ext}`;
      const { data: uploadRes, error } = await supabase.storage
        .from("covers")
        .upload(path, file, { upsert: true });
      if (error) {
        toast({
          title: "Erreur d'importation",
          description: error.message,
          variant: "destructive",
        });
        return;
      }
      const publicUrl =
        (uploadRes as any)?.publicUrl ||
        supabase.storage.from("covers").getPublicUrl(path).data.publicUrl;
      const finalUrl =
        publicUrl.startsWith("data:") || publicUrl.startsWith("blob:")
          ? publicUrl
          : publicUrl + (publicUrl.includes("?") ? "" : `?t=${Date.now()}`);
      setForm((f) => ({ ...f, image_url: finalUrl }));
      toast({ title: "Image importée avec succès !" });
    } finally {
      setUploadingStoreImg(false);
      e.target.value = "";
    }
  };

  useEffect(() => {
    if (!profile) return;
    supabase
      .from("store_items")
      .select("*")
      .eq("profile_id", profile.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setItems((data as unknown as StoreItem[]) || []);
        setLoading(false);
      });

    if (profile.user_id) {
      supabase
        .from("wallets")
        .select("balance")
        .eq("user_id", profile.user_id)
        .single()
        .then(({ data }) => {
          if (data) setWalletBalance(Number(data.balance || 0));
        });

      supabase
        .from("transactions")
        .select("id, type, amount, currency, status, description, payment_method, created_at")
        .eq("user_id", profile.user_id)
        .order("created_at", { ascending: false })
        .limit(20)
        .then(({ data }) => {
          const txns = (data as Array<RecentSale & { type: string; status: string }>) || [];
          const sales = txns.filter((t) => t.type === "sale_credit" && t.status === "success");
          setRecentSales(sales.slice(0, 5));
          const thirtyDaysAgo = Date.now() - 30 * 86400000;
          const sum30 = sales
            .filter((s) => new Date(s.created_at).getTime() >= thirtyDaysAgo)
            .reduce((acc, s) => acc + Number(s.amount || 0), 0);
          setRevenue30d(sum30);
        });
    }
  }, [profile]);

  const handleAdd = async () => {
    if (!profile || !form.name || !form.price) return;
    setSaving(true);
    const { data, error } = await supabase
      .from("store_items")
      .insert({
        profile_id: profile.id,
        name: form.name,
        description: form.description || null,
        price: parseInt(form.price),
        image_url: form.image_url || null,
        stock: form.stock ? parseInt(form.stock) : null,
        category: form.category || null,
        item_type: form.item_type,
        redirect_url: form.redirect_url || null,
        seller_name: form.seller_name || profile.display_name || null,
        seller_phone: form.seller_phone || null,
        seller_email: form.seller_email || null,
        header_text: form.header_text || null,
      } as any)
      .select()
      .single();

    if (error) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    } else if (data) {
      setItems((prev) => [data as unknown as StoreItem, ...prev]);
      setAddOpen(false);
      setForm({
        name: "",
        description: "",
        price: "",
        image_url: "",
        stock: "",
        category: "",
        item_type: "article",
        redirect_url: "",
        seller_name: "",
        seller_phone: "",
        seller_email: "",
        header_text: "",
      });
      toast({ title: "Élément ajouté !" });
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    await supabase.from("store_items").delete().eq("id", id);
    setItems((prev) => prev.filter((i) => i.id !== id));
    setDeletingId(null);
    toast({ title: "Élément supprimé" });
  };

  const handleToggle = async (item: StoreItem) => {
    const updated = !item.is_active;
    await supabase
      .from("store_items")
      .update({ is_active: updated })
      .eq("id", item.id);
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, is_active: updated } : i)),
    );
  };

  const getTypeLabel = (type: string) =>
    ITEM_TYPES.find((t) => t.id === type)?.label || "Article";

  const getTypeIcon = (type: string) => {
    if (type === "service") return <Briefcase className="w-3.5 h-3.5" />;
    if (type === "appointment") return <Calendar className="w-3.5 h-3.5" />;
    if (type === "formation_pack") return <BookOpen className="w-3.5 h-3.5" />;
    if (type === "heavy_digital") return <FileArchive className="w-3.5 h-3.5" />;
    return <Tag className="w-3.5 h-3.5" />;
  };

  const filteredItems =
    filterType === "all"
      ? items
      : items.filter((i) => i.item_type === filterType);

  if (!isBusiness) {
    return (
      <div className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto">
        <section className="text-center py-10 px-6 rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest space-y-6">
          <div className="w-16 h-16 rounded-full bg-amber-soft flex items-center justify-center mx-auto text-on-amber-accent">
            <Crown className="w-8 h-8" />
          </div>
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full font-mono text-mono-sm bg-amber-soft text-on-amber-accent">
              <Sparkles className="w-3.5 h-3.5" /> Exclusif Plan Business — 5 850 FCFA/mois
            </span>
            <h2 className="font-display text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface">
              Boutique E-Commerce & Fichiers Lourds
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-lg mx-auto">
              L'ajout d'articles en ligne, la vente de packs de formation et l'import de fichiers volumineux sont accessibles{" "}
              <strong>exclusivement avec le plan Business</strong>.
            </p>
            <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/60 dark:border-dark-outline-variant text-left font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-lg mx-auto space-y-1.5">
              <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5">
                <HardDrive className="w-4 h-4 text-light-primary dark:text-dark-primary" /> Pourquoi le plan Business ?
              </p>
              <p>
                Le stockage de packs de formation et de fichiers numériques lourds nécessite une infrastructure cloud dédiée pour garantir des téléchargements fiables et instantanés après paiement Mobile Money.
              </p>
            </div>
          </div>

          <div className="pt-2">
            <Button
              onClick={() => navigate("/dashboard/abonnement")}
              className="rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary px-7 h-11 font-label text-label-lg"
            >
              <Crown className="w-4 h-4 mr-2" />
              Passer au Plan Business (5 850 FCFA)
            </Button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header action bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Produits digitaux, services, rendez-vous et retraits Mobile Money
          </p>
        </div>
        <Button
          onClick={() => setAddOpen(true)}
          className="rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary px-5 h-10 font-label text-label-lg gap-1.5"
        >
          <Plus className="w-4 h-4" /> Nouveau produit
        </Button>
      </div>

      {/* Warm Amber Wallet Hero + Metrics */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-6 p-6 rounded-xl bg-amber-soft border border-amber-accent/40 text-on-amber-accent flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="font-mono text-mono-sm uppercase">Solde disponible</span>
              <p className="font-headline text-headline-lg tabular-nums mt-1">
                {walletBalance.toLocaleString("fr-FR")} FCFA
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/dashboard/portefeuille")}
              className="px-5 py-2 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary font-label text-label-sm transition-colors shrink-0"
            >
              Retirer les fonds
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-amber-accent/25">
            {["Wave", "Orange Money", "MTN MoMo", "Visa"].map((op) => (
              <span
                key={op}
                className="px-2.5 py-0.5 rounded-full bg-light-surface-container-lowest font-mono text-mono-sm text-on-amber-accent"
              >
                {op}
              </span>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 p-6 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant flex flex-col justify-between">
          <span className="font-mono text-mono-sm text-light-on-surface-variant uppercase">
            Revenus 30j
          </span>
          <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums my-2">
            {revenue30d.toLocaleString("fr-FR")} FCFA
          </p>
          <span className="font-mono text-mono-sm text-success inline-flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Ventes Mobile Money
          </span>
        </div>

        <div className="lg:col-span-3 p-6 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant flex flex-col justify-between">
          <span className="font-mono text-mono-sm text-light-on-surface-variant uppercase">
            Catalogue actif
          </span>
          <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums my-2">
            {items.filter((i) => i.is_active).length} / {items.length}
          </p>
          <button
            type="button"
            onClick={() => navigate("/dashboard/portefeuille")}
            className="font-label text-label-sm text-light-primary dark:text-dark-primary text-left hover:underline inline-flex items-center gap-1"
          >
            <Wallet className="w-3.5 h-3.5" /> Ouvrir le portefeuille →
          </button>
        </div>
      </section>

      {/* Filter pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {[{ id: "all", label: "Tout" }, ...ITEM_TYPES].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilterType(t.id)}
            className={`px-4 py-1.5 rounded-full font-label text-label-sm shrink-0 transition-colors ${
              filterType === t.id
                ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                : "bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant hover:border-light-primary"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Catalogue & Recent Sales Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Catalogue produits
            </h2>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {String(filteredItems.length).padStart(2, "0")}
            </span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80">
              <Loader2 className="w-6 h-6 animate-spin text-light-primary" />
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-light-outline-variant dark:border-dark-outline-variant rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
              <Package className="w-12 h-12 text-light-on-surface-variant/40 mx-auto mb-3" />
              <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Aucun élément
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                Ajoutez votre premier article, formation ou rendez-vous
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredItems.map((item) => (
                <article
                  key={item.id}
                  className={`rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border overflow-hidden flex flex-col transition-opacity ${
                    item.is_active
                      ? "border-light-outline-variant/80 dark:border-dark-outline-variant"
                      : "border-light-outline-variant/40 opacity-55"
                  }`}
                >
                  {item.image_url ? (
                    <div className="h-36 bg-light-surface-container-low">
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                      />
                    </div>
                  ) : (
                    <div className="h-28 bg-cobalt-soft/70 flex items-center justify-center text-light-primary">
                      <ShoppingBag className="w-8 h-8" />
                    </div>
                  )}

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="inline-flex items-center gap-1 font-mono text-mono-sm px-2.5 py-0.5 rounded-full bg-cobalt-soft text-light-primary">
                          {getTypeIcon(item.item_type)}
                          {getTypeLabel(item.item_type)}
                        </span>
                        {item.stock !== null && (
                          <span className="font-mono text-mono-sm text-light-on-surface-variant">
                            Stock: {item.stock}
                          </span>
                        )}
                      </div>
                      {item.header_text && (
                        <p className="font-mono text-mono-sm text-amber-accent mb-0.5">
                          {item.header_text}
                        </p>
                      )}
                      <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {item.name}
                      </h3>
                      {item.description && (
                        <p className="font-body text-body-sm text-light-on-surface-variant mt-1 line-clamp-2">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                      <div>
                        <span className="font-headline text-headline-md text-light-primary dark:text-dark-primary tabular-nums">
                          {item.price.toLocaleString("fr-FR")} FCFA
                        </span>
                        <p className="font-mono text-[10px] text-light-on-surface-variant">
                          Client paie :{" "}
                          {computeDepositBreakdown(item.price).totalToPay.toLocaleString("fr-FR")} FCFA (+2%)
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggle(item)}
                          className="p-2 rounded-full hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors"
                          title={item.is_active ? "Désactiver" : "Activer"}
                        >
                          {item.is_active ? (
                            <Eye className="w-4 h-4 text-success" />
                          ) : (
                            <EyeOff className="w-4 h-4 text-light-on-surface-variant" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          disabled={deletingId === item.id}
                          className="p-2 rounded-full hover:bg-rose-soft text-light-on-surface-variant hover:text-rose-accent transition-colors"
                          title="Supprimer"
                        >
                          {deletingId === item.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Recent Sales */}
        <section className="lg:col-span-4 space-y-4">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Ventes récentes
          </h2>
          <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50">
            {recentSales.length === 0 ? (
              <div className="p-6 text-center">
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Vos ventes récentes apparaîtront ici dès votre première commande.
                </p>
              </div>
            ) : (
              recentSales.map((sale) => (
                <div
                  key={sale.id}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {sale.description || "Vente Boutique"}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {new Date(sale.created_at).toLocaleDateString("fr-FR", {
                        day: "numeric",
                        month: "short",
                      })}
                      {sale.payment_method ? ` · ${sale.payment_method}` : ""}
                    </p>
                  </div>
                  <span className="font-mono text-mono-sm text-success tabular-nums shrink-0">
                    +{Number(sale.amount).toLocaleString("fr-FR")} FCFA
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Add item dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-lg rounded-xl max-h-[90vh] overflow-y-auto bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
          <DialogHeader>
            <DialogTitle className="font-display text-display-lg-mobile">
              Nouvel élément
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="font-label text-label-sm mb-2 block">Type *</label>
              <div className="grid grid-cols-3 gap-2">
                {ITEM_TYPES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, item_type: t.id }))}
                    className={`p-3 rounded-xl border text-center transition-colors ${
                      form.item_type === t.id
                        ? "border-light-primary bg-cobalt-soft/50 text-light-primary"
                        : "border-light-outline-variant/60 dark:border-dark-outline-variant"
                    }`}
                  >
                    <t.Icon className="w-5 h-5 mx-auto mb-1" />
                    <p className="font-label text-[11px]">{t.label}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="font-label text-label-sm block mb-1">
                En-tête / Header
              </label>
              <Input
                value={form.header_text}
                onChange={(e) =>
                  setForm((f) => ({ ...f, header_text: e.target.value }))
                }
                placeholder="Ex: Offre limitée"
                className="rounded-lg"
              />
            </div>

            <div>
              <label className="font-label text-label-sm block mb-1">Nom *</label>
              <Input
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
                placeholder={
                  form.item_type === "service"
                    ? "Consultation Marketing"
                    : form.item_type === "appointment"
                      ? "Rendez-vous 30min"
                      : "Kit UI Studio & Notion"
                }
                className="rounded-lg"
              />
            </div>

            <div>
              <label className="font-label text-label-sm block mb-1">
                Description
              </label>
              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                placeholder="Description détaillée..."
                rows={3}
                className="w-full px-3 py-2 rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-sm resize-none focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-label text-label-sm block mb-1">
                  Prix (FCFA) *
                </label>
                <Input
                  type="number"
                  value={form.price}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, price: e.target.value }))
                  }
                  placeholder="5000"
                  className="rounded-lg"
                />
                {form.price && (
                  <p className="font-mono text-[10px] text-light-on-surface-variant mt-1">
                    Client paiera :{" "}
                    {computeDepositBreakdown(parseInt(form.price, 10) || 0).totalToPay.toLocaleString("fr-FR")}{" "}
                    FCFA (+2% inclus)
                  </p>
                )}
              </div>
              <div>
                <label className="font-label text-label-sm block mb-1">Stock</label>
                <Input
                  type="number"
                  value={form.stock}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, stock: e.target.value }))
                  }
                  placeholder="Illimité"
                  className="rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="font-label text-label-sm mb-1.5 block">
                Image / Visuel du produit
              </label>
              <div className="space-y-2">
                {form.image_url && (
                  <div className="relative h-28 w-full rounded-xl overflow-hidden border border-light-outline-variant/60">
                    <img
                      src={form.image_url}
                      alt="Aperçu"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, image_url: "" }))}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-obsidian/75 text-on-obsidian"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => storeImgInputRef.current?.click()}
                    disabled={uploadingStoreImg}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-cobalt-soft text-light-primary font-label text-label-sm shrink-0"
                  >
                    {uploadingStoreImg ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{uploadingStoreImg ? "Import..." : "Importer photo"}</span>
                  </button>
                  <input
                    ref={storeImgInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleStoreImageUpload}
                  />
                  <Input
                    value={form.image_url}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, image_url: e.target.value }))
                    }
                    placeholder="Ou coller une URL https://..."
                    className="rounded-lg flex-1 text-xs"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="font-label text-label-sm block mb-1">
                Catégorie
              </label>
              <Input
                value={form.category}
                onChange={(e) =>
                  setForm((f) => ({ ...f, category: e.target.value }))
                }
                placeholder="Digital, Formation, Consulting..."
                className="rounded-lg"
              />
            </div>

            <div>
              <label className="font-label text-label-sm block mb-1">
                Lien de redirection après paiement
              </label>
              <Input
                value={form.redirect_url}
                onChange={(e) =>
                  setForm((f) => ({ ...f, redirect_url: e.target.value }))
                }
                placeholder="https://mon-site.com/merci"
                className="rounded-lg"
              />
            </div>

            <div className="rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant p-4 space-y-3">
              <p className="font-title text-title-md">Coordonnées du vendeur</p>
              <Input
                value={form.seller_name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, seller_name: e.target.value }))
                }
                placeholder={profile?.display_name || "Votre nom"}
                className="rounded-lg h-9"
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  value={form.seller_phone}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, seller_phone: e.target.value }))
                  }
                  placeholder="6XXXXXXXX"
                  className="rounded-lg h-9"
                />
                <Input
                  value={form.seller_email}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, seller_email: e.target.value }))
                  }
                  placeholder="email@..."
                  className="rounded-lg h-9"
                />
              </div>
            </div>

            <Button
              onClick={handleAdd}
              disabled={saving || !form.name || !form.price}
              className="w-full rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary font-label text-label-lg h-11"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Plus className="w-4 h-4 mr-2" />
              )}
              Ajouter {getTypeLabel(form.item_type).toLowerCase()}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
