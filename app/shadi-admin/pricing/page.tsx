import { requireShadiAdmin } from "@/lib/shadi/auth";
import { getPricingConfigData } from "@/lib/shadi/admin-queries";
import ShadiAdminShell from "@/components/shadi-admin/ShadiAdminShell";
import DbSetupNotice from "@/components/shadi-admin/DbSetupNotice";
import PricingManager from "@/components/shadi-admin/PricingManager";

export const metadata = {
  title: "Packages & Pricing",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ShadiAdminPricingPage() {
  const user = await requireShadiAdmin();
  const { state, errorMessage, packages, markets, prices } =
    await getPricingConfigData();

  return (
    <ShadiAdminShell userEmail={user.email}>
      <div className="space-y-6">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-amber-800">
            Configurable Pricing Foundation
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#0b131e]">
            Packages & Market Pricing
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-gray-600">
            Pakistan PKR defaults are pre-seeded in the migration. International
            markets remain disabled with blank prices until you approve and set
            them manually.
          </p>
        </div>

        <DbSetupNotice state={state} errorMessage={errorMessage} />

        {state === "ready" && (
          <PricingManager
            initialPackages={packages}
            initialMarkets={markets}
            initialPrices={prices}
          />
        )}
      </div>
    </ShadiAdminShell>
  );
}
