import type { Metadata } from "next";
import { NotificationsPanel } from "@/components/dashboard/notifications-panel";
import { requirePageUser } from "@/lib/page-auth";
import { getNotifications } from "@/lib/data/account";

export const metadata: Metadata = { title: "Уведомления", robots: { index: false, follow: false } };

export default async function NotificationsPage() {
  const user = await requirePageUser("/dashboard/notifications");
  const notifications = await getNotifications(user.id);
  return (
    <>
      <div className="eyebrow">Активность</div>
      <h1 style={{ fontSize: "clamp(36px, 5vw, 64px)", marginBottom: 28 }}>Уведомления</h1>
      <NotificationsPanel initialNotifications={notifications} />
    </>
  );
}
