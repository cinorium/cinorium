import Link from "next/link";
import { Plus } from "lucide-react";
import { requireShadiAdmin } from "@/lib/shadi/auth";
import { getInvitationsData } from "@/lib/shadi/admin-queries";
import ShadiAdminShell from "@/components/shadi-admin/ShadiAdminShell";
import DbSetupNotice from "@/components/shadi-admin/DbSetupNotice";
import InvitationsList from "@/components/shadi-admin/InvitationsList";

export const metadata = {
  title: "Invitations",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ShadiAdminInvitationsPage() {
  const user = await requireShadiAdmin();
  const { state, errorMessage, invitations } = await getInvitationsData();

  return (
    <ShadiAdminShell userEmail={user.email}>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-amber-800">
              Invitation Management
            </p>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#0b131e]">
              Invitations
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-gray-600">
              Create, edit, preview, publish, expire, and archive invitations
              with timezone-aware event schedules.
            </p>
          </div>
          <Link
            href="/shadi-admin/invitations/new"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border-2 border-black bg-[#ffb703] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0b131e] hover:bg-amber-400 transition-colors"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Invitation</span>
          </Link>
        </div>

        <DbSetupNotice state={state} errorMessage={errorMessage} />

        {state === "ready" && (
          <InvitationsList initialInvitations={invitations} />
        )}
      </div>
    </ShadiAdminShell>
  );
}
