import { shadiFontVariables } from "@/lib/shadi/fonts";

/**
 * Minimal shared font wrapper for /manahil and its product routes.
 * Intentionally renders NO header or footer so published customer invitations
 * at /manahil/digital-wedding-invitations/[slug] remain 100% isolated from both
 * Cinorium agency chrome and Manahil showroom chrome.
 */
export default function ManahilRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className={shadiFontVariables}>{children}</div>;
}
