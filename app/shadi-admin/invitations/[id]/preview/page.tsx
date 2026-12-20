import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireShadiAdmin } from "@/lib/shadi/auth";
import { getInvitationDetailData } from "@/lib/shadi/admin-queries";
import InvitationRenderer from "@/components/shadi/InvitationRenderer";

export const metadata = {
  title: "Draft Preview",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ShadiAdminInvitationPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireShadiAdmin();
  const { id } = await params;

  const { state, invitation, events } = await getInvitationDetailData(id);

  if (state !== "ready" || !invitation) {
    notFound();
  }

  return (
    <div>
      <div className="sticky top-0 z-50 flex items-center justify-between gap-3 border-b-2 border-black bg-[#ffb703] px-4 py-2.5 text-xs font-semibold text-[#0b131e]">
        <Link
          href={`/shadi-admin/invitations/${invitation.id}`}
          className="inline-flex items-center gap-1.5 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Editor</span>
        </Link>
        <span className="uppercase tracking-wider">
          Admin Preview ({invitation.publicationStatus})
        </span>
      </div>

      <InvitationRenderer invitation={invitation} events={events} />
    </div>
  );
}
