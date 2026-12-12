import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Новый пароль", robots: { index: false, follow: false } };

function tokenFrom(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const params = await searchParams;
  return (
    <div className="container-narrow" style={{ paddingBlock: "72px 120px" }}>
      <AuthForm mode="reset" token={tokenFrom(params.token)} />
    </div>
  );
}
