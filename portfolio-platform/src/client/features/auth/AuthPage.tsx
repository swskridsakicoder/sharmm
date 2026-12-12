import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Sparkles } from 'lucide-react';
import { useAuth } from '@/client/lib/auth';
import { Button, Field, Input, Spinner, cn } from '@/client/components/ui';

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Не удалось выполнить вход';
}

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register';
  const [location, navigate] = useLocation();
  const { login, register, loading } = useAuth();

  const search = window.location.search || (location.includes('?') ? `?${location.split('?')[1]}` : '');
  const template = new URLSearchParams(search).get('template');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Введите корректный email');
      return;
    }
    if (password.length < 8) {
      setError('Пароль должен содержать минимум 8 символов');
      return;
    }
    if (isRegister && displayName.trim().length < 2) {
      setError('Укажите имя от 2 символов');
      return;
    }

    setBusy(true);
    try {
      if (isRegister) {
        await register(email.trim(), password, displayName.trim());
        navigate(template ? `/dashboard?template=${encodeURIComponent(template)}` : '/dashboard');
      } else {
        await login(email.trim(), password);
        navigate('/dashboard');
      }
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setBusy(false);
    }
  }

  const disabled = busy || loading;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      <div className="pf-aurora -left-32 -top-32 h-96 w-96 bg-violet-600/25" />
      <div className="pf-aurora -bottom-40 -right-24 h-96 w-96 bg-mint-brand/15" />

      <div className="relative z-10 w-full max-w-md">
        <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm text-white/50 transition-colors hover:text-white">
          <ArrowLeft size={16} /> На главную
        </Link>

        <div className="pf-panel rounded-3xl p-6 shadow-2xl sm:p-8">
          <div className="mb-7 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
              <Sparkles size={21} />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight">
                {isRegister ? 'Создать аккаунт' : 'С возвращением'}
              </h1>
              <p className="mt-0.5 text-xs text-white/40">
                {isRegister ? 'Начните собирать своё портфолио' : 'Войдите в свой кабинет'}
              </p>
            </div>
          </div>

          {template ? (
            <div className="mb-5 rounded-xl border border-violet-400/20 bg-violet-400/10 px-4 py-3 text-xs text-violet-200">
              После регистрации откроется создание портфолио с выбранным шаблоном.
            </div>
          ) : null}

          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
            {isRegister ? (
              <Field label="Имя">
                <Input
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="Как к вам обращаться"
                  autoComplete="name"
                  disabled={disabled}
                  required
                />
              </Field>
            ) : null}

            <Field label="Email">
              <Input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                disabled={disabled}
                required
              />
            </Field>

            <Field label="Пароль" hint={isRegister ? 'Минимум 8 символов' : undefined}>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  disabled={disabled}
                  className="pr-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 transition-colors hover:text-white"
                  aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </Field>

            {error ? (
              <p className="rounded-xl border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-xs text-rose-200" role="alert">
                {error}
              </p>
            ) : null}

            <Button type="submit" variant="primary" disabled={disabled} className="w-full">
              {disabled ? <Spinner size={16} /> : null}
              {isRegister ? 'Зарегистрироваться' : 'Войти'}
              {!disabled ? <ArrowRight size={16} /> : null}
            </Button>
          </form>

          <div className="mt-6 rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3 text-xs leading-relaxed text-white/45">
            Демо-доступ: <span className="text-white/75">demo@portfolio.studio</span> /{' '}
            <span className="text-white/75">demo1234</span>
          </div>

          <p className="mt-6 text-center text-sm text-white/45">
            {isRegister ? 'Уже есть аккаунт?' : 'Нет аккаунта?'}{' '}
            <Link
              href={isRegister ? '/login' : '/register'}
              className={cn('font-semibold text-violet-300 transition-colors hover:text-violet-200')}
            >
              {isRegister ? 'Войти' : 'Зарегистрироваться'}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export { AuthPage };
