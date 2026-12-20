"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { createShadiBrowserClient } from "@/lib/shadi/supabase/browser";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function ShadiAdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const supabase = createShadiBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError("Invalid email or password.");
        return;
      }

      // Verify server-side admin role & allowlist before redirecting.
      const sessionRes = await fetch("/api/shadi-admin/auth/session", {
        cache: "no-store",
      });

      if (!sessionRes.ok) {
        await supabase.auth.signOut();
        setError("This account is not authorized to access Shadi Admin.");
        return;
      }

      router.push("/shadi-admin");
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please check configuration.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
        >
          {error}
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="shadi-admin-email"
          className="block text-xs font-semibold uppercase tracking-wider text-gray-700"
        >
          Owner Email
        </label>
        <Input
          id="shadi-admin-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="owner@cinorium.com"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="shadi-admin-password"
          className="block text-xs font-semibold uppercase tracking-wider text-gray-700"
        >
          Password
        </label>
        <Input
          id="shadi-admin-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter password"
        />
      </div>

      <Button
        type="submit"
        variant="dark"
        size="lg"
        disabled={isSubmitting}
        className="w-full"
      >
        {isSubmitting ? "Signing in..." : "Sign In"}
      </Button>
    </form>
  );
}
