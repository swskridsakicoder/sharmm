import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Восстановление пароля", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return (
    <div className="container-narrow" style={{ paddingBlock: "72px 120px" }}>
      <AuthForm mode="forgot" />
    </div>
  );
}
