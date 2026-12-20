import React from "react";
import type {
  ShadiInquiryStatus,
  ShadiPaymentStatus,
  ShadiPublicationStatus,
} from "@/lib/shadi/types";
import {
  INQUIRY_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  PUBLICATION_STATUS_LABELS,
} from "@/lib/shadi/types";

const INQUIRY_STYLES: Record<ShadiInquiryStatus, string> = {
  new: "border-blue-300 bg-blue-50 text-blue-800",
  contacted: "border-purple-300 bg-purple-50 text-purple-800",
  confirmed: "border-amber-300 bg-amber-50 text-amber-900",
  paid: "border-emerald-300 bg-emerald-50 text-emerald-900",
  in_progress: "border-indigo-300 bg-indigo-50 text-indigo-800",
  live: "border-emerald-400 bg-emerald-100 text-emerald-950",
  completed: "border-slate-300 bg-slate-100 text-slate-800",
  declined: "border-red-200 bg-red-50 text-red-800",
  cancelled: "border-gray-300 bg-gray-100 text-gray-600",
};

const PAYMENT_STYLES: Record<ShadiPaymentStatus, string> = {
  unpaid: "border-gray-300 bg-gray-100 text-gray-700",
  partial: "border-amber-300 bg-amber-50 text-amber-900",
  paid: "border-emerald-300 bg-emerald-50 text-emerald-900",
  refunded: "border-red-200 bg-red-50 text-red-800",
};

const PUBLICATION_STYLES: Record<ShadiPublicationStatus, string> = {
  draft: "border-gray-300 bg-gray-100 text-gray-700",
  published: "border-emerald-300 bg-emerald-50 text-emerald-900",
  expired: "border-amber-300 bg-amber-50 text-amber-900",
  archived: "border-slate-300 bg-slate-100 text-slate-700",
};

export function InquiryStatusBadge({ status }: { status: ShadiInquiryStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${INQUIRY_STYLES[status] || INQUIRY_STYLES.new}`}
    >
      {INQUIRY_STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function PaymentStatusBadge({
  status,
}: {
  status: ShadiPaymentStatus | null;
}) {
  const effective = status || "unpaid";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${PAYMENT_STYLES[effective] || PAYMENT_STYLES.unpaid}`}
    >
      {PAYMENT_STATUS_LABELS[effective] ?? effective}
    </span>
  );
}

export function PublicationStatusBadge({
  status,
  isExpired,
}: {
  status: ShadiPublicationStatus;
  isExpired?: boolean;
}) {
  const displayStatus: ShadiPublicationStatus =
    status === "published" && isExpired ? "expired" : status;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${PUBLICATION_STYLES[displayStatus]}`}
    >
      {PUBLICATION_STATUS_LABELS[displayStatus]}
    </span>
  );
}
