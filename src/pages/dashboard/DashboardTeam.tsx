import { useState, useEffect } from "react";
import {
  Loader2,
  UserPlus,
  Users,
  Trash2,
  Crown,
  Eye,
  Edit3,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { firestoreDB as supabase } from "@/lib/db";
import type { Tables } from "@/lib/types";

type Profile = Tables<"profiles">;
interface Props {
  profile: Profile | null;
}

const ROLES = [
  {
    value: "admin",
    label: "Admin",
    icon: Crown,
    desc: "Accès complet à toutes les fonctionnalités",
  },
  {
    value: "editor",
    label: "Éditeur",
    icon: Edit3,
    desc: "Peut modifier les liens et le contenu",
  },
  {
    value: "viewer",
    label: "Lecteur",
    icon: Eye,
    desc: "Peut seulement consulter les données",
  },
];

interface TeamMember {
  id: string;
  email: string;
  role: string;
  status?: string;
}

export default function DashboardTeam({ profile }: Props) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("viewer");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!profile) return;
    loadMembers();
  }, [profile]);

  const loadMembers = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from("team_members")
      .select("*")
      .eq("profile_id", profile.id)
      .order("created_at", { ascending: false });
    setMembers((data as TeamMember[]) || []);
    setLoading(false);
  };

  const handleInvite = async () => {
    if (!user || !profile || !inviteEmail.trim()) return;
    setSending(true);
    const { error } = await supabase.from("team_members").insert({
      profile_id: profile.id,
      email: inviteEmail.trim(),
      role: inviteRole,
      invited_by: user.id,
    });
    if (error) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Invitation envoyée",
        description: `${inviteEmail} a été invité en tant que ${inviteRole}.`,
      });
      setInviteEmail("");
      loadMembers();
    }
    setSending(false);
  };

  const handleRemove = async (id: string) => {
    await supabase.from("team_members").delete().eq("id", id);
    toast({ title: "Membre retiré" });
    loadMembers();
  };

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-6 pb-20 md:pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-3xl text-light-on-surface dark:text-dark-on-surface leading-tight">
              Équipe &amp; accès
            </h1>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Invite des collaborateurs à gérer ton profil
            </p>
          </div>
        </div>
        <span className="px-3.5 py-1.5 rounded-full bg-obsidian text-on-obsidian font-mono text-xs font-semibold w-fit">
          {members.length} membre{members.length > 1 ? "s" : ""}
        </span>
      </div>

      {/* Invite form */}
      <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-4">
        <h2 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-light-primary dark:text-dark-primary" />
          Inviter un membre
        </h2>
        <div className="flex gap-2.5 flex-wrap">
          <Input
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="email@exemple.com"
            className="rounded-lg flex-1 min-w-[200px] border-light-outline-variant dark:border-dark-outline-variant"
            type="email"
          />
          <select
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value)}
            className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-sm text-light-on-surface dark:text-dark-on-surface"
          >
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleInvite}
            disabled={sending || !inviteEmail.trim()}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary text-xs font-semibold transition-colors disabled:opacity-60"
          >
            {sending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            Inviter
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          {ROLES.map((role) => (
            <div
              key={role.value}
              className="p-3 rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60"
            >
              <div className="flex items-center gap-1.5 mb-1">
                <role.icon className="w-3.5 h-3.5 text-light-primary dark:text-dark-primary" />
                <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {role.label}
                </span>
              </div>
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {role.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Members list */}
      <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant overflow-hidden">
        <div className="px-5 py-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
          <p className="font-mono text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider">
            Membres de l&apos;équipe
          </p>
        </div>

        {loading ? (
          <div className="p-8 flex justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-light-primary" />
          </div>
        ) : members.length === 0 ? (
          <div className="p-10 text-center">
            <Users className="w-8 h-8 text-light-on-surface-variant/30 mx-auto mb-2" />
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Aucun membre invité pour le moment
            </p>
          </div>
        ) : (
          <div className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant">
            {members.map((member) => {
              const role =
                ROLES.find((r) => r.value === member.role) || ROLES[2];
              const RoleIcon = role.icon;
              return (
                <div
                  key={member.id}
                  className="flex items-center gap-3.5 px-5 py-4"
                >
                  <div className="w-10 h-10 rounded-full bg-cobalt-soft text-light-primary flex items-center justify-center font-bold text-sm shrink-0">
                    {member.email[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                      {member.email}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="inline-flex items-center gap-1 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <RoleIcon className="w-3 h-3" /> {role.label}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          member.status === "pending"
                            ? "bg-amber-soft text-on-amber-accent"
                            : "bg-success-soft text-success"
                        }`}
                      >
                        {member.status === "pending" ? "En attente" : "Actif"}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemove(member.id)}
                    aria-label="Retirer le membre"
                    className="p-2 rounded-full text-light-on-surface-variant hover:text-light-error hover:bg-rose-soft/60 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
