import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Globe, Lock, Pencil, Play, Plus, Trash2, X } from 'lucide-react';

import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { plural } from '@/lib/format';
import { useToast } from '@/lib/toast';
import {
  EmptyState,
  ErrorState,
  PageSection,
  Spinner,
  useDocumentTitle,
} from '@/components/common';
import { TrackListSkeleton, TrackRow } from '@/components/track';
import { usePlayer } from '@/features/player/PlayerProvider';

function hueFor(value: string): number {
  return (
    Array.from(value).reduce((total, char) => total + char.charCodeAt(0), 0) %
    360
  );
}

export default function PlaylistPage() {
  const params = useParams<{ id: string }>();
  const id = params.id ?? '';
  const { user } = useAuth();
  const { playQueue } = usePlayer();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const [editing, setEditing] = useState(false);

  const playlistQuery = useQuery({
    queryKey: ['playlist', id],
    queryFn: () => api.playlist(id),
    enabled: Boolean(id),
  });

  const data = playlistQuery.data;
  const playlist = data?.playlist;
  const tracks = data?.tracks ?? [];
  const isOwner = Boolean(user && playlist && user.id === playlist.ownerId);

  useDocumentTitle(playlist ? `${playlist.name} — тише.` : 'Плейлист — тише.');

  const removeTrack = useMutation({
    mutationFn: (trackId: string) => api.removePlaylistTrack(id, trackId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['playlist', id] });
      void queryClient.invalidateQueries({ queryKey: ['playlists'] });
      notify('Трек убран из плейлиста');
    },
    onError: () => notify('Не удалось убрать трек', 'error'),
  });

  const removePlaylist = useMutation({
    mutationFn: () => api.deletePlaylist(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['playlists'] });
      notify('Плейлист удалён');
      navigate('/library?tab=playlists');
    },
    onError: () => notify('Не удалось удалить плейлист', 'error'),
  });

  if (playlistQuery.isLoading) {
    return (
      <div className="space-y-6">
        <div className="skeleton-shimmer h-48" />
        <TrackListSkeleton />
      </div>
    );
  }

  if (playlistQuery.error || !playlist) {
    return (
      <PageSection>
        <ErrorState
          level={1}
          title="Плейлист не найден"
          message="Возможно, он скрыт настройками приватности или ссылка устарела."
          onRetry={() => void playlistQuery.refetch()}
        />
        <div className="mt-4 flex gap-2">
          <Link href="/library?tab=playlists" className="secondary-button">
            К библиотеке
          </Link>
          <Link href="/search" className="ghost-button">
            В каталог
          </Link>
        </div>
      </PageSection>
    );
  }

  const hue = hueFor(playlist.name);

  return (
    <div className="space-y-10">
      <header
        className="reveal relative overflow-hidden border border-border p-6 sm:p-8"
        style={{
          background: `linear-gradient(135deg, hsl(${hue} 24% 20%), hsl(${hue} 14% 11%) 60%, #0e1012)`,
        }}
      >
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.22em] text-white/50">
              {playlist.isPublic ? <Globe size={10} /> : <Lock size={10} />}
              {playlist.isPublic ? 'Публичный плейлист' : 'Приватный плейлист'}
            </p>
            <h1 className="mt-3 max-w-2xl text-3xl font-semibold leading-tight text-white sm:text-4xl">
              {playlist.name}
            </h1>
            {playlist.description ? (
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/60">
                {playlist.description}
              </p>
            ) : null}
            <p className="mt-4 text-xs text-white/50">
              {playlist.ownerName} · {tracks.length}{' '}
              {plural(tracks.length, 'трек', 'трека', 'треков')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="primary-button"
              disabled={tracks.length === 0}
              onClick={() => playQueue(tracks, 0)}
            >
              <Play size={14} fill="currentColor" />
              Слушать
            </button>
            {isOwner ? (
              <>
                <button
                  type="button"
                  className="secondary-button !border-white/20 !text-white"
                  onClick={() => setEditing((value) => !value)}
                >
                  <Pencil size={13} />
                  {editing ? 'Свернуть' : 'Изменить'}
                </button>
                <button
                  type="button"
                  className="icon-button !text-white/50 hover:!text-white"
                  aria-label="Удалить плейлист"
                  onClick={() => {
                    if (window.confirm('Удалить плейлист? Это действие необратимо.')) {
                      removePlaylist.mutate();
                    }
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </>
            ) : null}
          </div>
        </div>
      </header>

      {isOwner && editing ? (
        <EditPlaylistForm
          playlistId={id}
          initial={{
            name: playlist.name,
            description: playlist.description ?? '',
            isPublic: playlist.isPublic,
          }}
          onDone={() => setEditing(false)}
        />
      ) : null}

      <PageSection>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Треки</h2>
          {isOwner ? (
            <Link
              href="/search"
              className="ghost-button !min-h-0 !px-2 !py-1.5 text-[11px]"
            >
              <Plus size={13} />
              Найти и добавить
            </Link>
          ) : null}
        </div>

        {tracks.length === 0 ? (
          <EmptyState
            title="Плейлист пока пуст"
            description={
              isOwner
                ? 'Найдите треки в каталоге и добавьте их со страницы трека.'
                : 'Автор ещё не добавил ни одного трека.'
            }
            actionLabel="Открыть каталог"
            actionHref="/search"
          />
        ) : (
          <div className="border-t border-border">
            {tracks.map((track, index) => (
              <TrackRow
                key={track.id}
                track={track}
                position={index + 1}
                index={index}
                queue={tracks}
                trailing={
                  isOwner ? (
                    <button
                      type="button"
                      className="icon-button !h-7 !w-7"
                      aria-label={`Убрать ${track.title}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        removeTrack.mutate(track.id);
                      }}
                    >
                      <X size={13} />
                    </button>
                  ) : null
                }
              />
            ))}
          </div>
        )}
      </PageSection>
    </div>
  );
}

function EditPlaylistForm({
  playlistId,
  initial,
  onDone,
}: {
  playlistId: string;
  initial: { name: string; description: string; isPublic: boolean };
  onDone: () => void;
}) {
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  const [isPublic, setIsPublic] = useState(initial.isPublic);
  const queryClient = useQueryClient();
  const { notify } = useToast();

  useEffect(() => {
    setName(initial.name);
    setDescription(initial.description);
    setIsPublic(initial.isPublic);
  }, [initial.name, initial.description, initial.isPublic]);

  const update = useMutation({
    mutationFn: () =>
      api.updatePlaylist(playlistId, {
        name: name.trim(),
        description: description.trim() || null,
        isPublic,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['playlist', playlistId] });
      void queryClient.invalidateQueries({ queryKey: ['playlists'] });
      notify('Плейлист обновлён');
      onDone();
    },
    onError: (error: unknown) =>
      notify(error instanceof Error ? error.message : 'Не удалось обновить плейлист', 'error'),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    update.mutate();
  }

  return (
    <form onSubmit={submit} className="panel reveal space-y-4 p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="edit-name" className="mb-1.5 block">
            Название
          </label>
          <input
            id="edit-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            required
          />
        </div>
        <div>
          <label htmlFor="edit-description" className="mb-1.5 block">
            Описание
          </label>
          <input
            id="edit-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={500}
          />
        </div>
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
        <input
          type="checkbox"
          checked={isPublic}
          onChange={(event) => setIsPublic(event.target.checked)}
          className="accent-primary"
        />
        Публичный плейлист
      </label>
      <div className="flex items-center gap-2">
        <button type="submit" className="primary-button" disabled={update.isPending}>
          {update.isPending ? <Spinner className="h-4 w-4" /> : null}
          Сохранить
        </button>
        <button type="button" className="ghost-button" onClick={onDone}>
          Отмена
        </button>
      </div>
    </form>
  );
}
