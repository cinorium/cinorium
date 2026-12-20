"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardList,
  MailOpen,
  Tag,
  TicketPercent,
} from "lucide-react";
import ShadiAdminLogoutButton from "@/app/shadi-admin/LogoutButton";

interface ShadiAdminShellProps {
  userEmail?: string | null;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/shadi-admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/shadi-admin/inquiries", label: "Inquiries", icon: ClipboardList, exact: false },
  { href: "/shadi-admin/invitations", label: "Invitations", icon: MailOpen, exact: false },
  { href: "/shadi-admin/pricing", label: "Packages & Pricing", icon: Tag, exact: false },
  { href: "/shadi-admin/discounts", label: "Discount Codes", icon: TicketPercent, exact: false },
];

export default function ShadiAdminShell({
  userEmail,
  children,
}: ShadiAdminShellProps) {
  const pathname = usePathname() || "/shadi-admin";

  return (
    <div className="min-h-screen bg-[#faf8f5] text-[#0b131e] pb-16">
      <header className="sticky top-0 z-40 w-full border-b-2 border-black bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href="/shadi-admin"
                className="flex items-center gap-2.5 font-heading text-base sm:text-lg font-bold tracking-tight text-[#0b131e]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-black bg-[#ffb703] text-xs font-extrabold text-[#0b131e]">
                  CS
                </span>
                <span className="truncate">Shadi Admin</span>
              </Link>
              {userEmail && (
                <span className="hidden md:inline-block truncate max-w-[220px] rounded-full border border-gray-200 bg-[#faf8f5] px-2.5 py-0.5 text-xs text-gray-600">
                  {userEmail}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <ShadiAdminLogoutButton />
            </div>
          </div>

          <nav
            aria-label="Shadi Admin Navigation"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-[#0b131e] text-white"
                      : "text-gray-700 hover:bg-gray-100 hover:text-[#0b131e]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        {children}
      </div>
    </div>
  );
}
