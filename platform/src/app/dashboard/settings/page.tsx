import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { AccountForm } from "@/components/dashboard/account-form";

export default async function DashboardSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/settings");
  return (
    <div>
      <div className="eyebrow" style={{ marginBottom: 12 }}>Настройки</div>
      <h1 className="section__title" style={{ marginBottom: 28 }}>Аккаунт</h1>
      <AccountForm user={user} />
    </div>
  );
}