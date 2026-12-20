"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import {
  INVITATION_TYPE_LABELS,
  PUBLICATION_STATUS_LABELS,
  type ShadiInvitationListItem,
  type ShadiPublicationStatus,
} from "@/lib/shadi/types";
import { Input } from "@/components/ui/input";
import { PublicationStatusBadge } from "./StatusBadge";

interface InvitationsListProps {
  initialInvitations: ShadiInvitationListItem[];
}

export default function InvitationsList({
  initialInvitations,
}: InvitationsListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [nowTs] = useState(() => Date.now());

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialInvitations.filter((inv) => {
      if (statusFilter !== "all" && inv.publicationStatus !== statusFilter) {
        return false;
      }
      if (q) {
        const hit =
          inv.slug.toLowerCase().includes(q) ||
          inv.coupleNames.toLowerCase().includes(q) ||
          (inv.linkedCustomerName?.toLowerCase().includes(q) ?? false) ||
          (inv.linkedInquiryCode?.toLowerCase().includes(q) ?? false);
        if (!hit) return false;
      }
      return true;
    });
  }, [initialInvitations, searchQuery, statusFilter]);

  return (
    <div className="rounded-2xl border-2 border-black bg-white p-4 sm:p-5 shadow-2xs space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
            aria-hidden="true"
          />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search slug, couple names, or customer..."
            className="pl-10"
            aria-label="Search invitations"
          />
        </div>

        <select
          aria-label="Filter by publication status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-12 rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
        >
          <option value="all">All Statuses</option>
          {(Object.keys(PUBLICATION_STATUS_LABELS) as ShadiPublicationStatus[]).map(
            (st) => (
              <option key={st} value={st}>
                {PUBLICATION_STATUS_LABELS[st]}
              </option>
            )
          )}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-gray-200 bg-[#faf8f5] p-10 text-center">
          <p className="font-heading text-base font-bold text-gray-900">
            No invitations found
          </p>
          <p className="mt-1 text-xs text-gray-600">
            Invitation records will appear here once created in the database.
            Full invitation editor is planned for a later phase.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b-2 border-black/10 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                <th className="py-3 pr-3">Couple / Slug</th>
                <th className="py-3 px-3">Type / Package</th>
                <th className="py-3 px-3">Events</th>
                <th className="py-3 px-3">Timezone</th>
                <th className="py-3 px-3">Expiry</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((inv) => (
                <tr key={inv.id} className="hover:bg-amber-50/30">
                  <td className="py-3.5 pr-3">
                    <div className="font-semibold text-gray-900">
                      {inv.coupleNames}
                    </div>
                    <div className="font-mono text-xs text-gray-500">
                      /manahil/digital-wedding-invitations/{inv.slug}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-xs">
                    <div className="font-medium text-gray-900">
                      {INVITATION_TYPE_LABELS[inv.invitationType] ??
                        inv.invitationType}
                    </div>
                    <div className="text-gray-500 capitalize">
                      {inv.packageTier} · {inv.themeKey}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 font-mono text-xs text-gray-800">
                    {inv.eventCount}
                  </td>
                  <td className="py-3.5 px-3 font-mono text-xs text-gray-600 whitespace-nowrap">
                    {inv.timezone}
                  </td>
                  <td className="py-3.5 px-3 text-xs text-gray-600 whitespace-nowrap">
                    {inv.expiresAt ? inv.expiresAt.slice(0, 10) : "None"}
                  </td>
                  <td className="py-3.5 px-3">
                    <PublicationStatusBadge
                      status={inv.publicationStatus}
                      isExpired={
                        Boolean(inv.expiresAt) &&
                        Date.parse(inv.expiresAt as string) <= nowTs
                      }
                    />
                  </td>
                  <td className="py-3.5 px-3 text-xs text-gray-700">
                    {inv.linkedCustomerName ? (
                      <div>
                        <div className="font-medium">{inv.linkedCustomerName}</div>
                        <div className="font-mono text-[11px] text-gray-500">
                          {inv.linkedInquiryCode}
                        </div>
                      </div>
                    ) : (
                      <span className="text-gray-400">Unlinked</span>
                    )}
                  </td>
                  <td className="py-3.5 pl-3 text-right">
                    <Link
                      href={`/shadi-admin/invitations/${inv.id}`}
                      className="inline-flex items-center rounded-xl bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-800 hover:bg-[#0b131e] hover:text-white transition-colors"
                    >
                      Manage
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
