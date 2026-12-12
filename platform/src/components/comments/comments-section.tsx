"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Flag, Heart, MessageCircle, ThumbsDown, Trash2 } from "lucide-react";
import { formatDate } from "@/lib/utils";
import type { Comment } from "@/types";

type Viewer = { id: string; displayName: string; role: string } | null;

function CommentNode({
  comment, viewer, profileId, depth, ready, onChanged,
}: {
  comment: Comment;
  viewer: Viewer;
  profileId: string;
  depth: number;
  ready: boolean;
  onChanged: () => void;
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyBody, setReplyBody] = useState("");
  const [editing, setEditing] = useState(false);
  const [editBody, setEditBody] = useState(comment.body);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(method: "POST" | "PATCH" | "DELETE", body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    const response = await fetch("/api/comments", {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "Ошибка");
      return false;
    }
    return true;
  }

  async function submitReply(event: React.FormEvent) {
    event.preventDefault();
    if (!ready || !replyBody.trim()) return;
    if (await send("POST", { profileId, parentId: comment.id, body: replyBody })) {
      setReplyBody("");
      setReplyOpen(false);
      onChanged();
    }
  }

  async function saveEdit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready || !editBody.trim()) return;
    if (await send("PATCH", { id: comment.id, body: editBody })) {
      setEditing(false);
      onChanged();
    }
  }

  async function remove() {
    if (!ready || !window.confirm("Удалить ваш комментарий?")) return;
    if (await send("DELETE", { id: comment.id })) onChanged();
  }

  async function react(value: 1 | -1) {
    if (!ready || busy) return;
    const response = await fetch(`/api/comments/${comment.id}/reaction`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ value }),
    });
    if (response.ok) onChanged();
  }

  async function report() {
    if (!ready) return;
    const reason = window.prompt("Причина жалобы: spam, abuse, offtopic или other", "spam");
    if (!reason || !["spam", "abuse", "offtopic", "other"].includes(reason)) return;
    const details = window.prompt("Дополнительные детали (необязательно)") ?? "";
    const response = await fetch(`/api/comments/${comment.id}/report`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reason, details }),
    });
    if (response.ok) window.alert("Жалоба отправлена администрации.");
    else window.alert("Не удалось отправить жалобу.");
  }

  const isMine = viewer?.id === comment.user_id;
  const canModerate = viewer?.role === "admin";
  const initial = (comment.author_name ?? "?").slice(0, 1).toUpperCase();

  return (
    <article className="comment" id={`comment-${comment.id}`} data-testid="comment-item" style={depth ? { marginTop: 6 } : undefined}>
      <div className="comment__avatar">
        {comment.author_avatar ? <img src={`/api/media/${comment.author_avatar}`} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : initial}
      </div>
      <div style={{ minWidth: 0 }}>
        <div className="comment__head">
          <span className="comment__author">{comment.author_name ?? "Пользователь"}</span>
          <span className="eyebrow">@{comment.author_username ?? "user"}</span>
          <span className="eyebrow">{formatDate(comment.created_at)}</span>
          {comment.edited_at && <span className="eyebrow">изменено</span>}
          {comment.status !== "visible" && <span className="tag tag--amber">{comment.status === "hidden" ? "Скрыт модератором" : "Удалён"}</span>}
        </div>

        {editing ? (
          <form onSubmit={saveEdit} style={{ marginTop: 10 }}>
            <textarea value={editBody} onChange={(event) => setEditBody(event.target.value)} maxLength={4000} aria-label="Редактирование комментария" />
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button className="btn btn--sm" type="submit" disabled={!ready || busy}>Сохранить</button>
              <button className="btn btn--sm btn--ghost" type="button" onClick={() => setEditing(false)}>Отмена</button>
            </div>
          </form>
        ) : (
          <p className="comment__body">{comment.body}</p>
        )}

        {error && <div className="notice notice--error" role="alert">{error}</div>}

        <div className="comment__actions">
          <button type="button" className="comment__action" onClick={() => react(1)} disabled={!viewer || !ready || busy} aria-label="Лайк" data-testid="comment-like">
            <Heart size={13} fill={comment.my_reaction === 1 ? "currentColor" : "none"} aria-hidden="true" /> {comment.likes ?? 0}
          </button>
          <button type="button" className="comment__action" onClick={() => react(-1)} disabled={!viewer || !ready || busy} aria-label="Дизлайк" data-testid="comment-dislike">
            <ThumbsDown size={13} fill={comment.my_reaction === -1 ? "currentColor" : "none"} aria-hidden="true" /> {comment.dislikes ?? 0}
          </button>
          {viewer && <button type="button" className="comment__action" onClick={() => setReplyOpen((open) => !open)} disabled={!ready} data-testid="reply-button">
            <MessageCircle size={13} aria-hidden="true" /> Ответить
          </button>}
          {isMine && <button type="button" className="comment__action" onClick={() => setEditing(true)} disabled={!ready} data-testid="comment-edit">Изменить</button>}
          {isMine && <button type="button" className="comment__action" onClick={remove} disabled={!ready} data-testid="comment-delete">
            <Trash2 size={13} aria-hidden="true" /> Удалить
          </button>}
          {viewer && !isMine && <button type="button" className="comment__action" onClick={report} disabled={!ready} data-testid="comment-report">
            <Flag size={13} aria-hidden="true" /> Пожаловаться
          </button>}
          {canModerate && <Link className="comment__action" href="/dashboard/moderation">Модерация</Link>}
        </div>

        {replyOpen && (
          <form onSubmit={submitReply} style={{ marginTop: 14 }} data-testid="reply-form">
            <textarea value={replyBody} onChange={(event) => setReplyBody(event.target.value)} placeholder={`Ответить ${comment.author_name ?? "пользователю"}…`}
              maxLength={4000} aria-label="Текст ответа" data-testid="reply-input" />
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button className="btn btn--sm" type="submit" disabled={!ready || busy} data-testid="reply-submit">Отправить ответ</button>
              <button className="btn btn--sm btn--ghost" type="button" onClick={() => setReplyOpen(false)}>Отмена</button>
            </div>
          </form>
        )}

        {comment.replies && comment.replies.length > 0 && (
          <div className="comment__replies">
            {comment.replies.map((reply) => (
              <CommentNode key={reply.id} comment={reply} viewer={viewer} profileId={profileId} depth={depth + 1} ready={ready} onChanged={onChanged} />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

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
