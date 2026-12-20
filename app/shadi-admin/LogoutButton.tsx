"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function ShadiAdminLogoutButton() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogout = async () => {
    setIsLoading(true);
    try {
      await fetch("/api/shadi-admin/auth/logout", { method: "POST" });
    } finally {
      router.push("/shadi-admin/login");
      router.refresh();
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={isLoading}
      onClick={handleLogout}
    >
      {isLoading ? "Signing out..." : "Sign Out"}
    </Button>
  );
}
