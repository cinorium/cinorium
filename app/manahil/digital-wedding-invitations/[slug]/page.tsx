import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicInvitationBySlug } from "@/lib/shadi/public-queries";
import InvitationRenderer from "@/components/shadi/InvitationRenderer";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { status, invitation } = await getPublicInvitationBySlug(slug);
  const canonicalUrl = `https://www.cinorium.com/manahil/digital-wedding-invitations/${slug}`;

  if (status !== "found" || !invitation) {
    return {
      title: status === "expired" ? "Invitation Expired" : "Invitation Not Found",
      robots: {
        index: false,
        follow: false,
      },
      alternates: {
        canonical: canonicalUrl,
      },
    };
  }

  return {
    title: `${invitation.coupleNames} — ${invitation.heading}`,
    description:
      invitation.subtitle ||
      `Digital wedding invitation for ${invitation.coupleNames}. View event details, maps, calendar download, and WhatsApp RSVP.`,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: invitation.isIndexable
      ? { index: true, follow: true }
      : { index: false, follow: false },
    openGraph: {
      title: `${invitation.coupleNames} — ${invitation.heading}`,
      description:
        invitation.subtitle ||
        `You are invited to celebrate with ${invitation.coupleNames}.`,
      url: canonicalUrl,
      type: "website",
    },
  };
}

export default async function DigitalInvitationPage({ params }: PageProps) {
  const { slug } = await params;
  const { status, invitation, events } = await getPublicInvitationBySlug(slug);

  if (status === "expired") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#fdfbf7] px-6 py-20 text-center text-[#0b131e]">
        <div className="max-w-md space-y-4 rounded-3xl border-2 border-black bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-800">
            Invitation Archived
          </p>
          <h1 className="font-heading text-2xl font-bold">
            This Invitation Has Expired
          </h1>
          <p className="text-sm font-light text-gray-600">
            This event invitation is no longer active. Please contact the host
            directly if you need event details.
          </p>
          <p className="pt-4 border-t border-gray-100 text-xs text-gray-500">
            Made by{" "}
            <a
              href="https://www.cinorium.com"
              className="font-semibold text-[#0b131e] underline underline-offset-4"
            >
              Cinorium
            </a>
          </p>
        </div>
      </div>
    );
  }

  if (status !== "found" || !invitation) {
    notFound();
  }

  return <InvitationRenderer invitation={invitation} events={events} />;
}
