"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ProfileStatus } from "@/types";

export function ProfileStatusControl({ profileId, status }: { profileId: string; status: ProfileStatus }) {
  const router = useRouter();
  const [value, setValue] = useState<ProfileStatus>(status);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => setReady(true), []);

  async function change(next: ProfileStatus) {
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    const response = await fetch(`/api/profile/${profileId}/status`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (response.ok) setValue(next);
    else setError("Не удалось изменить статус");
    setBusy(false);
    router.refresh();
  }

  return (
    <div>
      <select aria-label="Статус профиля" value={value} disabled={!ready || busy} onChange={(event) => change(event.target.value as ProfileStatus)}
        data-testid={`status-${profileId}`}>
        <option value="draft">Черновик</option>
        <option value="public">Опубликован</option>
        <option value="hidden">Скрыт</option>
      </select>
      {error && <span className="field__error" role="alert">{error}</span>}
    </div>
  );
}
