import { redirect } from "next/navigation";
import { ModerationPanel } from "@/components/dashboard/moderation-panel";
import { getCurrentUser } from "@/lib/auth/session";
import { getModerationComments, getReports } from "@/lib/data/account";

export default async function DashboardModerationPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/moderation");
  if (user.role !== "admin") redirect("/dashboard");
  const [comments, reports] = await Promise.all([getModerationComments(user.id, user.role), getReports(user.id, user.role)]);
  return (
    <div>
      <div className="eyebrow" style={{ marginBottom: 12 }}>Модерация</div>
      <h1 className="section__title" style={{ marginBottom: 28 }}>Жалобы и комментарии</h1>
      <p className="section__note" style={{ marginBottom: 24 }}>Скрывайте проблемные комментарии и закрывайте жалобы. Доступно только администратору.</p>
      <ModerationPanel initialComments={comments} initialReports={reports} />
    </div>
  );
}