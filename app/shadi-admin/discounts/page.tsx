import { requireShadiAdmin } from "@/lib/shadi/auth";
import { getDiscountCodesData } from "@/lib/shadi/admin-queries";
import ShadiAdminShell from "@/components/shadi-admin/ShadiAdminShell";
import DbSetupNotice from "@/components/shadi-admin/DbSetupNotice";
import DiscountsManager from "@/components/shadi-admin/DiscountsManager";

export const metadata = {
  title: "Discount Codes",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ShadiAdminDiscountsPage() {
  const user = await requireShadiAdmin();
  const { state, errorMessage, discounts, packages, markets } =
    await getDiscountCodesData();

  return (
    <ShadiAdminShell userEmail={user.email}>
      <div className="space-y-6">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-amber-800">
            Promotional &amp; Referral Codes
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#0b131e]">
            Discount Codes
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-gray-600">
            Inquiries reserve a code; confirming an order redeems it; declining
            releases it. Codes with history cannot be permanently deleted.
          </p>
        </div>

        <DbSetupNotice state={state} errorMessage={errorMessage} />

        {state === "ready" && (
          <DiscountsManager
            initialDiscounts={discounts}
            packages={packages}
            markets={markets}
          />
        )}
      </div>
    </ShadiAdminShell>
  );
}
