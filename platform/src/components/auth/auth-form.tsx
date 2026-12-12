"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Mode = "login" | "register" | "forgot" | "reset";

const copy: Record<Mode, { title: string; note: string; button: string }> = {
  login: { title: "Вход в аккаунт", note: "Войдите, чтобы создавать профили, проекты и участвовать в обсуждениях.", button: "Войти" },
  register: { title: "Создать аккаунт", note: "Один аккаунт может управлять несколькими профилями на платформе.", button: "Зарегистрироваться" },
  forgot: { title: "Восстановление пароля", note: "Отправим ссылку для установки нового пароля на ваш email.", button: "Отправить ссылку" },
  reset: { title: "Новый пароль", note: "Установите новый пароль для своего аккаунта.", button: "Сохранить пароль" },
};

const endpoints: Record<Mode, string> = {
  login: "/api/auth/login",
  register: "/api/auth/register",
  forgot: "/api/auth/forgot",
  reset: "/api/auth/reset",
};

export function AuthForm({ mode, next = "/dashboard", token = "" }: { mode: Mode; next?: string; token?: string }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const info = copy[mode];

  useEffect(() => setReady(true), []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || busy) return;
    setError("");
    setMessage("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const payload: Record<string, string> = {};
    for (const [key, value] of form.entries()) payload[key] = String(value);
    if (mode === "reset") payload.token = token;

    try {
      const response = await fetch(endpoints[mode], {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error ?? "Не удалось выполнить действие");
        return;
      }
      if (mode === "forgot") {
        setMessage("Если аккаунт с таким email существует, ссылка отправлена. В разработке она также выводится в лог сервера.");
        return;
      }
      const destination = mode === "reset" ? "/login" : next.startsWith("/") ? next : "/dashboard";
      const target = mode === "register"
        ? `${destination}${destination.includes("?") ? "&" : "?"}welcome=1`
        : destination;
      window.location.assign(target);
    } catch {
      setError("Ошибка сети. Повторите попытку.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel auth-panel">
      <div className="eyebrow" style={{ marginBottom: 12 }}>Аккаунт</div>
      <h1 className="auth-title">{info.title}</h1>
      <p style={{ color: "var(--muted)", marginBottom: 28 }}>{info.note}</p>

      {error && <div className="notice notice--error" role="alert" data-testid="auth-error">{error}</div>}
      {message && <div className="notice notice--success" role="status" data-testid="auth-message">{message}</div>}

      <form onSubmit={submit} data-testid={`${mode}-form`}>
        {mode === "register" && (
          <>
            <div className="field">
              <label htmlFor="displayName">Имя</label>
              <input id="displayName" name="displayName" required maxLength={80} autoComplete="name" data-testid="register-name" />
            </div>
            <div className="field">
              <label htmlFor="username">Имя пользователя</label>
              <input id="username" name="username" required pattern="[a-z0-9_-]{3,30}" placeholder="artist_name" autoComplete="username" data-testid="register-username" />
              <span className="field__hint">Латиница, цифры, _ или -. От 3 до 30 символов.</span>
            </div>
          </>
        )}

        {(mode === "login" || mode === "register" || mode === "forgot") && (
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required maxLength={200} autoComplete="email" data-testid={`${mode}-email`} />
          </div>
        )}

        {(mode === "login" || mode === "register" || mode === "reset") && (
          <div className="field">
            <label htmlFor="password">Пароль</label>
            <input id="password" name="password" type="password" required minLength={8} maxLength={128}
              autoComplete={mode === "login" ? "current-password" : "new-password"} data-testid={`${mode}-password`} />
            {mode === "register" && <span className="field__hint">Минимум 8 символов.</span>}
          </div>
        )}

        <button className="btn" style={{ width: "100%", marginTop: 10 }} type="submit" disabled={!ready || busy} data-testid={`${mode}-submit`}>
          {busy ? "Подождите…" : info.button}
        </button>
      </form>

      <div style={{ display: "grid", gap: 8, marginTop: 22, fontSize: 14 }}>
        {mode === "login" && (
          <>
            <Link href="/forgot-password">Забыли пароль?</Link>
            <Link href="/register">Создать аккаунт</Link>
          </>
        )}
        {mode === "register" && <Link href="/login">Уже есть аккаунт? Войти</Link>}
        {(mode === "forgot" || mode === "reset") && <Link href="/login">Вернуться ко входу</Link>}
        <Link href="/catalog">Продолжить без аккаунта</Link>
      </div>
    </div>
  );
}
