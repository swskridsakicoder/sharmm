"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDate } from "@/lib/utils";
import type { Notification } from "@/types";

export function NotificationsPanel({ initialNotifications }: { initialNotifications: Notification[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initialNotifications);

  async function mark(id: string) {
    await fetch(`/api/notifications/${id}`, { method: "POST" });
    setItems((current) => current.map((item) => item.id === id ? { ...item, read_at: new Date().toISOString() } : item));
    router.refresh();
  }

  async function markAll() {
    await fetch("/api/notifications/read-all", { method: "POST" });
    setItems((current) => current.map((item) => ({ ...item, read_at: item.read_at ?? new Date().toISOString() })));
    router.refresh();
  }

  const unread = items.filter((item) => !item.read_at).length;

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <span className="eyebrow">Непрочитано: {unread}</span>
        <button className="btn btn--sm btn--light" onClick={markAll} disabled={!unread} data-testid="mark-all-notifications">Отметить все прочитанными</button>
      </div>
      <div data-testid="notification-list">
        {items.map((item) => {
          const url = typeof item.payload.url === "string" ? item.payload.url : "/dashboard";
          return (
            <article className="notice notification" key={item.id} data-testid="notification-item" data-unread={!item.read_at}>
              <div>
                <strong>{item.title}</strong>
                <p style={{ marginTop: 4 }}>{item.body}</p>
                <div className="eyebrow" style={{ marginTop: 8 }}>{formatDate(item.created_at)}</div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "start" }}>
                <Link className="btn btn--sm btn--ghost" href={url}>Открыть</Link>
                {!item.read_at && <button className="btn btn--sm btn--light" onClick={() => mark(item.id)}>Прочитано</button>}
              </div>
            </article>
          );
        })}
        {!items.length && <div className="empty">Уведомлений пока нет. Они появятся, когда кто-то прокомментирует ваш профиль или ответит вам.</div>}
      </div>
    </>
  );
}
