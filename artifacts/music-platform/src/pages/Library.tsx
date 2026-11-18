import { useState, type FormEvent } from 'react';
import { Link, useLocation, useSearch } from 'wouter';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock3, Heart, ListMusic, Play, Plus, Trash2 } from 'lucide-react';

import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { plural } from '@/lib/format';
import { useToast } from '@/lib/toast';
import {
  EmptyState,
  ErrorState,
  PageSection,
  SectionHeader,
  Spinner,
  useDocumentTitle,
} from '@/components/common';
import { TrackListSkeleton, TrackRow } from '@/components/track';
import { PlaylistCard } from '@/components/playlist';
import { StaggerItem } from '@/components/motion';
import { usePlayer } from '@/features/player/PlayerProvider';
import { cn } from '@/lib/utils';

type Tab = 'favorites' | 'history' | 'playlists';

const TABS: Array<{ id: Tab; label: string; icon: typeof Heart }> = [
  { id: 'favorites', label: 'Избранное', icon: Heart },
  { id: 'history', label: 'История', icon: Clock3 },
  { id: 'playlists', label: 'Плейлисты', icon: ListMusic },
];

export default function LibraryPage() {
  useDocumentTitle('Библиотека — тише.');
  const { user, loading, openSignIn } = useAuth();
  const [, navigate] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const requested = params.get('tab');
  const tab: Tab =
    requested === 'history' || requested === 'playlists'
      ? requested
      : 'favorites';

  const [creating, setCreating] = useState(false);
  const { playQueue } = usePlayer();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const favorites = useQuery({
    queryKey: ['library', 'favorites'],
    queryFn: api.favorites,
    enabled: Boolean(user),
  });
  const history = useQuery({
    queryKey: ['library', 'history'],
    queryFn: api.history,
    enabled: Boolean(user),
  });
  const playlists = useQuery({
    queryKey: ['playlists'],
    queryFn: api.playlists,
    enabled: Boolean(user),
  });

  const clearHistory = useMutation({
    mutationFn: api.clearHistory,
    onSuccess: () => {
      queryClient.setQueryData(['library', 'history'], []);
      void queryClient.invalidateQueries({ queryKey: ['library', 'history'] });
      notify('История очищена');
    },
    onError: () => notify('Не удалось очистить историю', 'error'),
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
          title="Библиотека только для своих"
          description="Войдите, чтобы сохранять треки, собирать плейлисты и возвращаться к тому, что уже слушали."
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

  const favoriteTracks = favorites.data ?? [];
  const historyTracks = history.data ?? [];

  return (
    <div className="space-y-8">
      <header className="reveal">
        <p className="eyebrow">Личное</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Библиотека
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Всё, что вы отметили, прослушали и собрали. Данные привязаны к аккаунту.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-1 border-b border-border pb-2">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          const count =
            item.id === 'favorites'
              ? favoriteTracks.length
              : item.id === 'history'
                ? historyTracks.length
                : (playlists.data?.length ?? 0);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                navigate(item.id === 'favorites' ? '/library' : `/library?tab=${item.id}`)
              }
              className={cn(
                'flex items-center gap-2 px-3 py-2 text-[12px] transition-colors',
                active
                  ? 'bg-white/[0.06] font-semibold text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon size={14} />
              {item.label}
              <span className="font-mono text-[10px] text-muted-foreground">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {tab === 'favorites' ? (
        <PageSection>
          <SectionHeader
            eyebrow="Отмечено"
            title="Избранные треки"
            action={
              favoriteTracks.length > 0 ? (
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => playQueue(favoriteTracks, 0)}
                >
                  <Play size={14} fill="currentColor" />
                  Слушать всё
                </button>
              ) : undefined
            }
          />
          {favorites.isLoading ? (
            <TrackListSkeleton />
          ) : favorites.error ? (
            <ErrorState
              message="Не удалось загрузить избранное."
              onRetry={() => void favorites.refetch()}
            />
          ) : favoriteTracks.length === 0 ? (
            <EmptyState
              title="Пока пусто"
              description="Нажмите на сердечко на странице трека — он появится здесь."
              actionLabel="Найти музыку"
              actionHref="/search"
            />
          ) : (
            <div className="border-t border-border">
              {favoriteTracks.map((track, index) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  position={index + 1}
                  index={index}
                  queue={favoriteTracks}
                />
              ))}
            </div>
          )}
        </PageSection>
      ) : null}

      {tab === 'history' ? (
        <PageSection>
          <SectionHeader
            eyebrow="Недавнее"
            title="История прослушиваний"
            description="Сюда попадают только засчитанные прослушивания — после порога, а не по клику."
            action={
              historyTracks.length > 0 ? (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => clearHistory.mutate()}
                  disabled={clearHistory.isPending}
                >
                  <Trash2 size={13} />
                  Очистить
                </button>
              ) : undefined
            }
          />
          {history.isLoading ? (
            <TrackListSkeleton />
          ) : history.error ? (
            <ErrorState
              message="Не удалось загрузить историю."
              onRetry={() => void history.refetch()}
            />
          ) : historyTracks.length === 0 ? (
            <EmptyState
              title="История пуста"
              description="Послушайте трек целиком или хотя бы половину — он появится здесь."
              actionLabel="Открыть каталог"
              actionHref="/search"
            />
          ) : (
            <div className="border-t border-border">
              {historyTracks.map((track, index) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  position={index + 1}
                  index={index}
                  queue={historyTracks}
                  showStats={false}
                />
              ))}
            </div>
          )}
        </PageSection>
      ) : null}

      {tab === 'playlists' ? (
        <PageSection>
          <SectionHeader
            eyebrow="Собрания"
            title="Ваши плейлисты"
            action={
              <button
                type="button"
                className="secondary-button"
                onClick={() => setCreating((value) => !value)}
              >
                <Plus size={14} />
                {creating ? 'Свернуть' : 'Новый плейлист'}
              </button>
            }
          />

          {creating ? (
            <CreatePlaylistForm
              onDone={() => {
                setCreating(false);
                void queryClient.invalidateQueries({ queryKey: ['playlists'] });
              }}
            />
          ) : null}

          {playlists.isLoading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="border border-border">
                  <div className="skeleton-shimmer aspect-square" />
                  <div className="skeleton-shimmer h-9" />
                </div>
              ))}
            </div>
          ) : (playlists.data?.length ?? 0) === 0 && !creating ? (
            <EmptyState
              title="Ещё нет плейлистов"
              description="Соберите первый: например, для дороги домой или тихого вечера."
            >
              <button
                type="button"
                className="primary-button mt-2"
                onClick={() => setCreating(true)}
              >
                <Plus size={14} />
                Создать плейлист
              </button>
            </EmptyState>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {(playlists.data ?? []).map((playlist, index) => (
                <StaggerItem key={playlist.id} index={index}>
                  <PlaylistCard playlist={playlist} />
                </StaggerItem>
              ))}
            </div>
          )}

          <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            {(playlists.data ?? []).length}{' '}
            {plural((playlists.data ?? []).length, 'плейлист', 'плейлиста', 'плейлистов')}
          </p>
        </PageSection>
      ) : null}

      <p className="border-t border-border pt-4 text-xs text-muted-foreground">
        Хотите публичный плейлист? Откройте его и включите «Публичный» — он
        появится в поиске и sitemap.
      </p>
    </div>
  );
}

function CreatePlaylistForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const { notify } = useToast();

  const create = useMutation({
    mutationFn: () =>
      api.createPlaylist({
        name: name.trim(),
        description: description.trim() || null,
        isPublic,
      }),
    onSuccess: () => {
      notify('Плейлист создан');
      setName('');
      setDescription('');
      setIsPublic(false);
      onDone();
    },
    onError: (error: unknown) =>
      notify(error instanceof Error ? error.message : 'Не удалось создать плейлист', 'error'),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    create.mutate();
  }

  return (
    <form onSubmit={submit} className="panel mb-6 space-y-4 p-5">
      <div>
        <label htmlFor="playlist-name" className="mb-1.5 block">
          Название
        </label>
        <input
          id="playlist-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Например, «Ночной автобус»"
          maxLength={100}
          required
        />
      </div>
      <div>
        <label htmlFor="playlist-description" className="mb-1.5 block">
          Описание
        </label>
        <textarea
          id="playlist-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Для чего этот плейлист?"
          maxLength={500}
          rows={2}
        />
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
        <input
          type="checkbox"
          checked={isPublic}
          onChange={(event) => setIsPublic(event.target.checked)}
          className="accent-primary"
        />
        Публичный — виден в поиске и по прямой ссылке
      </label>
      <div className="flex items-center gap-2">
        <button type="submit" className="primary-button" disabled={create.isPending || !name.trim()}>
          {create.isPending ? <Spinner className="h-4 w-4" /> : <Plus size={14} />}
          Создать
        </button>
        <button type="button" className="ghost-button" onClick={onDone}>
          Отмена
        </button>
      </div>
    </form>
  );
}
