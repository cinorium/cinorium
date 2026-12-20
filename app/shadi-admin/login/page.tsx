import { redirect } from "next/navigation";
import { getShadiAdminUser } from "@/lib/shadi/auth";
import ShadiAdminLoginForm from "./LoginForm";

export const metadata = {
  title: "Sign In",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ShadiAdminLoginPage() {
  const existingAdmin = await getShadiAdminUser();
  if (existingAdmin) {
    redirect("/shadi-admin");
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-md rounded-2xl border-2 border-black bg-white p-8 shadow-sm">
        <div className="mb-6">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-amber-800">
            Cinorium Smart Digital Invitations
          </p>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-[#0b131e]">
            Admin Sign In
          </h1>
          <p className="mt-1.5 text-sm font-light text-gray-600">
            Owner access only. Public registration is disabled.
          </p>
        </div>

        <ShadiAdminLoginForm />
      </div>
    </div>
  );
}
