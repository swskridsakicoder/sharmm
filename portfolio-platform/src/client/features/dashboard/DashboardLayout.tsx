import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import {
  FolderKanban,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '@/client/lib/auth';
import { Button, cn } from '@/client/components/ui';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Портфолио', icon: LayoutDashboard },
  { href: '/dashboard/projects', label: 'Проекты', icon: FolderKanban },
  { href: '/dashboard/templates', label: 'Мои шаблоны', icon: LayoutTemplate },
  { href: '/dashboard/settings', label: 'Настройки', icon: Settings },
] as const;

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function DashboardLayout({
  children,
  title,
  subtitle,
  actions,
}: {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  const [location, navigate] = useLocation();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  function isActive(href: string): boolean {
    return href === '/dashboard' ? location === '/dashboard' : location.startsWith(href);
  }

  async function handleLogout() {
    setMenuOpen(false);
    try {
      await logout();
      navigate('/');
    } catch {
      navigate('/');
    }
  }

  return (
    <div className="min-h-screen bg-ink-950 text-paper">
      {mobileOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Закрыть меню"
        />
      ) : null}

      <aside
        className={cn(
          'pf-panel fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/8 px-4 py-6 transition-transform duration-200 lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="mb-8 flex items-center justify-between px-2">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
              <Sparkles size={18} />
            </span>
            <span className="font-display text-base font-bold tracking-tight">Portfolio Studio</span>
          </Link>
          <button
            type="button"
            className="text-white/45 lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Закрыть меню"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-violet-500/15 text-violet-200'
                    : 'text-white/50 hover:bg-white/5 hover:text-white',
                )}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3">
          <Link
            href="/templates"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2 rounded-xl border border-violet-400/20 bg-violet-400/10 px-3 py-2.5 text-xs font-semibold text-violet-200 transition-colors hover:bg-violet-400/20"
          >
            <LayoutTemplate size={16} /> Библиотека шаблонов
          </Link>
          <div className="border-t border-white/8 pt-4 text-[11px] leading-relaxed text-white/25">
            Создавайте, публикуйте и развивайте своё портфолио.
          </div>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="pf-glass sticky top-0 z-20 flex min-h-16 items-center gap-4 border-b border-white/8 px-4 py-3 sm:px-6 lg:px-8">
          <button
            type="button"
            className="text-white/60 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Открыть меню"
          >
            <Menu size={22} />
          </button>

          <div className="min-w-0 flex-1">
            {title ? <h1 className="truncate font-display text-lg font-bold sm:text-xl">{title}</h1> : null}
            {subtitle ? <p className="mt-0.5 truncate text-xs text-white/40">{subtitle}</p> : null}
          </div>

          {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              className="flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.03] py-1 pl-1 pr-2 text-xs transition-colors hover:bg-white/8"
              aria-label="Меню пользователя"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-mint-brand text-[11px] font-bold text-white">
                {initials(user?.displayName ?? user?.email ?? 'ПС')}
              </span>
              <span className="hidden max-w-32 truncate text-white/70 sm:block">
                {user?.displayName ?? user?.email ?? 'Гость'}
              </span>
            </button>

            {menuOpen ? (
              <div className="pf-panel absolute right-0 top-full z-30 mt-2 w-60 rounded-xl p-2 shadow-2xl">
                <div className="border-b border-white/8 px-2 pb-2 pt-1">
                  <p className="truncate text-xs font-semibold text-white/80">{user?.displayName ?? 'Гость'}</p>
                  <p className="truncate text-[11px] text-white/40">{user?.email ?? ''}</p>
                </div>
                <Link
                  href="/dashboard/settings"
                  onClick={() => setMenuOpen(false)}
                  className="mt-1 flex items-center gap-2 rounded-lg px-2 py-2 text-xs text-white/60 hover:bg-white/5 hover:text-white"
                >
                  <Settings size={15} /> Настройки профиля
                </Link>
                <Button
                  variant="subtle"
                  onClick={() => void handleLogout()}
                  className="mt-1 w-full justify-start !px-2 !py-2 text-xs text-rose-300"
                >
                  <LogOut size={15} /> Выйти
                </Button>
              </div>
            ) : null}
          </div>
        </header>

        <main className="pf-scroll mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
