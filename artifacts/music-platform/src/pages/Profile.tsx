import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'wouter';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, LogOut, Upload, UserRound } from 'lucide-react';

import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { useToast } from '@/lib/toast';
import {
  Cover,
  EmptyState,
  ErrorState,
  PageSection,
  Spinner,
  useDocumentTitle,
} from '@/components/common';
import type { Profile } from '@/lib/types';
import { SecurityPanel } from '@/features/profile/SecurityPanel';

export default function ProfilePage() {
  useDocumentTitle('Профиль — тише.');
  const { user, loading, openSignIn, signOut } = useAuth();
  const profileQuery = useQuery({
    queryKey: ['profile'],
    queryFn: api.profile,
    enabled: Boolean(user),
  });

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Spinner className="h-6 w-6" />
      </div>
    );
  }

  if (!user) {
    return (
      <PageSection className="mx-auto max-w-lg pt-10">
        <EmptyState
          title="Профиль требует входа"
          description="Создайте профиль, чтобы настроить имя, ник и аватар — или войдите в существующий аккаунт."
        >
          <div className="mt-4 flex w-full max-w-xs flex-col gap-2 sm:flex-row">
            <button
              type="button"
              className="primary-button flex-1"
              onClick={() => openSignIn('register')}
            >
              Создать профиль
            </button>
            <button
              type="button"
              className="secondary-button flex-1"
              onClick={() => openSignIn('login')}
            >
              Войти
            </button>
          </div>
        </EmptyState>
      </PageSection>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="reveal flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Аккаунт</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Профиль
          </h1>
          <p className="mt-2 font-mono text-[11px] text-muted-foreground">
            {user.email}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/studio" className="secondary-button">
            Студия
            <ArrowUpRight size={14} />
          </Link>
          <button
            type="button"
            className="ghost-button"
            onClick={() => void signOut()}
          >
            <LogOut size={14} />
            Выйти
          </button>
        </div>
      </header>

      {profileQuery.isLoading ? (
        <div className="space-y-3">
          <div className="skeleton-shimmer h-24" />
          <div className="skeleton-shimmer h-64" />
        </div>
      ) : profileQuery.error ? (
        <ErrorState
          message="Не удалось загрузить профиль."
          onRetry={() => void profileQuery.refetch()}
        />
      ) : profileQuery.data ? (
        <ProfileEditor profile={profileQuery.data} />
      ) : null}

      <SecurityPanel />

      <div className="panel reveal flex items-start gap-3 p-5">
        <UserRound size={16} className="mt-0.5 shrink-0 text-muted-foreground" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          Профиль слушателя виден рядом с реакциями. Ник должен быть уникальным:
          3–30 символов, латиница, цифры, <code className="font-mono">_</code> и{' '}
          <code className="font-mono">-</code>. Артист настраивается отдельно в
          студии.
        </p>
      </div>
    </div>
  );
}

function ProfileEditor({ profile }: { profile: Profile }) {
  const [handle, setHandle] = useState(profile.handle);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const { refresh } = useAuth();

  useEffect(() => {
    setHandle(profile.handle);
    setDisplayName(profile.displayName);
    setBio(profile.bio ?? '');
  }, [profile.handle, profile.displayName, profile.bio]);

  const update = useMutation({
    mutationFn: async () => {
      const avatarPath = avatarFile ? await api.uploadFile(avatarFile) : undefined;
      return api.updateProfile({
        handle: handle.trim(),
        displayName: displayName.trim(),
        bio: bio.trim() || null,
        ...(avatarPath ? { avatarPath } : {}),
      });
    },
    onSuccess: () => {
      setAvatarFile(null);
      void queryClient.invalidateQueries({ queryKey: ['profile'] });
      void refresh();
      notify('Профиль сохранён');
    },
    onError: (error: unknown) =>
      notify(error instanceof Error ? error.message : 'Не удалось сохранить профиль', 'error'),
  });

  const validHandle = /^[a-z0-9][a-z0-9_-]{2,29}$/.test(handle.trim());

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!displayName.trim() || !validHandle) return;
    update.mutate();
  }

  return (
    <form onSubmit={submit} className="panel reveal space-y-5 p-6">
      <div className="flex flex-wrap items-center gap-4">
        <Cover
          src={profile.avatarPath}
          alt={profile.displayName}
          className="h-16 w-16 rounded-full border border-border"
          iconSize={22}
        />
        <label className="flex cursor-pointer items-center gap-2 border border-dashed border-border px-3 py-2 text-[11px] transition-colors hover:border-primary/40">
          <Upload size={13} />
          {avatarFile ? avatarFile.name : 'Сменить аватар'}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => setAvatarFile(event.target.files?.[0] ?? null)}
          />
        </label>
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          В аккаунте с {formatDate(profile.createdAt)}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-name" className="mb-1.5 block">
            Отображаемое имя
          </label>
          <input
            id="profile-name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            maxLength={80}
            required
          />
        </div>
        <div>
          <label htmlFor="profile-handle" className="mb-1.5 block">
            Ник
          </label>
          <input
            id="profile-handle"
            value={handle}
            onChange={(event) => setHandle(event.target.value.toLowerCase())}
            maxLength={30}
            pattern="[a-z0-9][a-z0-9_-]{2,29}"
            required
            aria-invalid={!validHandle}
          />
          {!validHandle ? (
            <p className="mt-1 text-[10px] text-destructive">
              3–30 символов: a-z, 0-9, _ и -
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <label htmlFor="profile-bio" className="mb-1.5 block">
          О себе
        </label>
        <textarea
          id="profile-bio"
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          maxLength={600}
          rows={3}
          placeholder="Что слушаете, что ищете, кому отвечаете"
        />
      </div>

      <button
        type="submit"
        className="primary-button"
        disabled={update.isPending || !displayName.trim() || !validHandle}
      >
        {update.isPending ? <Spinner className="h-4 w-4" /> : null}
        Сохранить
      </button>
    </form>
  );
}
