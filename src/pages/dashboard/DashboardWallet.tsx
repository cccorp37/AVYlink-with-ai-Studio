import { useState, useEffect, useCallback, useRef } from "react";
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Loader2,
  TrendingUp,
  History,
  Info,
  RefreshCw,
  ShieldCheck,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { firestoreDB as supabase } from "@/lib/db";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import {
  AVYLINK_DEPOSIT_FEE_RATE,
  AVYLINK_WITHDRAWAL_FEE_RATE,
  computeDepositBreakdown,
  computeWithdrawalBreakdown,
} from "@/lib/fees";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Transaction {
  id: string;
  type: string;
  amount: number;
  gross_amount?: number;
  fee_amount?: number;
  fee_rate?: number;
  net_amount?: number;
  currency: string;
  status: string;
  reference?: string | null;
  mesomb_transaction_id?: string | null;
  description: string | null;
  payment_method: string | null;
  phone_number?: string | null;
  recipient_name?: string | null;
  created_at: string;
}

const COUNTRIES = [
  { code: "CM", label: "🇨🇲 Cameroun", prefix: "+237" },
  { code: "CI", label: "🇨🇮 Côte d'Ivoire", prefix: "+225" },
  { code: "BJ", label: "🇧🇯 Bénin", prefix: "+229" },
];

const OPERATORS = [
  { id: "MTN", label: "MTN MoMo" },
  { id: "ORANGE", label: "Orange Money" },
];

const QUICK_DEPOSIT_AMOUNTS = [1000, 2500, 5000, 10000, 25000];

