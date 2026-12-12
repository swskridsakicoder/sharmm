"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDate } from "@/lib/utils";
import type { Report } from "@/types";

type ModerationComment = {
  id: string;
  body: string;
  status: string;
  created_at: string;
  author_name: string;
  profile_name: string;
  profile_slug: string;
  type_slug: string;
};

type ReportRow = Report & { reporter_name: string; comment_body: string | null; profile_name: string | null };

export function ModerationPanel({
  reports, comments,
}: { reports: ReportRow[]; comments: ModerationComment[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState("");

  async function moderate(id: string, status: "visible" | "hidden") {
    setBusyId(id);
    await fetch(`/api/moderation/comment/${id}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setBusyId("");
    router.refresh();
  }

  async function resolve(id: string, status: "resolved" | "dismissed") {
    setBusyId(id);
    await fetch(`/api/moderation/report/${id}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setBusyId("");
    router.refresh();
  }

  const reasonLabel: Record<string, string> = {
    spam: "Спам", abuse: "Оскорбление", offtopic: "Не по теме", other: "Другое",
  };

  return (
    <>
      <section className="panel" style={{ marginBottom: 28 }} data-testid="report-list">
        <div className="eyebrow">Жалобы</div>
        <h2 className="panel__title">Открытые обращения</h2>
        {reports.filter((report) => report.status === "open").map((report) => (
          <article className="moderation-row" key={report.id} data-testid="report-item">
            <div>
              <strong>{reasonLabel[report.reason] ?? report.reason}</strong>
              <p style={{ marginTop: 6 }}>{report.details || "Описание не указано"}</p>
              <div className="eyebrow" style={{ marginTop: 8 }}>
                {report.reporter_name} · {formatDate(report.created_at)}
                {report.comment_body ? ` · «${report.comment_body.slice(0, 80)}»` : ""}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {report.comment_id && (
                <Link className="btn btn--sm btn--ghost" href={`/${comments.find((item) => item.id === report.comment_id)?.type_slug ?? "company"}/${comments.find((item) => item.id === report.comment_id)?.profile_slug ?? ""}#comment-${report.comment_id}`}>
                  К комментарию
                </Link>
              )}
              <button className="btn btn--sm btn--accent" disabled={busyId === report.id} onClick={() => resolve(report.id, "resolved")}>Подтвердить</button>
              <button className="btn btn--sm btn--ghost" disabled={busyId === report.id} onClick={() => resolve(report.id, "dismissed")}>Отклонить</button>
            </div>
          </article>
        ))}
        {!reports.some((report) => report.status === "open") && <div className="empty">Открытых жалоб нет.</div>}
      </section>

      <section className="panel" data-testid="moderation-comment-list">
        <div className="eyebrow">Комментарии</div>
        <h2 className="panel__title">Последние сообщения</h2>
        {comments.map((comment) => (
          <article className="moderation-row" key={comment.id} data-testid="moderation-comment">
            <div style={{ minWidth: 0 }}>
              <div className="eyebrow">{comment.author_name} · {comment.profile_name} · {formatDate(comment.created_at)}</div>
              <p style={{ marginTop: 6, overflowWrap: "anywhere" }}>{comment.body}</p>
              <span className={`tag ${comment.status === "hidden" ? "tag--amber" : ""}`}>{comment.status}</span>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {comment.status === "hidden" ? (
                <button className="btn btn--sm btn--light" disabled={busyId === comment.id} onClick={() => moderate(comment.id, "visible")}>Показать</button>
              ) : (
                <button className="btn btn--sm btn--danger" disabled={busyId === comment.id} onClick={() => moderate(comment.id, "hidden")}>Скрыть</button>
              )}
            </div>
          </article>
        ))}
        {!comments.length && <div className="empty">Комментариев пока нет.</div>}
      </section>
    </>
  );
}
