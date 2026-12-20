import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireShadiAdmin } from "@/lib/shadi/auth";
import { getDashboardData } from "@/lib/shadi/admin-queries";
import { INVITATION_TYPE_LABELS } from "@/lib/shadi/types";
import ShadiAdminShell from "@/components/shadi-admin/ShadiAdminShell";
import DbSetupNotice from "@/components/shadi-admin/DbSetupNotice";
import {
  InquiryStatusBadge,
  PaymentStatusBadge,
} from "@/components/shadi-admin/StatusBadge";

export const metadata = {
  title: "Overview",
  robots: {
    index: false,
    follow: false,
  },
};

function formatCurrencyAmount(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString("en-US")}`;
  }
}

export default async function ShadiAdminPage() {
  const user = await requireShadiAdmin();
  const { state, errorMessage, metrics, recentInquiries } =
    await getDashboardData();

  const statCards = [
    { label: "Total Inquiries", value: metrics.totalInquiries },
    { label: "New Inquiries", value: metrics.newInquiries },
    { label: "Confirmed Orders", value: metrics.confirmedOrders },
    { label: "Paid Orders", value: metrics.paidOrders },
    { label: "Active Invitations", value: metrics.activeInvitations },
    { label: "Expiring (14d)", value: metrics.expiringInvitations },
  ];

  return (
    <ShadiAdminShell userEmail={user.email}>
      <div className="space-y-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-amber-800">
              Cinorium Smart Digital Invitations
            </p>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#0b131e]">
              Owner Dashboard
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/shadi-admin/inquiries"
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-black bg-[#ffb703] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0b131e] hover:bg-amber-400 transition-colors"
            >
              <span>Open Inquiry Register</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/shadi-admin/pricing"
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-gray-800 hover:border-black transition-colors"
            >
              <span>Configure Pricing</span>
            </Link>
          </div>
        </div>

        <DbSetupNotice state={state} errorMessage={errorMessage} />

        {/* Overview KPIs */}
        <section aria-label="Overview Metrics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 sm:gap-4">
          {statCards.map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border-2 border-black bg-white p-4 shadow-2xs"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                {card.label}
              </p>
              <p className="mt-2 font-heading text-2xl sm:text-3xl font-bold text-[#0b131e]">
                {card.value}
              </p>
            </div>
          ))}
        </section>

        {/* Recorded Revenue vs Unpaid Inquiry Value */}
        <section className="rounded-2xl border-2 border-black bg-white p-5 sm:p-6 shadow-2xs">
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-heading text-lg font-bold text-[#0b131e]">
                Recorded Revenue
              </h2>
              <p className="text-xs text-gray-600">
                Sum of actual recorded payments (Paid / Partially Paid), shown
                separately from unpaid quoted inquiry value.
              </p>
            </div>
          </div>

          {metrics.revenueByCurrency.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-200 bg-[#faf8f5] p-4 text-xs sm:text-sm text-gray-600">
              No payment or quoted inquiry amounts recorded yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {metrics.revenueByCurrency.map((item) => (
                <div
                  key={item.currency}
                  className="rounded-xl border border-gray-200 bg-[#fdfbf7] p-4 space-y-2"
                >
                  <span className="inline-block rounded-full border border-gray-200 bg-white px-2.5 py-0.5 text-[11px] font-mono font-semibold text-gray-700">
                    {item.currency}
                  </span>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-gray-500 font-semibold">
                      Confirmed Revenue
                    </p>
                    <p className="font-heading text-xl font-bold text-emerald-800">
                      {formatCurrencyAmount(item.recordedPaid, item.currency)}
                    </p>
                  </div>
                  <div className="border-t border-gray-200 pt-2">
                    <p className="text-[11px] uppercase tracking-wider text-gray-500 font-semibold">
                      Unpaid Quoted Value
                    </p>
                    <p className="text-sm font-semibold text-gray-700">
                      {formatCurrencyAmount(item.unpaidQuoted, item.currency)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Inquiries */}
        <section className="rounded-2xl border-2 border-black bg-white p-5 sm:p-6 shadow-2xs">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-[#0b131e]">
              Recent Inquiries
            </h2>
            <Link
              href="/shadi-admin/inquiries"
              className="text-xs font-semibold text-[#0b131e] hover:underline"
            >
              View all →
            </Link>
          </div>

          {recentInquiries.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-200 bg-[#faf8f5] p-6 text-center text-xs sm:text-sm text-gray-600">
              No inquiries recorded yet. Add your first inquiry from the
              Inquiries register.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-[11px] uppercase tracking-wider text-gray-500">
                    <th className="py-2.5 pr-3">Code</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Type / Package</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Payment</th>
                    <th className="py-2.5 pl-3 text-right">Open</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {recentInquiries.map((inq) => (
                    <tr key={inq.id} className="hover:bg-amber-50/30">
                      <td className="py-3 pr-3 font-mono text-xs font-semibold text-gray-900 whitespace-nowrap">
                        {inq.inquiryCode}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-gray-900">
                          {inq.customerName}
                        </div>
                        <div className="text-xs text-gray-500">
                          {inq.whatsappNumber}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-gray-700">
                        <div>
                          {INVITATION_TYPE_LABELS[inq.invitationType] ??
                            inq.invitationType}
                        </div>
                        <div className="text-gray-500 capitalize">
                          {inq.packageTier} · {inq.themeKey}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <InquiryStatusBadge status={inq.inquiryStatus} />
                      </td>
                      <td className="py-3 px-3">
                        <PaymentStatusBadge status={inq.paymentStatus} />
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <Link
                          href={`/shadi-admin/inquiries/${inq.id}`}
                          className="inline-flex items-center rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-800 hover:bg-[#0b131e] hover:text-white transition-colors"
                        >
                          Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </ShadiAdminShell>
  );
}
