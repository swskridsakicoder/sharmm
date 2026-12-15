import type { Metadata } from "next";
import { AccountForm } from "@/components/dashboard/account-form";
import { requirePageUser } from "@/lib/page-auth";

export const metadata: Metadata = { title: "Настройки аккаунта", robots: { index: false, follow: false } };

export default async function SettingsPage() {
  const user = await requirePageUser("/dashboard/settings");
  return (
    <>
      <div className="eyebrow">Аккаунт</div>
      <h1 style={{ fontSize: "clamp(36px, 5vw, 64px)", marginBottom: 10 }}>Настройки</h1>
      <p style={{ color: "var(--muted)", marginBottom: 28 }}>Имя, описание и аватар используются в комментариях и уведомлениях.</p>
      <AccountForm user={user} />
    </>
  );
}
