import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Isolated lightweight layout for individual published invitation pages
 * (/manahil/digital-wedding-invitations/[slug]).
 * Excludes agency navigation, Manahil showroom chrome, footer, structured data,
 * and Signals lead-capture popups. Font variables are inherited from app/manahil/layout.tsx.
 */
export default function DigitalInvitationLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div id="main-content" className="min-h-screen w-full">
      {children}
    </div>
  );
}
