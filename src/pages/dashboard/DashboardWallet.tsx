import { useState, useEffect } from "react";
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Loader2,
  TrendingUp,
  History,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { firestoreDB as supabase } from "@/lib/db";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const AVYLINK_FEE_RATE = 0.03; // 3%
const MESOMB_FEE_RATE = 0.02; // ~2% estimated

interface Transaction {
  id: string;
  type: string;
  amount: number;
  currency: string;
  status: string;
  description: string | null;
  payment_method: string | null;
  created_at: string;
}

export default function DashboardWallet() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [balance, setBalance] = useState(0);
  const [currency, setCurrency] = useState("XAF");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawPhone, setWithdrawPhone] = useState("");
  const [withdrawService, setWithdrawService] = useState("MTN");
  const [withdrawRecipientName, setWithdrawRecipientName] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);

  useEffect(() => {
    if (!user) return;
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    const { data: wallet } = await supabase
      .from("wallets")
      .select("balance, currency")
      .eq("user_id", user.id)
      .single();

    if (wallet) {
      setBalance(wallet.balance);
      setCurrency(wallet.currency);
    }

    const { data: txns } = await supabase
      .from("transactions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    setTransactions((txns as Transaction[]) || []);
    setLoading(false);
  };

  const withdrawAmountNum = parseInt(withdrawAmount) || 0;
  const avylinkFee = Math.round(withdrawAmountNum * AVYLINK_FEE_RATE);
  const mesombFee = Math.round(withdrawAmountNum * MESOMB_FEE_RATE);
  const feeAmount = avylinkFee + mesombFee;
  const netAmount = withdrawAmountNum - feeAmount;

  const handleWithdraw = async () => {
    if (withdrawAmountNum < 500) {
      toast({ title: "Montant minimum : 500 XAF", variant: "destructive" });
      return;
    }
    if (withdrawAmountNum > balance) {
      toast({ title: "Solde insuffisant", variant: "destructive" });
      return;
    }
    if (!withdrawPhone || withdrawPhone.length < 9) {
      toast({ title: "Numéro invalide", variant: "destructive" });
      return;
    }
    if (!withdrawRecipientName.trim()) {
      toast({ title: "Nom du destinataire requis", variant: "destructive" });
      return;
    }

    setWithdrawing(true);
    try {
      const { data, error } = await supabase.functions.invoke(
        "mesomb-deposit",
        {
          body: {
            userId: user?.id,
            amount: withdrawAmountNum,
            service: withdrawService,
            phone: withdrawPhone,
            recipient_name: withdrawRecipientName.trim(),
          },
        },
      );

      if (error) throw error;

      if (data?.success) {
        toast({ title: data.message || "Retrait initié avec succès" });
        setWithdrawOpen(false);
        setWithdrawAmount("");
        setWithdrawPhone("");
        setWithdrawRecipientName("");
        loadData();
      } else {
        toast({
          title: "Retrait échoué",
          description: data?.error,
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Erreur",
        description: err?.message,
        variant: "destructive",
      });
    } finally {
      setWithdrawing(false);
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
    .filter((t) => t.type === "sale_credit" && t.status === "success")
    .reduce((acc, t) => acc + Number(t.amount || 0), 0);

  const pendingAmount = transactions
    .filter((t) => t.status === "pending" && t.amount > 0)
    .reduce((acc, t) => acc + Number(t.amount || 0), 0);

  const displayCurrency = currency === "XAF" ? "FCFA" : currency;

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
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
            <button
              type="button"
              onClick={() => setWithdrawOpen(true)}
              disabled={balance < 500}
              className="px-5 py-2.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors disabled:opacity-40 shrink-0"
            >
              Retirer les fonds
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-white/10">
            {["Wave", "Orange Money", "MTN MoMo", "Visa"].map((op) => (
              <span
                key={op}
                className="px-2.5 py-1 rounded-md bg-white/10 font-mono text-mono-sm text-on-obsidian/90"
              >
                {op}
              </span>
            ))}
          </div>
        </div>

        {/* Total Revenue */}
        <div className="lg:col-span-5 p-6 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant flex flex-col justify-between gap-3">
          <span className="font-mono text-mono-sm text-light-on-surface-variant uppercase">
            Revenus cumulés
          </span>
          <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {totalSalesRevenue.toLocaleString("fr-FR")} {displayCurrency}
          </p>
          <div className="flex items-center gap-2 font-body text-body-sm text-light-on-surface-variant">
            <Info className="w-4 h-4 text-light-primary shrink-0" />
            <span>
              Commission ventes : <strong>3%</strong> · Retrait : <strong>3% + ~2% MeSomb</strong>
            </span>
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
              Vos ventes, pourboires et retraits apparaîtront ici
            </p>
          </div>
        ) : (
          <div className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50">
            {transactions.map((txn) => (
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
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {new Date(txn.created_at).toLocaleDateString("fr-FR", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {txn.payment_method && ` · ${txn.payment_method}`}
                  </p>
                </div>
                <div className="text-right flex-shrink-0 space-y-1">
                  <p
                    className={`font-mono text-mono-md tabular-nums ${
                      txn.amount < 0 ? "text-rose-accent" : "text-success"
                    }`}
                  >
                    {txn.amount > 0 ? "+" : ""}
                    {txn.amount.toLocaleString("fr-FR")}{" "}
                    {txn.currency === "XAF" ? "FCFA" : txn.currency}
                  </p>
                  <div>{getStatusBadge(txn.status)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Withdraw modal */}
      <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <DialogContent className="sm:max-w-md rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
          <DialogHeader>
            <DialogTitle className="font-display text-display-lg-mobile">
              Retirer des fonds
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
              <label className="font-label text-label-sm block">
                Réseau Mobile Money *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: "MTN", label: "MTN MoMo" },
                  { id: "ORANGE", label: "Orange Money" },
                ].map((op) => (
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
              <Input
                value={withdrawPhone}
                onChange={(e) =>
                  setWithdrawPhone(e.target.value.replace(/\D/g, ""))
                }
                placeholder="6XXXXXXXX"
                className="rounded-lg"
                maxLength={15}
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-label text-label-sm block">
                Montant à retirer *
              </label>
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
                  <span className="text-light-on-surface-variant">Montant demandé</span>
                  <span className="font-mono tabular-nums">
                    {withdrawAmountNum.toLocaleString("fr-FR")} {displayCurrency}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-light-on-surface-variant">Frais AvyLink (3%)</span>
                  <span className="font-mono text-rose-accent tabular-nums">
                    -{avylinkFee.toLocaleString("fr-FR")} {displayCurrency}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-light-on-surface-variant">Frais MeSomb (~2%)</span>
                  <span className="font-mono text-rose-accent tabular-nums">
                    -{mesombFee.toLocaleString("fr-FR")} {displayCurrency}
                  </span>
                </div>
                <div className="border-t border-light-outline-variant/60 pt-1.5 flex justify-between text-sm">
                  <span className="font-title">Vous recevrez</span>
                  <span className="font-mono font-bold text-success tabular-nums">
                    {netAmount.toLocaleString("fr-FR")} {displayCurrency}
                  </span>
                </div>
              </div>
            )}

            <Button
              onClick={handleWithdraw}
              disabled={
                withdrawing ||
                withdrawAmountNum < 500 ||
                !withdrawPhone ||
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
                ? `${withdrawAmountNum.toLocaleString("fr-FR")} ${displayCurrency}`
                : ""}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
