import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { getNotifications } from "@/lib/data/account";
import { AuthControls } from "./auth-controls";

const nav = [
  { href: "/catalog", label: "Каталог" },
  { href: "/catalog?type=company", label: "Компании" },
  { href: "/catalog?type=musician", label: "Музыканты" },
  { href: "/catalog?type=3d-artist", label: "3D-художники" },
];

export async function SiteHeader() {
  const user = await getCurrentUser();
  const notifications = user ? await getNotifications(user.id) : [];
  const unread = notifications.filter((n) => !n.is_read).length;

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link href="/" className="brand" aria-label="{sharm} — на главную">
          <span className="brand__mark">{"{sharm}"}</span>
        </Link>
        <nav className="site-header__nav" aria-label="Основная навигация">
          {nav.map((item) => <Link key={item.href} href={item.href} className="nav-link">{item.label}</Link>)}
        </nav>
        <AuthControls signedIn={Boolean(user)} displayName={user?.display_name} unread={unread} />
      </div>
    </header>
  );
}