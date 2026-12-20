import React from "react";
import { AlertTriangle, Database } from "lucide-react";
import type { ShadiDbState } from "@/lib/shadi/types";

interface DbSetupNoticeProps {
  state: ShadiDbState;
  errorMessage?: string;
}

export default function DbSetupNotice({
  state,
  errorMessage,
}: DbSetupNoticeProps) {
  if (state === "ready") return null;

  const isMissingSchema = state === "schema_missing";
  const isUnconfigured = state === "unconfigured";

  return (
    <div
      role="status"
      className="rounded-2xl border-2 border-amber-500 bg-amber-50 p-5 sm:p-6 text-amber-950 shadow-xs"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-white text-amber-700">
          {isMissingSchema ? (
            <Database className="h-5 w-5" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <h2 className="font-heading text-base sm:text-lg font-bold text-amber-950">
            {isUnconfigured
              ? "Supabase Environment Not Configured"
              : isMissingSchema
                ? "Supabase Migrations Required"
                : "Unable to Connect to Supabase"}
          </h2>

          {isUnconfigured ? (
            <p className="text-xs sm:text-sm leading-relaxed text-amber-900">
              Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> (or{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>) to connect the Shadi
              Admin console to your database.
            </p>
          ) : isMissingSchema ? (
            <div className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-amber-900">
              <p>
                One or more <code>shadi_*</code> tables or columns do not exist
                in the connected Supabase database yet. Apply all four
                migrations in order via the Supabase SQL Editor:
              </p>
              <ol className="list-decimal pl-5 font-mono text-xs space-y-0.5">
                <li>supabase/migrations/20261219_shadi_invitations.sql</li>
                <li>supabase/migrations/20261219_shadi_phase2_pricing_and_fields.sql</li>
                <li>supabase/migrations/20261219_shadi_phase3_workflow.sql</li>
                <li>supabase/migrations/20261219_shadi_phase4_discounts_and_events.sql</li>
              </ol>
            </div>
          ) : (
            <p className="text-xs sm:text-sm leading-relaxed text-amber-900">
              An error occurred while querying Supabase. No demo metrics are
              shown.
            </p>
          )}

          {errorMessage && (
            <p className="rounded-lg border border-amber-200 bg-white/80 px-3 py-2 font-mono text-[11px] text-gray-800 break-words">
              {errorMessage}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
