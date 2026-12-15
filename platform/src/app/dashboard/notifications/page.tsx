import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { NotificationsPanel } from "@/components/dashboard/notifications-panel";
import { getNotifications } from "@/lib/data/account";

export default async function DashboardNotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/notifications");
  const notifications = await getNotifications(user.id);
  return (
    <div>
      <div className="eyebrow" style={{ marginBottom: 12 }}>Уведомления</div>
      <h1 className="section__title" style={{ marginBottom: 28 }}>Что нового</h1>
      <NotificationsPanel initialItems={notifications} />
    </div>
  );
}