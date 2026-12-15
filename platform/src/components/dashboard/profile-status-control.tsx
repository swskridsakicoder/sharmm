"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const labels = { draft: "Черновик", public: "Публичный", hidden: "Скрыт" } as const;

export function ProfileStatusControl({ profileId, status }: { profileId: string; status: "draft" | "public" | "hidden" }) {
  const [value, setValue] = useState(status);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function change(next: "draft" | "public" | "hidden") {
    setValue(next); setBusy(true);
    const res = await fetch(`/api/profile/${profileId}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }) });
    setBusy(false);
    if (!res.ok) { setValue(status); return; }
    router.refresh();
  }
  return (
    <label className="status-control">
      <span className="sr-only">Статус</span>
      <select value={value} onChange={(e) => change(e.target.value as typeof status)} disabled={busy}>
        {Object.entries(labels).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
      </select>
    </label>
  );
}