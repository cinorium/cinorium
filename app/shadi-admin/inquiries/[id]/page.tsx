import { notFound } from "next/navigation";
import { requireShadiAdmin } from "@/lib/shadi/auth";
import { getInquiryDetailData } from "@/lib/shadi/admin-queries";
import ShadiAdminShell from "@/components/shadi-admin/ShadiAdminShell";
import DbSetupNotice from "@/components/shadi-admin/DbSetupNotice";
import InquiryDetailView from "@/components/shadi-admin/InquiryDetailView";

export const metadata = {
  title: "Inquiry Detail",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ShadiAdminInquiryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireShadiAdmin();
  const { id } = await params;

  const {
    state,
    errorMessage,
    inquiry,
    redemption,
    customerHistory,
    invitations,
    packages,
    markets,
  } = await getInquiryDetailData(id);

  if (state === "ready" && !inquiry) {
    notFound();
  }

  return (
    <ShadiAdminShell userEmail={user.email}>
      <div className="space-y-6">
        <DbSetupNotice state={state} errorMessage={errorMessage} />

        {state === "ready" && inquiry && (
          <InquiryDetailView
            initialInquiry={inquiry}
            initialRedemption={redemption}
            customerHistory={customerHistory}
            invitations={invitations}
            packages={packages}
            markets={markets}
          />
        )}
      </div>
    </ShadiAdminShell>
  );
}
