"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AssetPicker } from "./asset-picker";
import { Field, FormNotice } from "./form-kit";
import type { User } from "@/types";

export function AccountForm({ user }: { user: User }) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(user.display_name);
  const [bio, setBio] = useState(user.bio);
  const [avatar, setAvatar] = useState<string[]>(user.avatar_asset_id ? [user.avatar_asset_id] : []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    const response = await fetch("/api/account", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ displayName, bio, avatarAssetId: avatar[0] ?? null }),
    });
    const data = await response.json();
    if (response.ok) {
      setMessage("Настройки сохранены.");
      router.refresh();
    } else setError(data.error ?? "Не удалось сохранить");
    setBusy(false);
  }

  return (
    <form className="panel" onSubmit={save} data-testid="account-form">
      <FormNotice error={error} message={message} />
      <Field label="Имя" htmlFor="account-name">
        <input id="account-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} required maxLength={80} data-testid="account-name" />
      </Field>
      <Field
        label="Email"
        htmlFor="account-email"
        hint="Email сейчас не меняется. Для смены используйте восстановление пароля."
      >
        <input id="account-email" value={user.email} disabled />
      </Field>
      <Field label="О себе" htmlFor="account-bio">
        <textarea id="account-bio" value={bio} onChange={(event) => setBio(event.target.value)} maxLength={2000} data-testid="account-bio" />
      </Field>
      <AssetPicker value={avatar} onChange={setAvatar} kind="avatar" label="Аватар аккаунта" />
      <button className="btn" style={{ marginTop: 20 }} type="submit" disabled={busy} data-testid="account-save">Сохранить настройки</button>
    </form>
  );
}
