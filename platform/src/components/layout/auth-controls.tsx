import Link from "next/link";
import { LogOut } from "lucide-react";

type Props = { signedIn: boolean; displayName?: string; unread?: number };

export function AuthControls({ signedIn, displayName, unread = 0 }: Props) {
  if (!signedIn) {
    return (
      <>
        <Link className="btn btn--sm btn--ghost" href="/login">Войти</Link>
        <Link className="btn btn--sm" data-testid="header-register" href="/register">Создать аккаунт</Link>
      </>
    );
  }

  return (
    <>
      <Link className="btn btn--sm btn--ghost" href="/dashboard/notifications" aria-label="Уведомления">
        Уведомления{unread > 0 ? ` · ${unread}` : ""}
      </Link>
      <Link className="btn btn--sm btn--light" href="/dashboard" data-testid="header-dashboard">{displayName ?? "Кабинет"}</Link>
      <form action="/api/auth/logout" method="post">
        <button className="btn btn--sm btn--icon" type="submit" aria-label="Выйти" title="Выйти">
          <LogOut size={16} aria-hidden="true" />
        </button>
      </form>
    </>
  );
}
