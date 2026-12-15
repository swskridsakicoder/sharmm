import Link from "next/link";
import { redirect } from "next/navigation";
import { getMyComments } from "@/lib/data/comments";
import { getCurrentUser } from "@/lib/auth/session";
import { formatCompactDate } from "@/lib/utils";

export default async function DashboardCommentsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/comments");
  const comments = await getMyComments(user.id);
  return (
    <div>
      <div className="eyebrow" style={{ marginBottom: 12 }}>Мои комментарии</div>
      <h1 className="section__title" style={{ marginBottom: 28 }}>Где вы участвовали</h1>
      <div className="list">
        {comments.map((comment) => (
          <Link key={comment.id} href={`/${comment.type_slug}/${comment.profile_slug}#comment-${comment.id}`} className="list__row" style={{ alignItems: "start" }}>
            <div>
              <div className="list__title">{comment.profile_name}</div>
              <div style={{ marginTop: 8, color: "var(--muted)" }}>{comment.body.slice(0, 180)}</div>
              <div className="muted" style={{ marginTop: 8 }}>{formatCompactDate(comment.created_at)}{comment.edited_at ? " · изменён" : ""}</div>
            </div>
            <div className="eyebrow">+{comment.likes_count}</div>
          </Link>
        ))}
        {!comments.length && <div className="empty">Вы ещё не оставляли комментарии.</div>}
      </div>
    </div>
  );
}