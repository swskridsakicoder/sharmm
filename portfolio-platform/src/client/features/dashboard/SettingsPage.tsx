import { useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, Check, Info, Save, UserRound } from 'lucide-react';
import { useAuth } from '@/client/lib/auth';
import { Button, EmptyState, Field, Input, Spinner, Textarea } from '@/client/components/ui';

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Не удалось сохранить профиль';
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value));
}

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export default function SettingsPage() {
  const { user, loading, updateProfile } = useAuth();
  const [form, setForm] = useState({ displayName: '', bio: '', avatar: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm({ displayName: user.displayName, bio: user.bio, avatar: user.avatar });
  }, [user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (form.displayName.trim().length < 2) {
      setError('Имя должно содержать минимум 2 символа');
      return;
    }
    if (form.bio.length > 600) {
      setError('Описание должно быть короче 600 символов');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        displayName: form.displayName.trim(),
        bio: form.bio.trim(),
        avatar: form.avatar.trim(),
      });
      setSuccess('Изменения сохранены');
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-white/40">
        <Spinner size={22} />
      </div>
    );
  }

  if (!user) {
    return (
      <EmptyState
        icon={<UserRound size={34} />}
        title="Профиль недоступен"
        description="Войдите в аккаунт, чтобы изменить настройки профиля."
      />
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="pf-card p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold">Профиль</h2>
        <p className="mt-1 text-sm text-white/40">Эти данные используются в кабинете и публичных портфолио.</p>

        <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 space-y-5">
          <div className="flex items-center gap-4 rounded-xl border border-white/8 bg-white/[0.02] p-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-violet-500 to-mint-brand text-lg font-bold text-white">
              {form.avatar ? (
                <img src={form.avatar} alt="Аватар" className="h-full w-full object-cover" />
              ) : (
                initials(form.displayName || user.email)
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold">{form.displayName || 'Без имени'}</p>
              <p className="truncate text-xs text-white/40">{user.email}</p>
            </div>
          </div>

          <Field label="Отображаемое имя">
            <Input
              value={form.displayName}
              onChange={(event) => setForm((previous) => ({ ...previous, displayName: event.target.value }))}
              placeholder="Ваше имя"
              maxLength={80}
            />
          </Field>

          <Field label="О себе" hint="До 600 символов">
            <Textarea
              value={form.bio}
              onChange={(event) => setForm((previous) => ({ ...previous, bio: event.target.value }))}
              placeholder="Короткий рассказ о вас и вашей работе"
              rows={5}
              maxLength={600}
            />
          </Field>

          <Field label="Ссылка на аватар" hint="Прямая ссылка на изображение">
            <Input
              value={form.avatar}
              onChange={(event) => setForm((previous) => ({ ...previous, avatar: event.target.value }))}
              placeholder="https://example.com/avatar.jpg"
              maxLength={600}
            />
          </Field>

          {error ? (
            <p className="rounded-xl border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-xs text-rose-200" role="alert">
              {error}
            </p>
          ) : null}

          {success ? (
            <p className="flex items-center gap-2 rounded-xl border border-mint-brand/25 bg-mint-brand/10 px-3 py-2 text-xs text-mint-brand" role="status">
              <Check size={14} /> {success}
            </p>
          ) : null}

          <div className="flex justify-end border-t border-white/10 pt-4">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? <Spinner size={16} /> : <Save size={16} />}
              Сохранить изменения
            </Button>
          </div>
        </form>
      </section>

      <aside className="space-y-4">
        <div className="pf-card p-5">
          <h3 className="font-display text-base font-bold">Информация об аккаунте</h3>
          <dl className="mt-4 space-y-3 text-xs">
            <div>
              <dt className="text-white/35">Email</dt>
              <dd className="mt-0.5 truncate text-white/80">{user.email}</dd>
            </div>
            <div>
              <dt className="text-white/35">ID аккаунта</dt>
              <dd className="mt-0.5 truncate font-mono text-[11px] text-white/55">{user.id}</dd>
            </div>
            <div>
              <dt className="text-white/35">Дата регистрации</dt>
              <dd className="mt-0.5 inline-flex items-center gap-1.5 text-white/70">
                <CalendarDays size={12} /> {formatDate(user.createdAt)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-violet-400/20 bg-violet-400/8 p-5 text-xs leading-relaxed text-violet-100/70">
          <p className="mb-2 inline-flex items-center gap-2 font-semibold text-violet-200">
            <Info size={15} /> Демо-аккаунт
          </p>
          Для знакомства с платформой используйте{' '}
          <span className="font-semibold text-violet-100">demo@portfolio.studio</span> /{' '}
          <span className="font-semibold text-violet-100">demo1234</span>. Изменения демо-профиля сохраняются локально.
        </div>
      </aside>
    </div>
  );
}
