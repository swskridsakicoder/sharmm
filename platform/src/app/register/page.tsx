import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { getCurrentUser } from "@/lib/auth/session";
import { safeNext } from "@/lib/utils";

export const metadata: Metadata = { title: "Регистрация", robots: { index: false, follow: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const [params, user] = await Promise.all([searchParams, getCurrentUser()]);
  if (user) redirect(safeNext(params.next));
  return (
    <div className="container-narrow" style={{ paddingBlock: "72px 120px" }}>
      <AuthForm mode="register" next={safeNext(params.next)} />
    </div>
  );
}
