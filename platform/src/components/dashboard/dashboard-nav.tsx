"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/dashboard", label: "Мои профили" },
  { href: "/dashboard/projects", label: "Мои проекты" },
  { href: "/dashboard/materials", label: "Мои материалы" },
  { href: "/dashboard/comments", label: "Мои комментарии" },
  { href: "/dashboard/notifications", label: "Уведомления" },
  { href: "/dashboard/favorites", label: "Избранное" },
  { href: "/dashboard/settings", label: "Настройки аккаунта" },
];

export function DashboardNav({ isAdmin, unread }: { isAdmin: boolean; unread: number }) {
  const pathname = usePathname();
  const items = isAdmin ? [...links, { href: "/dashboard/moderation", label: "Модерация" }] : links;

  return (
    <nav className="dashboard__nav" aria-label="Разделы кабинета">
      <div className="eyebrow" style={{ marginBottom: 10 }}>Личный кабинет</div>
      {items.map((link) => {
        const active = link.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(link.href);
        return (
          <Link key={link.href} href={link.href} className={cn("dashboard__link")} data-active={active}>
            {link.label}{link.href.endsWith("notifications") && unread > 0 ? ` · ${unread}` : ""}
          </Link>
        );
      })}
      <Link className="btn btn--sm btn--accent" style={{ marginTop: 16 }} href="/dashboard/profiles/new" data-testid="create-profile-link">
        Создать профиль
      </Link>
    </nav>
  );
}
