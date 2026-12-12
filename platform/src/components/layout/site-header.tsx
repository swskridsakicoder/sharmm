import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { getNotifications } from "@/lib/data/account";
import { AuthControls } from "./auth-controls";

export async function SiteHeader() {
  const user = await getCurrentUser();
  const notifications = user ? await getNotifications(user.id) : [];
  const unread = notifications.filter((item) => !item.read_at).length;

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link href="/" className="wordmark" aria-label="{sharm} — на главную">
          {"{sharm}"} <span>АРХИВ РАБОТ</span>
        </Link>
        <nav className="main-nav" aria-label="Основная навигация">
          <Link href="/catalog">Каталог</Link>
          <Link href="/catalog?sort=new">Новые</Link>
          <Link href="/catalog?sort=popular">Популярные</Link>
          <Link href="/dashboard">Кабинет</Link>
        </nav>
        <div className="header-actions">
          <AuthControls signedIn={Boolean(user)} displayName={user?.display_name} unread={unread} />
        </div>
      </div>
    </header>
  );
}
