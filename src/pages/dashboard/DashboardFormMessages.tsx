import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Loader2,
  MessageSquare,
  Mail,
  Calendar,
  Inbox,
} from "lucide-react";
import { firestoreDB as supabase } from "@/lib/db";
import type { Tables } from "@/lib/types";

type Profile = Tables<"profiles">;

interface Props {
  profile: Profile | null;
  onBack: () => void;
}

interface FormSubmission {
  id: string;
  full_name: string | null;
  email: string | null;
  message: string | null;
  submitted_at: string;
}

export default function DashboardFormMessages({ profile, onBack }: Props) {
  const [submissions, setSubmissions] = useState<FormSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    supabase
      .from("form_submissions")
      .select("*")
      .eq("profile_id", profile.id)
      .order("submitted_at", { ascending: false })
      .then(({ data }) => {
        setSubmissions((data as FormSubmission[]) || []);
        setLoading(false);
      });
  }, [profile]);

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-light-primary dark:text-dark-primary hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Retour aux paramètres
      </button>

      <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/80 dark:border-dark-outline-variant p-5 space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
          <div className="w-10 h-10 rounded-xl bg-cobalt-soft text-light-primary flex items-center justify-center shrink-0">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl text-light-on-surface dark:text-dark-on-surface leading-tight">
              Messages reçus
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Soumissions reçues depuis tes blocs formulaire de contact
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-light-primary" />
          </div>
        ) : submissions.length === 0 ? (
          <div className="text-center py-12 rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/40 dark:bg-dark-surface-container-low/40">
            <div className="w-12 h-12 rounded-xl bg-cobalt-soft text-light-primary flex items-center justify-center mx-auto mb-3">
              <Inbox className="w-6 h-6" />
            </div>
            <p className="font-semibold text-sm text-light-on-surface dark:text-dark-on-surface">
              Aucun message pour l&apos;instant
            </p>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 max-w-xs mx-auto">
              Ajoute un bloc Formulaire de contact sur ta page pour recevoir des
              demandes directement ici.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {submissions.map((sub) => (
              <div
                key={sub.id}
                className="p-4 rounded-xl border border-light-outline-variant/70 dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container-low/50 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-light-on-surface dark:text-dark-on-surface">
                      {sub.full_name || "Anonyme"}
                    </p>
                    {sub.email && (
                      <a
                        href={`mailto:${sub.email}`}
                        className="text-xs text-light-primary dark:text-dark-primary hover:underline inline-flex items-center gap-1 mt-0.5"
                      >
                        <Mail className="w-3 h-3" /> {sub.email}
                      </a>
                    )}
                  </div>
                  <div className="inline-flex items-center gap-1 font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                    <Calendar className="w-3 h-3" />
                    {new Date(sub.submitted_at).toLocaleDateString("fr-FR")}
                  </div>
                </div>
                {sub.message && (
                  <p className="text-sm text-light-on-surface dark:text-dark-on-surface bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-3 rounded-lg border border-light-outline-variant/50 dark:border-dark-outline-variant leading-relaxed">
                    {sub.message}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
