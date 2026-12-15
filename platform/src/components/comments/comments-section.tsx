"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CommentNode } from "./comment-node";
type Viewer = { id: string; displayName: string; role: string } | null;
import type { Comment } from "@/types";

/** Обсуждение профиля: форма, сортировка и список комментариев. */
export function CommentsSection({
  profileId, comments, viewer, loginPath,
}: { profileId: string; comments: Comment[]; viewer: Viewer; loginPath: string }) {
  const [items, setItems] = useState<Comment[]>(comments);
  const [ready, setReady] = useState(false);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sort, setSort] = useState<"top" | "new">("top");

  useEffect(() => setReady(true), []);
  useEffect(() => setItems(comments), [comments]);

  const sorted = useMemo(() => {
    const copy = [...items];
    copy.sort((a, b) => sort === "top"
      ? (b.likes ?? 0) - (a.likes ?? 0) || String(a.created_at).localeCompare(String(b.created_at))
      : String(b.created_at).localeCompare(String(a.created_at)));
    return copy;
  }, [items, sort]);

  async function refresh() {
    const response = await fetch(`/api/comments?profileId=${encodeURIComponent(profileId)}`, { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json().catch(() => ({ comments: [] }));
    setItems(data.comments as Comment[]);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready || busy || !body.trim()) return;
    setBusy(true);
    setError("");
    const response = await fetch("/api/comments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ profileId, body }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "Не удалось отправить комментарий");
      return;
    }
    setBody("");
    await refresh();
  }

  return (
    <section className="profile-section" id="comments">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 20, flexWrap: "wrap" }}>
        <h2 className="profile-section__title">Обсуждение <span className="eyebrow" style={{ marginLeft: 8 }}>{items.length}</span></h2>
        <label style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
          Сортировка
          <select value={sort} onChange={(event) => setSort(event.target.value as "top" | "new")} data-testid="comment-sort">
            <option value="top">По лайкам</option>
            <option value="new">Сначала новые</option>
          </select>
        </label>
      </div>

      {viewer ? (
        <form className="panel" onSubmit={submit} style={{ marginBottom: 24 }} data-testid="comment-form">
          <div className="field" style={{ marginBottom: 10 }}>
            <label htmlFor="comment-body">Ваш комментарий</label>
            <textarea id="comment-body" value={body} onChange={(event) => setBody(event.target.value)}
              placeholder="Что вы думаете об этой работе?" maxLength={4000} required data-testid="comment-input" />
          </div>
          {error && <div className="notice notice--error" role="alert" data-testid="comment-error">{error}</div>}
          <button className="btn btn--sm" type="submit" disabled={!ready || busy} data-testid="comment-submit">Опубликовать</button>
        </form>
      ) : (
        <div className="notice" style={{ marginBottom: 24 }}>
          Читать обсуждение можно без авторизации. Чтобы написать комментарий, <Link href={`/login?next=${encodeURIComponent(loginPath)}`} style={{ borderBottom: "1px solid currentColor" }}>войдите в аккаунт</Link>.
        </div>
      )}

      <div data-testid="comment-list">
        {sorted.map((comment) => (
          <CommentNode key={comment.id} comment={comment} viewer={viewer} profileId={profileId} depth={0} ready={ready} onChanged={() => void refresh()} />
        ))}
        {!sorted.length && <div className="empty">Комментариев пока нет. Начните обсуждение первым.</div>}
      </div>
    </section>
  );
}
