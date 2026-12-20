import { notFound } from "next/navigation";
import { requireShadiAdmin } from "@/lib/shadi/auth";
import { getInvitationDetailData } from "@/lib/shadi/admin-queries";
import ShadiAdminShell from "@/components/shadi-admin/ShadiAdminShell";
import DbSetupNotice from "@/components/shadi-admin/DbSetupNotice";
import InvitationDetailView from "@/components/shadi-admin/InvitationDetailView";

export const metadata = {
  title: "Invitation Detail",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ShadiAdminInvitationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireShadiAdmin();
  const { id } = await params;

  const { state, errorMessage, invitation, events, linkedInquiries, packages } =
    await getInvitationDetailData(id);

  if (state === "ready" && !invitation) {
    notFound();
  }

  return (
    <ShadiAdminShell userEmail={user.email}>
      <div className="space-y-6">
        <DbSetupNotice state={state} errorMessage={errorMessage} />

        {state === "ready" && invitation && (
          <InvitationDetailView
            initialInvitation={invitation}
            initialEvents={events}
            linkedInquiries={linkedInquiries}
            packages={packages}
          />
        )}
      </div>
    </ShadiAdminShell>
  );
}
