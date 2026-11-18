import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Link, useLocation, useSearch } from 'wouter';
import {
  BarChart3,
  ChevronDown,
  Home,
  Library,
  LogOut,
  Search,
  User,
  Users,
} from 'lucide-react';

import { useAuth } from '@/lib/auth';
import { storageUrl } from '@/lib/format';
import { cn } from '@/lib/utils';

import { PlayerBar } from '@/features/player/PlayerBar';

const NAV = [
  { href: '/', label: 'Главная', icon: Home },
  { href: '/search', label: 'Поиск', icon: Search },
  { href: '/library', label: 'Библиотека', icon: Library },
  { href: '/artists', label: 'Артисты', icon: Users },
] as const;

function isActive(location: string, href: string): boolean {
  const path = location.split('?')[0] ?? '/';
  if (href === '/') return path === '/';
  return path === href || path.startsWith(`${href}/`);
}

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group inline-flex items-baseline gap-1">
      <span
        className={cn(
          'font-display font-bold tracking-[-0.05em] text-foreground',
          compact ? 'text-lg' : 'text-2xl',
        )}
      >
        тише
      </span>
      <span className="accent-breathe h-1.5 w-1.5 rounded-full bg-primary transition-transform group-hover:scale-125" />
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, loading, openSignIn } = useAuth();
  const [location, navigate] = useLocation();
  const search = useSearch();
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(search);
    setQuery(params.get('q') ?? '');
  }, [search]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.code === 'KeyK') {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    const value = query.trim();
    if (value) navigate(`/search?q=${encodeURIComponent(value)}`);
    else navigate('/search');
  }

  return (
    <div className="min-h-dvh bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-primary focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-primary-foreground"
      >
        К содержимому
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-[248px] flex-col border-r border-border bg-[#0b0d0f] lg:flex">
        <div className="px-6 pb-8 pt-7">
          <Logo />
          <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.24em] text-muted-foreground">
            независимая музыка
          </p>
        </div>

        <nav className="flex-1 px-3" aria-label="Основная навигация">
          <ul className="space-y-0.5">
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = isActive(location, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      'flex items-center gap-3 rounded-sm px-3 py-2.5 text-[13px] transition-colors',
                      active
                        ? 'bg-white/[0.06] font-semibold text-foreground'
                        : 'text-muted-foreground hover:bg-white/[0.03] hover:text-foreground',
                    )}
                  >
                    <Icon size={16} strokeWidth={active ? 2.2 : 1.7} />
                    {item.label}
                    {active ? (
                      <span className="accent-breathe ml-auto h-1 w-1 rounded-full bg-primary" />
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>

          {user ? (
            <>
              <p className="mt-7 px-3 pb-2 font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground">
                Для артистов
              </p>
              <Link
                href="/studio"
                className={cn(
                  'flex items-center gap-3 rounded-sm px-3 py-2.5 text-[13px] transition-colors',
                  isActive(location, '/studio')
                    ? 'bg-white/[0.06] font-semibold text-foreground'
                    : 'text-muted-foreground hover:bg-white/[0.03] hover:text-foreground',
                )}
              >
                <BarChart3 size={16} strokeWidth={1.7} />
                Студия
              </Link>
            </>
          ) : null}
        </nav>

        <div className="border-t border-border p-3">
          {loading ? (
            <div className="skeleton-shimmer h-14 rounded-sm" />
          ) : user ? (
            <div className="flex items-center gap-2.5 px-2 py-2">
              <Link
                href="/profile"
                className="flex min-w-0 flex-1 items-center gap-2.5"
              >
                <Avatar user={user} />
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold">
                    {[user.firstName, user.lastName].filter(Boolean).join(' ') ||
                      user.email}
                  </span>
                  <span className="block truncate font-mono text-[10px] text-muted-foreground">
                    {user.email}
                  </span>
                </span>
              </Link>
              <Link
                href="/profile"
                className="icon-button !h-8 !w-8"
                aria-label="Профиль"
              >
                <User size={14} />
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => openSignIn('register')}
                className="primary-button w-full"
              >
                Создать профиль
              </button>
              <button
                type="button"
                onClick={() => openSignIn('login')}
                className="ghost-button w-full"
              >
                Войти
              </button>
            </div>
          )}
        </div>
      </aside>

      <div className="lg:pl-[248px]">
        {/* Top bar */}
        <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-10">
            <div className="lg:hidden">
              <Logo compact />
            </div>

            <form
              onSubmit={submitSearch}
              className="relative ml-auto w-full max-w-md lg:ml-0"
              role="search"
            >
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Треки, артисты, плейлисты"
                aria-label="Поиск"
                className="!h-9 !py-0 !pl-9 !pr-14 !text-[12px]"
              />
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 border border-border px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground sm:block">
                Ctrl K
              </kbd>
            </form>

            <div className="ml-auto flex items-center gap-2">
              {loading ? null : user ? (
                <UserMenu />
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openSignIn('login')}
                    className="ghost-button !min-h-9 !px-3 !text-[11px]"
                  >
                    Войти
                  </button>
                  <button
                    type="button"
                    onClick={() => openSignIn('register')}
                    className="primary-button !min-h-9 !px-3 !text-[11px]"
                  >
                    Создать профиль
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Mobile nav */}
          <nav className="border-t border-border/70 lg:hidden" aria-label="Навигация">
            <div className="no-scrollbar mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto px-2 py-1.5">
              {NAV.map((item) => {
                const Icon = item.icon;
                const active = isActive(location, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'flex shrink-0 items-center gap-1.5 rounded-sm px-3 py-1.5 text-[11px] transition-colors',
                      active
                        ? 'bg-white/[0.06] font-semibold text-foreground'
                        : 'text-muted-foreground',
                    )}
                  >
                    <Icon size={13} />
                    {item.label}
                  </Link>
                );
              })}
              {user ? (
                <Link
                  href="/studio"
                  className={cn(
                    'flex shrink-0 items-center gap-1.5 rounded-sm px-3 py-1.5 text-[11px]',
                    isActive(location, '/studio')
                      ? 'bg-white/[0.06] font-semibold text-foreground'
                      : 'text-muted-foreground',
                  )}
                >
                  <BarChart3 size={13} />
                  Студия
                </Link>
              ) : null}
            </div>
          </nav>
        </header>

        <main
          id="main"
          className="mx-auto max-w-[1440px] px-4 pb-20 pt-8 sm:px-6 lg:px-10"
        >
          {children}
        </main>
      </div>

      <PlayerBar />
    </div>
  );
}

