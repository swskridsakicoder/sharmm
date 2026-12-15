"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, UserCircle2, FolderKanban, ImageIcon, MessageSquare, Heart, Bell, Settings, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "Обзор", icon: LayoutDashboard },
  { href: "/dashboard/profiles/new", label: "Создать профиль", icon: UserCircle2 },
  { href: "/dashboard/projects", label: "Мои проекты", icon: FolderKanban },
  { href: "/dashboard/materials", label: "Материалы", icon: ImageIcon },
  { href: "/dashboard/comments", label: "Мои комментарии", icon: MessageSquare },
  { href: "/dashboard/favorites", label: "Избранное", icon: Heart },
  { href: "/dashboard/notifications", label: "Уведомления", icon: Bell },
  { href: "/dashboard/settings", label: "Настройки", icon: Settings },
];

export function DashboardNav({ isAdmin, unread }: { isAdmin: boolean; unread: number }) {
  const path = usePathname();
  return (
    <nav className="dash-nav" aria-label="Личный кабинет">
      {items.map((item) => {
        const active = path === item.href || (item.href !== "/dashboard" && path.startsWith(item.href));
        const Icon = item.icon;
        return (
          <Link key={item.href} href={item.href} className={cn("dash-nav__link", active && "is-active")}>
            <Icon size={18} aria-hidden="true" />
            <span>{item.label}</span>
            {item.href === "/dashboard/notifications" && unread > 0 && <span className="dash-nav__badge">{unread}</span>}
          </Link>
        );
      })}
      {isAdmin && (
        <Link href="/dashboard/moderation" className={cn("dash-nav__link", path.startsWith("/dashboard/moderation") && "is-active")}>
          <Shield size={18} aria-hidden="true" /><span>Модерация</span>
        </Link>
      )}
    </nav>
  );
}

export function AuthControls({ signedIn, displayName, unread }: { signedIn: boolean; displayName?: string; unread: number }) {
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" }).finally(() => { window.location.href = "/"; });
  }
  if (!signedIn) {
    return (
      <div className="auth-controls">
        <Link className="btn btn--ghost" href="/login">Войти</Link>
        <Link className="btn btn--primary" href="/register">Регистрация</Link>
      </div>
    );
  }
  return (
    <div className="auth-controls">
      <Link className="icon-link" href="/dashboard/notifications" aria-label="Уведомления">
        <Bell size={20} aria-hidden="true" />
        {unread > 0 && <span className="icon-link__dot" aria-hidden="true" />}
      </Link>
      <Link className="user-pill" href="/dashboard" aria-label="Личный кабинет">
        <span className="user-pill__avatar">{(displayName || "U").slice(0, 1).toUpperCase()}</span>
        <span className="user-pill__name">{displayName || "Кабинет"}</span>
      </Link>
      <button type="button" className="btn btn--ghost" onClick={logout} disabled={busy}>{busy ? "Выход…" : "Выйти"}</button>
    </div>
  );
}