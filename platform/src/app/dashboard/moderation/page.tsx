import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { ModerationPanel } from "@/components/dashboard/moderation-panel";
import { requirePageUser } from "@/lib/page-auth";
import { getModerationComments, getReports } from "@/lib/data/account";

export const metadata: Metadata = { title: "Модерация", robots: { index: false, follow: false } };

export default async function ModerationPage() {
  const user = await requirePageUser("/dashboard/moderation");
  if (user.role !== "admin") redirect("/dashboard");
  const [reports, comments] = await Promise.all([getReports(user.id), getModerationComments(user.id)]);
  return (
    <>
      <div className="eyebrow">Администрация</div>
      <h1 style={{ fontSize: "clamp(36px, 5vw, 64px)", marginBottom: 10 }}>Модерация</h1>
      <p style={{ color: "var(--muted)", marginBottom: 28 }}>Жалобы и комментарии. Владельцы профилей не могут удалять чужие сообщения.</p>
      <ModerationPanel reports={reports} comments={comments} />
    </>
  );
}
