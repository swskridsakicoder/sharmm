import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Eye, EyeOff, Loader2, Sparkles, X } from 'lucide-react';

import { api, ApiError } from '@/lib/api';
import { useToast } from '@/lib/toast';
import type { AuthUser } from '@/lib/types';

type Mode = 'login' | 'register';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  signInOpen: boolean;
  openSignIn: (mode?: Mode) => void;
  closeSignIn: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (body: {
    email: string;
    password: string;
    firstName?: string;
  }) => Promise<void>;
  signInDemo: (email?: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [signInOpen, setSignInOpen] = useState(false);
  const [initialMode, setInitialMode] = useState<Mode>('login');
  const queryClient = useQueryClient();

  const refresh = useCallback(async () => {
    try {
      const { user: nextUser } = await api.me();
      setUser(nextUser);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const acceptUser = useCallback(
    (nextUser: AuthUser) => {
      // Never show one account's cached data to another account.
      queryClient.clear();
      setUser(nextUser);
      setSignInOpen(false);
    },
    [queryClient],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { user: nextUser } = await api.login(email, password);
      acceptUser(nextUser);
    },
    [acceptUser],
  );

  const signUp = useCallback(
    async (body: { email: string; password: string; firstName?: string }) => {
      const { user: nextUser } = await api.register(body);
      acceptUser(nextUser);
    },
    [acceptUser],
  );

  const signInDemo = useCallback(
    async (email?: string) => {
      const { user: nextUser } = await api.devLogin(email);
      acceptUser(nextUser);
    },
    [acceptUser],
  );

  const signOut = useCallback(async () => {
    await api.logout().catch(() => undefined);
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  const openSignIn = useCallback((mode: Mode = 'login') => {
    setInitialMode(mode);
    setSignInOpen(true);
  }, []);

  const closeSignIn = useCallback(() => setSignInOpen(false), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      signInOpen,
      openSignIn,
      closeSignIn,
      signIn,
      signUp,
      signInDemo,
      signOut,
      refresh,
    }),
    [user, loading, signInOpen, openSignIn, closeSignIn, signIn, signUp, signInDemo, signOut, refresh],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      {signInOpen ? <AuthDialog initialMode={initialMode} /> : null}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return context;
}

interface DemoAccount {
  email: string;
  name: string;
}

function AuthDialog({ initialMode }: { initialMode: Mode }) {
  const { closeSignIn, signIn, signUp, signInDemo } = useAuth();
  const { notify } = useToast();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [accounts, setAccounts] = useState<DemoAccount[] | null>(null);
  const [demoAvailable, setDemoAvailable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [pendingDemo, setPendingDemo] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .authMethods()
      .then((methods) => {
        if (cancelled) return;
        setDemoAvailable(methods.demo);
        if (methods.demo) {
          api
            .accounts()
            .then(({ accounts: list }) => {
              if (!cancelled) setAccounts(list);
            })
            .catch(() => {
              if (!cancelled) setAccounts([]);
            });
        }
      })
      .catch(() => {
        if (!cancelled) setDemoAvailable(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    const focusable = () =>
      Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      );

    // Focus the email field, not the close button that happens to be first in
    // the DOM: keyboard users should land directly in the form.
    const emailField = dialog?.querySelector<HTMLElement>('#auth-email');
    (emailField ?? focusable()[0])?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeSignIn();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      previous?.focus?.();
    };
  }, [closeSignIn]);

  useEffect(() => {
    setError(null);
    setShowPassword(false);
  }, [mode]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim().toLowerCase();
    const password = String(form.get('password') ?? '');
    const firstName = String(form.get('firstName') ?? '').trim();

    if (!email.includes('@')) {
      setError('Введите корректный email');
      return;
    }
    if (mode === 'register' && password.length < 8) {
      setError('Пароль должен содержать минимум 8 символов');
      return;
    }
    if (mode === 'login' && password.length === 0) {
      setError('Введите пароль');
      return;
    }

    setPending(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
        notify('С возвращением в тише.');
      } else {
        await signUp({
          email,
          password,
          firstName: firstName || undefined,
        });
        notify('Профиль создан. Добро пожаловать!');
      }
    } catch (cause) {
      setError(
        cause instanceof ApiError || cause instanceof Error
          ? cause.message
          : 'Не удалось выполнить запрос. Попробуйте ещё раз.',
      );
      setPending(false);
    }
  }

  async function chooseDemo(email: string) {
    setPendingDemo(email);
    setError(null);
    try {
      await signInDemo(email);
      notify('Демо-аккаунт подключён.');
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Не удалось войти. Попробуйте ещё раз.',
      );
      setPendingDemo(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeSignIn();
      }}
    >
      <div
        ref={dialogRef}
        className="panel dialog-panel w-full max-w-md overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        tabIndex={-1}
      >
        <div className="relative overflow-hidden border-b border-border p-6">
          <div className="auth-glow" aria-hidden="true" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="eyebrow">Аккаунт</p>
              <h2 id="auth-title" className="mt-2 text-xl font-semibold">
                {mode === 'login' ? 'Вход в тише.' : 'Создать профиль'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {mode === 'login'
                  ? 'Избранное, реакции и студия — всё в одном аккаунте.'
                  : 'Один аккаунт для слушателя и артиста. Начните за минуту.'}
              </p>
            </div>
            <button
              type="button"
              className="icon-button shrink-0"
              onClick={closeSignIn}
              aria-label="Закрыть"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div
          className="grid grid-cols-2 border-b border-border"
          role="tablist"
          aria-label="Вход или регистрация"
        >
          {(
            [
              ['login', 'Вход'],
              ['register', 'Регистрация'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              id={`auth-tab-${value}`}
              aria-selected={mode === value}
              aria-controls="auth-tabpanel"
              tabIndex={mode === value ? 0 : -1}
              onClick={() => setMode(value)}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
                  return;
                }
                event.preventDefault();
                const next = value === 'login' ? 'register' : 'login';
                setMode(next);
                dialogRef.current
                  ?.querySelector<HTMLElement>(`#auth-tab-${next}`)
                  ?.focus();
              }}
              className={
                mode === value
                  ? 'relative border-b-2 border-primary px-4 py-3 text-[12px] font-semibold text-foreground'
                  : 'relative border-b-2 border-transparent px-4 py-3 text-[12px] text-muted-foreground transition-colors hover:text-foreground'
              }
            >
              {label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(event) => void submit(event)}
          id="auth-tabpanel"
          role="tabpanel"
          aria-labelledby={`auth-tab-${mode}`}
          className="space-y-3 p-5"
        >
          {mode === 'register' ? (
            <div>
              <label htmlFor="auth-first-name" className="mb-1.5 block">
                Как вас зовут
              </label>
              <input
                id="auth-first-name"
                name="firstName"
                type="text"
                autoComplete="given-name"
                maxLength={60}
                placeholder="Необязательно"
              />
            </div>
          ) : null}

          <div>
            <label htmlFor="auth-email" className="mb-1.5 block">
              Email
            </label>
            <input
              id="auth-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              maxLength={254}
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-1.5 block">
              Пароль
            </label>
            <div className="relative">
              <input
                id="auth-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={
                  mode === 'login' ? 'current-password' : 'new-password'
                }
                required
                minLength={mode === 'register' ? 8 : undefined}
                maxLength={200}
                placeholder={
                  mode === 'register' ? 'Минимум 8 символов' : 'Ваш пароль'
                }
                className="!pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="icon-button !absolute right-1 top-1/2 !h-8 !w-8 -translate-y-1/2"
                aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {error ? (
            <p
              className="error-note border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs leading-relaxed text-destructive-foreground"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            className="primary-button w-full"
            disabled={pending}
          >
            {pending ? (
              <Loader2 size={15} className="animate-spin" />
            ) : mode === 'login' ? (
              <ArrowRight size={15} />
            ) : (
              <Sparkles size={15} />
            )}
            {mode === 'login' ? 'Войти' : 'Создать аккаунт'}
          </button>

          <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
            {mode === 'login' ? 'Нет аккаунта?' : 'Уже есть аккаунт?'}{' '}
            <button
              type="button"
              className="font-semibold text-foreground underline decoration-primary/50 underline-offset-2 transition-colors hover:text-primary"
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            >
              {mode === 'login' ? 'Создайте профиль' : 'Войдите'}
            </button>
          </p>
        </form>

        {demoAvailable && accounts && accounts.length > 0 ? (
          <div className="border-t border-border p-4">
            <p className="mb-2 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
              Демо-доступ
            </p>
            <div className="space-y-1.5">
              {accounts.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => void chooseDemo(account.email)}
                  disabled={pending || pendingDemo !== null}
                  className="flex w-full items-center justify-between gap-4 border border-border px-3 py-2 text-left transition-colors hover:border-primary/50 hover:bg-white/[0.03] disabled:opacity-50"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[12px] font-semibold">
                      {account.name}
                    </span>
                    <span className="block truncate font-mono text-[10px] text-muted-foreground">
                      {account.email}
                    </span>
                  </span>
                  {pendingDemo === account.email ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <ArrowRight size={14} className="text-muted-foreground" />
                  )}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
