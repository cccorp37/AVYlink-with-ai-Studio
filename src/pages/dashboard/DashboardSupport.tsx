import { useState, useEffect } from "react";
import {
  Loader2,
  Send,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Shield,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { firestoreDB as supabase } from "@/lib/db";

const STATUS_MAP: Record<
  string,
  { label: string; icon: typeof Clock; color: string }
> = {
  open: {
    label: "Ouvert",
    icon: Clock,
    color: "text-on-amber-accent bg-amber-soft",
  },
  in_progress: {
    label: "En cours",
    icon: AlertCircle,
    color: "text-light-primary bg-cobalt-soft",
  },
  resolved: {
    label: "Résolu",
    icon: CheckCircle2,
    color: "text-success bg-success-soft",
  },
  closed: {
    label: "Fermé",
    icon: CheckCircle2,
    color:
      "text-light-on-surface-variant bg-light-surface-container-low dark:bg-dark-surface-container-low",
  },
};

interface Reply {
  id: string;
  ticket_id: string;
  user_id: string;
  message: string;
  is_admin: boolean;
  created_at: string;
}

interface TicketRow {
  id: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

export default function DashboardSupport() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState("normal");
  const [expandedTicket, setExpandedTicket] = useState<string | null>(null);
  const [replies, setReplies] = useState<Record<string, Reply[]>>({});
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [sendingReply, setSendingReply] = useState<string | null>(null);
  const [loadingReplies, setLoadingReplies] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    loadTickets();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("user-ticket-replies")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "ticket_replies" },
        (payload) => {
          const newReply = payload.new as Reply;
          setReplies((prev) => ({
            ...prev,
            [newReply.ticket_id]: [
              ...(prev[newReply.ticket_id] || []),
              newReply,
            ],
          }));
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const loadTickets = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("support_tickets")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setTickets((data as TicketRow[]) || []);
    setLoading(false);
  };

  const loadReplies = async (ticketId: string) => {
    if (replies[ticketId]) return;
    setLoadingReplies(ticketId);
    const { data } = await supabase
      .from("ticket_replies")
      .select("*")
      .eq("ticket_id", ticketId)
      .order("created_at", { ascending: true });
    setReplies((prev) => ({ ...prev, [ticketId]: (data as Reply[]) || [] }));
    setLoadingReplies(null);
  };

  const toggleExpand = (ticketId: string) => {
    if (expandedTicket === ticketId) {
      setExpandedTicket(null);
    } else {
      setExpandedTicket(ticketId);
      loadReplies(ticketId);
    }
  };

  const sendReplyMsg = async (ticketId: string) => {
    const text = replyText[ticketId]?.trim();
    if (!text || !user) return;
    setSendingReply(ticketId);
    const { error } = await supabase.from("ticket_replies").insert({
      ticket_id: ticketId,
      user_id: user.id,
      message: text,
      is_admin: false,
    } as never);
    if (!error) {
      setReplyText((prev) => ({ ...prev, [ticketId]: "" }));
      toast({ title: "Réponse envoyée" });
    } else {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    }
    setSendingReply(null);
  };

  const handleSubmit = async () => {
    if (!user || !subject.trim() || !message.trim()) return;
    setSending(true);
    const { error } = await supabase.from("support_tickets").insert({
      user_id: user.id,
      subject: subject.trim(),
      message: message.trim(),
      priority,
    });
    if (error) {
      toast({
        title: "Erreur",
        description: "Impossible d'envoyer le ticket.",
        variant: "destructive",
      });
    } else {
      toast({
        title: "Ticket envoyé",
        description: "Notre équipe vous répondra sous 24h.",
      });
      setSubject("");
      setMessage("");
      loadTickets();
    }
    setSending(false);
  };

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-6 pb-20 md:pb-8">
      {/* Header */}
      <div className="flex items-center gap-3 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
        <div className="w-10 h-10 rounded-xl bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0">
          <MessageSquare className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-display text-3xl text-light-on-surface dark:text-dark-on-surface leading-tight">
            Support 24h
          </h1>
          <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Envoie un ticket et suis tes conversations avec notre équipe
          </p>
        </div>
      </div>

      {/* New ticket form */}
      <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-4">
        <h2 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
          Nouveau ticket
        </h2>
        <Input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Sujet du ticket"
          className="rounded-lg border-light-outline-variant dark:border-dark-outline-variant"
        />
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Décrivez votre demande ou problème en détail..."
          rows={4}
          className="w-full px-3.5 py-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm text-light-on-surface dark:text-dark-on-surface resize-none focus:outline-none focus:ring-2 focus:ring-light-primary/25"
        />
        <div className="flex items-center gap-3">
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-xs sm:text-sm"
          >
            <option value="low">Basse priorité</option>
            <option value="normal">Normale</option>
            <option value="high">Haute priorité</option>
            <option value="urgent">Urgente</option>
          </select>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={sending || !subject.trim() || !message.trim()}
            className="ml-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs sm:text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {sending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            Envoyer
          </button>
        </div>
      </div>

      {/* Tickets list */}
      <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant overflow-hidden">
        <div className="px-5 py-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
          <p className="font-mono text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider">
            Mes tickets ({tickets.length})
          </p>
        </div>

        {loading ? (
          <div className="p-8 flex justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-light-primary" />
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Aucun ticket pour le moment
            </p>
          </div>
        ) : (
          <div className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant">
            {tickets.map((ticket) => {
              const status = STATUS_MAP[ticket.status] || STATUS_MAP.open;
              const StatusIcon = status.icon;
              const isExpanded = expandedTicket === ticket.id;
              const ticketReplies = replies[ticket.id] || [];
              const hasAdminReply = ticketReplies.some((r) => r.is_admin);

              return (
                <div key={ticket.id}>
                  <div
                    className="px-5 py-4 hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container-low/50 transition-colors cursor-pointer"
                    onClick={() => toggleExpand(ticket.id)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                            {ticket.subject}
                          </p>
                          {hasAdminReply && (
                            <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-cobalt-soft text-light-primary">
                              Répondu
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 line-clamp-1">
                          {ticket.message}
                        </p>
                        <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2">
                          {new Date(ticket.created_at).toLocaleDateString(
                            "fr-FR",
                            {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            },
                          )}
                          {ticketReplies.length > 0 && (
                            <span className="ml-2 text-light-primary font-semibold">
                              • {ticketReplies.length} message(s)
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${status.color}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {status.label}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-light-on-surface-variant" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-light-on-surface-variant" />
                        )}
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-light-outline-variant/50 dark:border-dark-outline-variant">
                      <div className="px-5 py-3 bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60">
                        <div className="flex items-center gap-2 mb-1.5">
                          <div className="w-6 h-6 rounded-full bg-obsidian text-on-obsidian flex items-center justify-center text-[10px] font-bold">
                            V
                          </div>
                          <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                            Vous
                          </span>
                          <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {new Date(ticket.created_at).toLocaleString(
                              "fr-FR",
                            )}
                          </span>
                        </div>
                        <p className="text-sm text-light-on-surface dark:text-dark-on-surface ml-8 whitespace-pre-wrap">
                          {ticket.message}
                        </p>
                      </div>

                      {loadingReplies === ticket.id ? (
                        <div className="flex justify-center py-4">
                          <Loader2 className="w-4 h-4 animate-spin text-light-primary" />
                        </div>
                      ) : (
                        ticketReplies.map((reply) => (
                          <div
                            key={reply.id}
                            className={`px-5 py-3 ${
                              reply.is_admin
                                ? "bg-cobalt-soft/40 dark:bg-dark-primary-container/20"
                                : "bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60"
                            }`}
                          >
                            <div className="flex items-center gap-2 mb-1.5">
                              {reply.is_admin ? (
                                <>
                                  <div className="w-6 h-6 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center">
                                    <Shield className="w-3 h-3" />
                                  </div>
                                  <span className="text-xs font-semibold text-light-primary dark:text-dark-primary">
                                    Support AvyLink
                                  </span>
                                </>
                              ) : (
                                <>
                                  <div className="w-6 h-6 rounded-full bg-obsidian text-on-obsidian flex items-center justify-center text-[10px] font-bold">
                                    V
                                  </div>
                                  <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                                    Vous
                                  </span>
                                </>
                              )}
                              <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                {new Date(reply.created_at).toLocaleString(
                                  "fr-FR",
                                )}
                              </span>
                            </div>
                            <p className="text-sm text-light-on-surface dark:text-dark-on-surface ml-8 whitespace-pre-wrap">
                              {reply.message}
                            </p>
                          </div>
                        ))
                      )}

                      {ticket.status !== "closed" && (
                        <div className="p-4 border-t border-light-outline-variant/50 dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
                          <div className="flex gap-2">
                            <Textarea
                              value={replyText[ticket.id] || ""}
                              onChange={(e) =>
                                setReplyText((prev) => ({
                                  ...prev,
                                  [ticket.id]: e.target.value,
                                }))
                              }
                              placeholder="Répondre..."
                              className="rounded-lg text-sm min-h-[50px] border-light-outline-variant dark:border-dark-outline-variant"
                              rows={2}
                            />
                            <button
                              type="button"
                              onClick={() => sendReplyMsg(ticket.id)}
                              disabled={
                                sendingReply === ticket.id ||
                                !replyText[ticket.id]?.trim()
                              }
                              className="self-end px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary font-semibold text-xs flex items-center gap-2 disabled:opacity-50 shrink-0"
                            >
                              {sendingReply === ticket.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Send className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
