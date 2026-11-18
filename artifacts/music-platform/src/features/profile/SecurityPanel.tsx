import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { KeyRound, Loader2, ShieldCheck, Trash2, TriangleAlert } from 'lucide-react';

import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';

const MIN_LENGTH = 8;

/**
 * Password + account lifecycle controls for a real (password-based) account.
 * Seeded demo accounts have no password hash, so the API rejects these actions
 * and the panel explains why instead of showing a broken form.
 */
export function SecurityPanel() {
  const { user, refresh } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [changing, setChanging] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isDemo = user?.email?.endsWith('@tishe.local') ?? false;

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);

    if (newPassword.length < MIN_LENGTH) {
      setPasswordError(`Новый пароль должен содержать минимум ${MIN_LENGTH} символов`);
      return;
    }
    if (newPassword !== repeatPassword) {
      setPasswordError('Пароли не совпадают');
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError('Новый пароль должен отличаться от текущего');
      return;
    }

    setChanging(true);
    try {
      await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setRepeatPassword('');
      notify('Пароль обновлён. Остальные сессии завершены.');
    } catch (cause) {
      setPasswordError(
        cause instanceof ApiError || cause instanceof Error
          ? cause.message
          : 'Не удалось изменить пароль',
      );
    } finally {
      setChanging(false);
    }
  }

  async function deleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDeleteError(null);
    setDeleting(true);
    try {
      await api.deleteAccount(deletePassword);
      queryClient.clear();
      await refresh();
      notify('Аккаунт удалён. Все данные стёрты.');
    } catch (cause) {
      setDeleteError(
        cause instanceof ApiError || cause instanceof Error
          ? cause.message
          : 'Не удалось удалить аккаунт',
      );
      setDeleting(false);
    }
  }

  return (
    <section className="panel reveal space-y-6 p-6" aria-labelledby="security-title">
      <div className="flex items-start gap-3">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-primary" />
        <div>
          <h2 id="security-title" className="text-base font-semibold">
            Безопасность
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {isDemo
              ? 'Это демо-аккаунт без пароля. Создайте собственный профиль, чтобы управлять паролем и удалением.'
              : 'Смена пароля завершает все остальные сессии. Пароль хранится только в виде scrypt-хеша.'}
          </p>
        </div>
      </div>

      {isDemo ? null : (
        <form onSubmit={(event) => void changePassword(event)} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="current-password" className="mb-1.5 block">
                Текущий пароль
              </label>
              <input
                id="current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                required
                maxLength={200}
              />
            </div>
            <div>
              <label htmlFor="new-password" className="mb-1.5 block">
                Новый пароль
              </label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
                minLength={MIN_LENGTH}
                maxLength={200}
                placeholder={`Минимум ${MIN_LENGTH} символов`}
              />
            </div>
            <div>
              <label htmlFor="repeat-password" className="mb-1.5 block">
                Повторите пароль
              </label>
              <input
                id="repeat-password"
                type="password"
                autoComplete="new-password"
                value={repeatPassword}
                onChange={(event) => setRepeatPassword(event.target.value)}
                required
                minLength={MIN_LENGTH}
                maxLength={200}
              />
            </div>
          </div>

          {passwordError ? (
            <p
              role="alert"
              className="border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive-foreground"
            >
              {passwordError}
            </p>
          ) : null}

          <button
            type="submit"
            className="secondary-button"
            disabled={
              changing || !currentPassword || newPassword.length < MIN_LENGTH
            }
          >
            {changing ? <Loader2 size={14} className="animate-spin" /> : <KeyRound size={14} />}
            Сменить пароль
          </button>
        </form>
      )}

      {isDemo ? null : (
        <div className="border-t border-border pt-5">
          {deleteOpen ? (
            <form
              onSubmit={(event) => void deleteAccount(event)}
              className="space-y-3"
              aria-labelledby="delete-title"
            >
              <div className="flex items-start gap-3">
                <TriangleAlert size={16} className="mt-0.5 shrink-0 text-destructive" />
                <div>
                  <h3 id="delete-title" className="text-sm font-semibold">
                    Удалить аккаунт навсегда
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Вместе с аккаунтом удалятся профиль, артист, треки, плейлисты,
                    реакции и история. Это действие необратимо.
                  </p>
                </div>
              </div>
              <div className="max-w-xs">
                <label htmlFor="delete-password" className="mb-1.5 block">
                  Подтвердите паролем
                </label>
                <input
                  id="delete-password"
                  type="password"
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(event) => setDeletePassword(event.target.value)}
                  required
                  maxLength={200}
                />
              </div>

              {deleteError ? (
                <p
                  role="alert"
                  className="border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive-foreground"
                >
                  {deleteError}
                </p>
              ) : null}

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  className="primary-button !bg-destructive !text-white"
                  disabled={deleting || deletePassword.length === 0}
                >
                  {deleting ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Trash2 size={14} />
                  )}
                  Удалить навсегда
                </button>
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => {
                    setDeleteOpen(false);
                    setDeletePassword('');
                    setDeleteError(null);
                  }}
                  disabled={deleting}
                >
                  Отмена
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              className="ghost-button !text-destructive"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 size={14} />
              Удалить аккаунт
            </button>
          )}
        </div>
      )}
    </section>
  );
}
