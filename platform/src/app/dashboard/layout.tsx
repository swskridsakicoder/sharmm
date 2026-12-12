import { redirect } from "next/navigation";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { getCurrentUser } from "@/lib/auth/session";
import { getNotifications } from "@/lib/data/account";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");
  const notifications = await getNotifications(user.id);
  const unread = notifications.filter((item) => !item.read_at).length;

  return (
    <div className="container">
      <div className="dashboard">
        <DashboardNav isAdmin={user.role === "admin"} unread={unread} />
        <div style={{ minWidth: 0 }}>{children}</div>
      </div>
    </div>
  );
}
