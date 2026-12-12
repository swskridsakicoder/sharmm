import Link from "next/link";
import type { Metadata } from "next";
import { requirePageUser } from "@/lib/page-auth";
import { getMyComments } from "@/lib/data/comments";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Мои комментарии", robots: { index: false, follow: false } };

export default async function CommentsPage() {
  const user = await requirePageUser("/dashboard/comments");
  const comments = await getMyComments(user.id);
  return (
    <>
      <div className="eyebrow">Обсуждения</div>
      <h1 style={{ fontSize: "clamp(36px, 5vw, 64px)", marginBottom: 24 }}>Мои комментарии</h1>
      <div data-testid="my-comments">
        {comments.map((comment) => (
          <article className="notice" key={comment.id} style={{ marginBottom: 12 }}>
            <p>{comment.body}</p>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 12 }}>
              <Link className="eyebrow" href={`/${comment.type_slug}/${comment.profile_slug}#comment-${comment.id}`}>{comment.profile_name}</Link>
              <span className="eyebrow">{formatDate(comment.created_at)} · {comment.status}</span>
            </div>
          </article>
        ))}
        {!comments.length && <div className="empty">Вы ещё не оставляли комментарии.</div>}
      </div>
    </>
  );
}
