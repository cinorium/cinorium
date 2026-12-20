import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireShadiAdmin } from "@/lib/shadi/auth";
import { getInquiriesData } from "@/lib/shadi/admin-queries";
import ShadiAdminShell from "@/components/shadi-admin/ShadiAdminShell";
import DbSetupNotice from "@/components/shadi-admin/DbSetupNotice";
import CreateInvitationForm from "@/components/shadi-admin/CreateInvitationForm";

export const metadata = {
  title: "New Invitation",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function NewShadiInvitationPage() {
  const user = await requireShadiAdmin();
  const { state, errorMessage, inquiries, packages } = await getInquiriesData();

  return (
    <ShadiAdminShell userEmail={user.email}>
      <div className="space-y-6">
        <Link
          href="/shadi-admin/invitations"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-gray-700 hover:text-[#0b131e]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Invitations</span>
        </Link>

        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-amber-800">
            Invitation Builder
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#0b131e]">
            Create New Invitation
          </h1>
        </div>

        <DbSetupNotice state={state} errorMessage={errorMessage} />

        {state === "ready" && (
          <CreateInvitationForm inquiries={inquiries} packages={packages} />
        )}
      </div>
    </ShadiAdminShell>
  );
}
