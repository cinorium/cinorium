import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Shadi Admin",
    template: "%s | Shadi Admin",
  },
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Isolated admin layout for /shadi-admin.
 * Excludes public agency navigation, footer, and Signals lead-capture popups.
 */
export default function ShadiAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <main
      id="main-content"
      className="min-h-screen w-full bg-[#faf8f5] text-[#0b131e]"
    >
      {children}
    </main>
  );
}
