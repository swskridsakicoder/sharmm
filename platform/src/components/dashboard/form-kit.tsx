"use client";

import { Plus, Trash2 } from "lucide-react";

export type LinkPair = { label: string; url: string };

/** Общая обёртка поля формы: подпись, контрол, подсказка. */
export function Field({
  label, htmlFor, hint, children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && <span className="field__hint">{hint}</span>}
    </div>
  );
}

/** Пара «название + ссылка» с кнопками добавления и удаления. */
export function LinkRows({
  title, items, onChange,
}: {
  title: string;
  items: LinkPair[];
  onChange: (next: LinkPair[]) => void;
}) {
  return (
    <div style={{ marginTop: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong style={{ fontSize: 14 }}>{title}</strong>
        <button type="button" className="btn btn--sm btn--ghost" onClick={() => onChange([...items, { label: "", url: "" }])}>
          <Plus size={14} aria-hidden="true" /> Добавить
        </button>
      </div>
      {items.map((item, index) => (
        <div className="pair-row" key={index}>
          <input
            aria-label={`${title}: название ${index + 1}`}
            placeholder="Название"
            value={item.label}
            onChange={(event) => onChange(items.map((pair, i) => i === index ? { ...pair, label: event.target.value } : pair))}
          />
          <input
            aria-label={`${title}: ссылка ${index + 1}`}
            placeholder="https://…"
            value={item.url}
            onChange={(event) => onChange(items.map((pair, i) => i === index ? { ...pair, url: event.target.value } : pair))}
          />
          <button
            type="button"
            className="btn btn--sm btn--icon btn--ghost"
            aria-label="Удалить ссылку"
            onClick={() => onChange(items.filter((_, i) => i !== index))}
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}

/** Сообщения об ошибке и успехе в едином оформлении. */
export function FormNotice({ error, message, errorTestId }: { error?: string; message?: string; errorTestId?: string }) {
  return (
    <>
      {error && <div className="notice notice--error" role="alert" data-testid={errorTestId}>{error}</div>}
      {message && <div className="notice notice--success" role="status">{message}</div>}
    </>
  );
}
