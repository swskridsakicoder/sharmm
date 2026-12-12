"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2 } from "lucide-react";

export function DeleteButton({
  endpoint, id, label = "Удалить", confirmText = "Удалить безвозвратно?", redirectTo, testId,
}: {
  endpoint: string;
  id: string;
  label?: string;
  confirmText?: string;
  redirectTo?: string;
  testId?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (!window.confirm(confirmText)) return;
    setBusy(true);
    setError("");
    const response = await fetch(`${endpoint}?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error ?? "Не удалось удалить");
      setBusy(false);
      return;
    }
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  }

  return (
    <span>
      <button type="button" className="btn btn--sm btn--danger" onClick={remove} disabled={busy} data-testid={testId}>
        <Trash2 size={14} aria-hidden="true" /> {label}
      </button>
      {error && <span className="field__error" role="alert">{error}</span>}
    </span>
  );
}
