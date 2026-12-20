import { requireShadiAdmin } from "@/lib/shadi/auth";
import { getInquiriesData } from "@/lib/shadi/admin-queries";
import ShadiAdminShell from "@/components/shadi-admin/ShadiAdminShell";
import DbSetupNotice from "@/components/shadi-admin/DbSetupNotice";
import InquiriesRegister from "@/components/shadi-admin/InquiriesRegister";

export const metadata = {
  title: "Inquiry Register",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ShadiAdminInquiriesPage() {
  const user = await requireShadiAdmin();
  const { state, errorMessage, inquiries, packages, markets } =
    await getInquiriesData();

  return (
    <ShadiAdminShell userEmail={user.email}>
      <div className="space-y-6">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-amber-800">
            Order & Inquiry Register
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#0b131e]">
            Inquiries & Orders
          </h1>
        </div>

        <DbSetupNotice state={state} errorMessage={errorMessage} />

        {state === "ready" && (
          <InquiriesRegister
            initialInquiries={inquiries}
            packages={packages}
            markets={markets}
          />
        )}
      </div>
    </ShadiAdminShell>
  );
}