export default function DashboardWallet() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [balance, setBalance] = useState(0);
  const [currency, setCurrency] = useState("XAF");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [gatewayMode, setGatewayMode] = useState<"live" | "sandbox">("live");

  // Deposit dialog state (+2%)
  const [depositOpen, setDepositOpen] = useState(false);
  const [depositAmount, setDepositAmount] = useState("2500");
  const [depositCountry, setDepositCountry] = useState("CM");
  const [depositService, setDepositService] = useState("MTN");
  const [depositPhone, setDepositPhone] = useState("");
  const [depositing, setDepositing] = useState(false);
  const [depositStatusMsg, setDepositStatusMsg] = useState("");

  // Withdraw dialog state (+10%)
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawCountry, setWithdrawCountry] = useState("CM");
  const [withdrawPhone, setWithdrawPhone] = useState("");
  const [withdrawService, setWithdrawService] = useState("MTN");
  const [withdrawRecipientName, setWithdrawRecipientName] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawStatusMsg, setWithdrawStatusMsg] = useState("");

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadData = useCallback(
    async (silent = false) => {
      if (!user) return;
      if (!silent) setLoading(true);
      try {
        const [{ data: wallet }, { data: txns }] = await Promise.all([
          supabase
            .from("wallets")
            .select("balance, currency")
            .eq("user_id", user.id)
            .single(),
          supabase
            .from("transactions")
            .select("*")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(50),
        ]);

        if (!mountedRef.current) return;
        if (wallet) {
          setBalance(Number(wallet.balance || 0));
          setCurrency(wallet.currency || "XAF");
        }
        setTransactions((txns as Transaction[]) || []);
      } finally {
        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [user],
  );

  useEffect(() => {
    if (!user) return;
    loadData();

    supabase.functions
      .invoke("mesomb-gateway-status", {})
      .then(({ data }) => {
        if (mountedRef.current && data?.mode) {
          setGatewayMode(data.mode === "live" ? "live" : "sandbox");
        }
      })
      .catch(() => {});

    const walletChannel = supabase
      .channel(`wallet_sync_${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "wallets", filter: `user_id=eq.${user.id}` },
        () => loadData(true),
      )
      .subscribe();

    const txnChannel = supabase
      .channel(`txn_sync_${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "transactions", filter: `user_id=eq.${user.id}` },
        () => loadData(true),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(walletChannel);
      supabase.removeChannel(txnChannel);
    };
  }, [user, loadData]);

  const pollPendingTransaction = async (
    reference: string,
    onProgress?: (msg: string) => void,
  ): Promise<{ success: boolean; error?: string }> => {
    const maxAttempts = 25;
    for (let i = 0; i < maxAttempts; i++) {
      if (!mountedRef.current) return { success: false, error: "Annulé" };
      await new Promise((r) => setTimeout(r, 3000));
      if (!mountedRef.current) return { success: false, error: "Annulé" };

      const { data } = await supabase.functions.invoke("mesomb-status", {
        body: { reference },
      });

      if (data?.status === "success" || (data?.success && !data?.pending)) {
        return { success: true };
      }
      if (data?.status === "failed" || data?.success === false) {
        return { success: false, error: data?.error || "Transaction refusée par l'opérateur." };
      }
      if (onProgress && i === 3) {
        onProgress("En attente de validation Mobile Money...");
      }
    }
    return {
      success: false,
      error: "Validation en attente. Actualisez dans quelques instants.",
    };
  };

  const handleSyncSinglePending = async (txn: Transaction) => {
    if (!txn.reference) return;
    setRefreshing(true);
    const { data, error } = await supabase.functions.invoke("mesomb-status", {
      body: { reference: txn.reference },
    });
    await loadData(true);
    if (error) {
      toast({ title: "Erreur de synchronisation", description: error.message, variant: "destructive" });
    } else if (data?.status === "success") {
      toast({ title: "Transaction confirmée !" });
    } else if (data?.status === "failed") {
      toast({ title: "Transaction échouée", description: data.error, variant: "destructive" });
    } else {
      toast({ title: "Toujours en attente de confirmation" });
    }
  };

  // Deposit calculations (+2%)
  const depositAmountNum = parseInt(depositAmount, 10) || 0;
  const depositBreakdown = computeDepositBreakdown(depositAmountNum);
  const selectedDepositCountry = COUNTRIES.find((c) => c.code === depositCountry);

  const handleDeposit = async () => {
    if (!user) return;
    if (depositAmountNum < 500) {
      toast({ title: "Montant minimum : 500 FCFA", variant: "destructive" });
      return;
    }
    if (!depositPhone || depositPhone.length < 8) {
      toast({ title: "Numéro Mobile Money invalide", variant: "destructive" });
      return;
    }

    setDepositing(true);
    setDepositStatusMsg("Envoi de la requête USSD vers votre téléphone...");
    try {
      const { data, error } = await supabase.functions.invoke("mesomb-collect", {
        body: {
          userId: user.id,
          amount: depositBreakdown.totalToPay,
          service: depositService,
          phone: depositPhone,
          country: depositCountry,
          currency: currency || "XAF",
          type: "wallet_topup",
          metadata: {
            base_amount: depositBreakdown.baseAmount,
            fee_amount: depositBreakdown.feeAmount,
            fee_rate: depositBreakdown.feeRate,
            description: `Dépôt portefeuille (+2% frais : ${depositBreakdown.feeAmount.toLocaleString("fr-FR")} ${currency})`,
          },
        },
      });

      if (error) throw error;

      if (data?.pending && data?.reference) {
        setDepositStatusMsg("Composez votre code PIN Mobile Money sur votre téléphone...");
        const result = await pollPendingTransaction(data.reference, setDepositStatusMsg);
        if (result.success) {
          toast({
            title: "Dépôt crédité !",
            description: `+${depositBreakdown.netCredited.toLocaleString("fr-FR")} FCFA ajoutés à votre portefeuille.`,
          });
          setDepositOpen(false);
          setDepositPhone("");
          await loadData(true);
        } else {
          toast({
            title: "Dépôt en attente ou annulé",
            description: result.error,
            variant: "destructive",
          });
          await loadData(true);
        }
        return;
      }

      if (data?.success) {
        toast({
          title: "Dépôt crédité avec succès",
          description: `+${depositBreakdown.netCredited.toLocaleString("fr-FR")} FCFA ajoutés à votre solde.`,
        });
        setDepositOpen(false);
        setDepositPhone("");
        await loadData(true);
      } else {
        toast({
          title: "Dépôt échoué",
          description: data?.error || "Impossible de finaliser le dépôt.",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Erreur lors du dépôt",
        description: err?.message || "Erreur réseau",
        variant: "destructive",
      });
    } finally {
      if (mountedRef.current) {
        setDepositing(false);
        setDepositStatusMsg("");
      }
    }
  };

  // Withdrawal calculations (+10%)
  const withdrawAmountNum = parseInt(withdrawAmount, 10) || 0;
  const withdrawBreakdown = computeWithdrawalBreakdown(withdrawAmountNum);
  const selectedWithdrawCountry = COUNTRIES.find((c) => c.code === withdrawCountry);

  const handleWithdraw = async () => {
    if (!user) return;
    if (withdrawAmountNum < 500) {
      toast({ title: "Montant minimum : 500 FCFA", variant: "destructive" });
      return;
    }
    if (withdrawAmountNum > balance) {
      toast({ title: "Solde insuffisant", variant: "destructive" });
      return;
    }
    if (!withdrawPhone || withdrawPhone.length < 8) {
      toast({ title: "Numéro invalide", variant: "destructive" });
      return;
    }
    if (!withdrawRecipientName.trim()) {
      toast({ title: "Nom du destinataire requis", variant: "destructive" });
      return;
    }

    setWithdrawing(true);
    setWithdrawStatusMsg("Transfert vers Mobile Money via MeSomb...");
    try {
      const { data, error } = await supabase.functions.invoke("mesomb-deposit", {
        body: {
          userId: user.id,
          amount: withdrawAmountNum,
          service: withdrawService,
          country: withdrawCountry,
          currency: currency || "XAF",
          phone: withdrawPhone,
          recipient_name: withdrawRecipientName.trim(),
        },
      });

      if (error) throw error;

      if (data?.pending && data?.reference) {
        setWithdrawStatusMsg("Transfert en cours de confirmation opérateur...");
        const result = await pollPendingTransaction(data.reference, setWithdrawStatusMsg);
        if (result.success) {
          toast({
            title: "Retrait confirmé !",
            description: `${withdrawBreakdown.netPayout.toLocaleString("fr-FR")} FCFA envoyés sur votre compte ${withdrawService}.`,
          });
          setWithdrawOpen(false);
          setWithdrawAmount("");
          setWithdrawPhone("");
          setWithdrawRecipientName("");
          await loadData(true);
        } else {
          toast({
            title: "Statut du retrait",
            description: result.error,
            variant: "destructive",
          });
          await loadData(true);
        }
        return;
      }

      if (data?.success) {
        toast({
          title: "Retrait effectué !",
          description:
            data.message ||
            `${withdrawBreakdown.netPayout.toLocaleString("fr-FR")} FCFA envoyés sur votre Mobile Money.`,
        });
        setWithdrawOpen(false);
        setWithdrawAmount("");
        setWithdrawPhone("");
        setWithdrawRecipientName("");
        await loadData(true);
      } else {
        toast({
          title: "Retrait échoué",
          description: data?.error || "Impossible d'effectuer le retrait.",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Erreur lors du retrait",
        description: err?.message || "Erreur réseau",
        variant: "destructive",
      });
    } finally {
      if (mountedRef.current) {
        setWithdrawing(false);
        setWithdrawStatusMsg("");
      }
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      success: "bg-success-soft text-success",
      pending: "bg-amber-soft text-on-amber-accent",
      processing: "bg-cobalt-soft text-light-primary",
      refunded: "bg-light-surface-container-low text-light-on-surface-variant",
      failed: "bg-rose-soft text-rose-accent",
    };
    const labels: Record<string, string> = {
      success: "Terminé",
      pending: "En attente",
      processing: "En cours",
      refunded: "Remboursé",
      failed: "Échoué",
    };
    return (
      <span
        className={`font-mono text-[10px] px-2.5 py-0.5 rounded-full ${styles[status] || styles.pending}`}
      >
        {labels[status] || status}
      </span>
    );
  };

  const getTypeIcon = (type: string) => {
    if (type === "withdrawal")
      return <ArrowUpRight className="w-4 h-4 text-rose-accent" />;
    if (type === "sale_credit")
      return <TrendingUp className="w-4 h-4 text-success" />;
    return <ArrowDownLeft className="w-4 h-4 text-light-primary" />;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-light-primary dark:text-dark-primary" />
      </div>
    );
  }

  const totalSalesRevenue = transactions
    .filter((t) => (t.type === "sale_credit" || t.type === "wallet_topup") && t.status === "success")
    .reduce((acc, t) => acc + Math.max(0, Number(t.amount || 0)), 0);

  const pendingAmount = transactions
    .filter((t) => t.status === "pending" && Number(t.amount || 0) > 0)
    .reduce((acc, t) => acc + Number(t.amount || 0), 0);

  const displayCurrency = currency === "XAF" ? "FCFA" : currency;

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto space-y-6 pb-20 md:pb-8">
      {/* Top KPI Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Executive Wallet Card */}
        <div className="lg:col-span-7 rounded-xl bg-obsidian text-on-obsidian border border-white/10 p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-obsidian-muted">
                <Wallet className="w-4 h-4 text-light-primary" />
                <span className="font-mono text-mono-sm uppercase">
                  Solde disponible
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono ${
                    gatewayMode === "live"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-amber-500/20 text-amber-300"
                  }`}
                >
                  <ShieldCheck className="w-3 h-3" />
                  MeSomb {gatewayMode === "live" ? "Live" : "Test"}
                </span>
              </div>
              <p className="font-headline text-display-lg-mobile sm:text-headline-lg tabular-nums mt-1 text-on-obsidian">
                {balance.toLocaleString("fr-FR")} {displayCurrency}
              </p>
              {pendingAmount > 0 && (
                <p className="font-body text-body-sm mt-0.5 tabular-nums text-obsidian-muted">
                  + {pendingAmount.toLocaleString("fr-FR")} {displayCurrency} en attente
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDepositOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-on-obsidian font-label text-label-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                Déposer
              </button>
              <button
                type="button"
                onClick={() => setWithdrawOpen(true)}
                disabled={balance < 500}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors disabled:opacity-40"
              >
                <ArrowUpRight className="w-4 h-4" />
                Retirer
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-1.5">
              {["MTN MoMo", "Orange Money", "CM · CI · BJ"].map((op) => (
                <span
                  key={op}
                  className="px-2.5 py-1 rounded-md bg-white/10 font-mono text-mono-sm text-on-obsidian/90"
                >
                  {op}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setRefreshing(true);
                loadData(true);
              }}
              className="inline-flex items-center gap-1.5 text-xs text-obsidian-muted hover:text-on-obsidian transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Actualiser
            </button>
          </div>
        </div>

        {/* Total Revenue & Fee Policy Card */}
        <div className="lg:col-span-5 p-6 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant flex flex-col justify-between gap-3">
          <div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant uppercase">
              Entrées cumulées
            </span>
            <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums mt-1">
              {totalSalesRevenue.toLocaleString("fr-FR")} {displayCurrency}
            </p>
          </div>
          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low p-3 space-y-1.5 border border-light-outline-variant/40">
            <div className="flex items-center gap-1.5 font-label text-xs text-light-on-surface dark:text-dark-on-surface">
              <Info className="w-3.5 h-3.5 text-light-primary shrink-0" />
              <span>Grille tarifaire AVYlink</span>
            </div>
            <div className="flex justify-between text-xs text-light-on-surface-variant">
              <span>Dépôt / Paiement article</span>
              <strong className="font-mono text-light-on-surface dark:text-dark-on-surface">
                +{Math.round(AVYLINK_DEPOSIT_FEE_RATE * 100)}%
              </strong>
            </div>
            <div className="flex justify-between text-xs text-light-on-surface-variant">
              <span>Retrait vers Mobile Money</span>
              <strong className="font-mono text-rose-accent">
                +{Math.round(AVYLINK_WITHDRAWAL_FEE_RATE * 100)}%
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* Transactions */}
      <section className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-light-primary dark:text-dark-primary" />
            <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Historique des transactions
            </h3>
          </div>
          <span className="font-mono text-mono-sm px-2.5 py-0.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant tabular-nums">
            {transactions.length}
          </span>
        </div>

        {transactions.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-light-outline-variant dark:border-dark-outline-variant rounded-xl">
            <Wallet className="w-10 h-10 text-light-on-surface-variant/40 mx-auto mb-3" />
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Aucune transaction
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
              Vos dépôts, ventes d'articles, pourboires et retraits apparaîtront ici
            </p>
          </div>
        ) : (
          <div className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50">
            {transactions.map((txn) => {
              const txnCurrency = txn.currency === "XAF" ? "FCFA" : txn.currency || "FCFA";
              return (
                <div
                  key={txn.id}
                  className="flex items-center gap-3 py-3.5"
                >
                  <div className="w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-center flex-shrink-0">
                    {getTypeIcon(txn.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {txn.description || txn.type}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-body text-body-sm text-light-on-surface-variant">
                      <span>
                        {new Date(txn.created_at).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      {txn.payment_method && <span>· {txn.payment_method}</span>}
                      {typeof txn.fee_amount === "number" && txn.fee_amount > 0 && (
                        <span className="font-mono text-[11px]">
                          · Frais : {txn.fee_amount.toLocaleString("fr-FR")} {txnCurrency}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 space-y-1">
                    <p
                      className={`font-mono text-mono-md tabular-nums ${
                        txn.amount < 0 ? "text-rose-accent" : "text-success"
                      }`}
                    >
                      {txn.amount > 0 ? "+" : ""}
                      {Number(txn.amount || 0).toLocaleString("fr-FR")} {txnCurrency}
                    </p>
                    <div className="flex items-center justify-end gap-1.5">
                      {txn.status === "pending" && txn.reference && (
                        <button
                          type="button"
                          onClick={() => handleSyncSinglePending(txn)}
                          className="text-[10px] font-mono underline text-light-primary hover:opacity-80"
                        >
                          Vérifier
                        </button>
                      )}
                      {getStatusBadge(txn.status)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Deposit Modal (+2% AVYlink Fee) */}
      <Dialog
        open={depositOpen}
        onOpenChange={(v) => {
          if (!depositing) setDepositOpen(v);
        }}
      >
        <DialogContent className="sm:max-w-md rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-display-lg-mobile">
              Déposer dans le portefeuille
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_DEPOSIT_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDepositAmount(String(preset))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                    depositAmountNum === preset
                      ? "border-light-primary bg-cobalt-soft/60 text-light-primary font-bold"
                      : "border-light-outline-variant/60 text-light-on-surface-variant"
                  }`}
                >
                  {preset.toLocaleString("fr-FR")}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <label className="font-label text-label-sm block">
                Montant à créditer dans votre portefeuille (FCFA) *
              </label>
              <Input
                type="number"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                placeholder="Ex: 5000 (min. 500)"
                className="rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-label text-label-sm block">Pays *</label>
              <div className="grid grid-cols-3 gap-2">
                {COUNTRIES.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setDepositCountry(c.code)}
                    className={`px-2.5 py-2 rounded-xl border-2 text-xs font-medium transition-colors ${
                      depositCountry === c.code
                        ? "border-light-primary bg-cobalt-soft/50 text-light-primary"
                        : "border-light-outline-variant/60 dark:border-dark-outline-variant"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-label text-label-sm block">
                Réseau Mobile Money *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {OPERATORS.map((op) => (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => setDepositService(op.id)}
                    className={`p-3 rounded-xl border-2 font-label text-label-sm transition-colors ${
                      depositService === op.id
                        ? "border-light-primary bg-cobalt-soft/50 text-light-primary"
                        : "border-light-outline-variant/60 dark:border-dark-outline-variant"
                    }`}
                  >
                    {op.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-label text-label-sm block">
                Numéro Mobile Money *
              </label>
              <div className="flex gap-2">
                <div className="flex items-center px-3 rounded-lg border border-light-outline-variant/60 bg-light-surface-container-low text-xs font-mono text-light-on-surface-variant">
                  {selectedDepositCountry?.prefix}
                </div>
                <Input
                  value={depositPhone}
                  onChange={(e) =>
                    setDepositPhone(e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="6XXXXXXXX"
                  className="rounded-lg flex-1"
                  maxLength={15}
                />
              </div>
            </div>

            {depositAmountNum >= 500 && (
              <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/60 p-3 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-light-on-surface-variant">Crédité dans votre Wallet</span>
                  <span className="font-mono font-semibold text-success tabular-nums">
                    +{depositBreakdown.netCredited.toLocaleString("fr-FR")} {displayCurrency}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-light-on-surface-variant">Frais de dépôt AVYlink (+2%)</span>
                  <span className="font-mono text-light-on-surface-variant tabular-nums">
                    +{depositBreakdown.feeAmount.toLocaleString("fr-FR")} {displayCurrency}
                  </span>
                </div>
                <div className="border-t border-light-outline-variant/60 pt-1.5 flex justify-between text-sm">
                  <span className="font-title">Total débité (Mobile Money)</span>
                  <span className="font-mono font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {depositBreakdown.totalToPay.toLocaleString("fr-FR")} {displayCurrency}
                  </span>
                </div>
              </div>
            )}

            {depositing && depositStatusMsg && (
              <p className="text-xs text-center text-light-primary font-medium">
                {depositStatusMsg}
              </p>
            )}

            <Button
              onClick={handleDeposit}
              disabled={depositing || depositAmountNum < 500 || depositPhone.length < 8}
              className="w-full rounded-lg bg-light-primary hover:bg-light-primary-container text-light-on-primary font-label text-label-lg h-11"
            >
              {depositing ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <ArrowDownLeft className="w-4 h-4 mr-2" />
              )}
              Déposer{" "}
              {depositAmountNum >= 500
                ? `${depositBreakdown.totalToPay.toLocaleString("fr-FR")} ${displayCurrency}`
                : ""}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Withdraw Modal (+10% AVYlink Fee) */}
      <Dialog
        open={withdrawOpen}
        onOpenChange={(v) => {
          if (!withdrawing) setWithdrawOpen(v);
        }}
      >
        <DialogContent className="sm:max-w-md rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-display-lg-mobile">
              Retirer des fonds vers Mobile Money
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="text-center py-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant">
              <p className="font-mono text-mono-sm uppercase text-light-on-surface-variant">Solde disponible</p>
              <p className="font-headline text-headline-lg tabular-nums text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {balance.toLocaleString("fr-FR")} {displayCurrency}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="font-label text-label-sm block">
                Nom du propriétaire du compte *
              </label>
              <Input
                value={withdrawRecipientName}
                onChange={(e) => setWithdrawRecipientName(e.target.value)}
                placeholder="Nom complet du titulaire"
                className="rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-label text-label-sm block">Pays *</label>
              <div className="grid grid-cols-3 gap-2">
                {COUNTRIES.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setWithdrawCountry(c.code)}
                    className={`px-2.5 py-2 rounded-xl border-2 text-xs font-medium transition-colors ${
                      withdrawCountry === c.code
                        ? "border-light-primary bg-cobalt-soft/50 text-light-primary"
                        : "border-light-outline-variant/60 dark:border-dark-outline-variant"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-label text-label-sm block">
                Réseau Mobile Money *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {OPERATORS.map((op) => (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => setWithdrawService(op.id)}
                    className={`p-3 rounded-xl border-2 font-label text-label-sm transition-colors ${
                      withdrawService === op.id
                        ? "border-light-primary bg-cobalt-soft/50 text-light-primary"
                        : "border-light-outline-variant/60 dark:border-dark-outline-variant"
                    }`}
                  >
                    {op.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-label text-label-sm block">
                Numéro de téléphone du compte *
              </label>
              <div className="flex gap-2">
                <div className="flex items-center px-3 rounded-lg border border-light-outline-variant/60 bg-light-surface-container-low text-xs font-mono text-light-on-surface-variant">
                  {selectedWithdrawCountry?.prefix}
                </div>
                <Input
                  value={withdrawPhone}
                  onChange={(e) =>
                    setWithdrawPhone(e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="6XXXXXXXX"
                  className="rounded-lg flex-1"
                  maxLength={15}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="font-label text-label-sm block">
                  Montant à retirer *
                </label>
                {balance >= 500 && (
                  <button
                    type="button"
                    onClick={() => setWithdrawAmount(String(Math.floor(balance)))}
                    className="text-xs font-mono text-light-primary hover:underline"
                  >
                    Tout retirer
                  </button>
                )}
              </div>
              <Input
                type="number"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder="Montant en XAF (min. 500)"
                className="rounded-lg"
              />
            </div>

            {withdrawAmountNum >= 500 && (
              <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/60 p-3 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-light-on-surface-variant">Débité de votre Wallet</span>
                  <span className="font-mono tabular-nums">
                    {withdrawBreakdown.grossAmount.toLocaleString("fr-FR")} {displayCurrency}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-light-on-surface-variant">Frais de retrait AVYlink (+10%)</span>
                  <span className="font-mono text-rose-accent tabular-nums">
                    -{withdrawBreakdown.feeAmount.toLocaleString("fr-FR")} {displayCurrency}
                  </span>
                </div>
                <div className="border-t border-light-outline-variant/60 pt-1.5 flex justify-between text-sm">
                  <span className="font-title">Net reçu sur {withdrawService}</span>
                  <span className="font-mono font-bold text-success tabular-nums">
                    {withdrawBreakdown.netPayout.toLocaleString("fr-FR")} {displayCurrency}
                  </span>
                </div>
              </div>
            )}

            {withdrawing && withdrawStatusMsg && (
              <p className="text-xs text-center text-light-primary font-medium">
                {withdrawStatusMsg}
              </p>
            )}

            <Button
              onClick={handleWithdraw}
              disabled={
                withdrawing ||
                withdrawAmountNum < 500 ||
                withdrawAmountNum > balance ||
                withdrawPhone.length < 8 ||
                !withdrawRecipientName.trim()
              }
              className="w-full rounded-lg bg-light-primary hover:bg-light-primary-container text-light-on-primary font-label text-label-lg h-11"
            >
              {withdrawing ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <ArrowUpRight className="w-4 h-4 mr-2" />
              )}
              Retirer{" "}
              {withdrawAmountNum >= 500
                ? `${withdrawBreakdown.netPayout.toLocaleString("fr-FR")} ${displayCurrency} net`
                : ""}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