function Avatar({ user }: { user: { profileImageUrl: string | null; firstName: string | null; email: string | null } }) {
  const src = storageUrl(user.profileImageUrl);
  const label = (user.firstName ?? user.email ?? 'U').slice(0, 1).toUpperCase();

  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-[11px] font-semibold text-muted-foreground">
      {src ? (
        <img src={src} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
      ) : (
        label
      )}
    </span>
  );
}

function UserMenu() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, [open]);

  if (!user) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-full border border-border py-1 pl-1 pr-2.5 transition-colors hover:border-primary/40"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <Avatar user={user} />
        <span className="hidden max-w-[120px] truncate text-[11px] font-semibold sm:block">
          {user.firstName ?? user.email}
        </span>
        <ChevronDown size={12} className="text-muted-foreground" />
      </button>

      {open ? (
        <div
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-52 border border-border bg-[#0f1113] py-1 shadow-2xl rise-in"
          role="menu"
        >
          <Link
            href="/profile"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 text-xs text-muted-foreground transition-colors hover:bg-white/[0.04] hover:text-foreground"
            role="menuitem"
          >
            <User size={14} />
            Профиль
          </Link>
          <Link
            href="/studio"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 text-xs text-muted-foreground transition-colors hover:bg-white/[0.04] hover:text-foreground"
            role="menuitem"
          >
            <BarChart3 size={14} />
            Студия
          </Link>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              void signOut();
            }}
            className="flex w-full items-center gap-2.5 border-t border-border px-3 py-2 text-xs text-muted-foreground transition-colors hover:bg-white/[0.04] hover:text-foreground"
            role="menuitem"
          >
            <LogOut size={14} />
            Выйти
          </button>
        </div>
      ) : null}
    </div>
  );
}
