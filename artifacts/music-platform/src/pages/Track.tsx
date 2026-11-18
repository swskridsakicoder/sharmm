import { useState, type FormEvent } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Clock3,
  Heart,
  ListPlus,
  MessageSquare,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';

import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, formatNumber, fmtTime, plural } from '@/lib/format';
import { useToast } from '@/lib/toast';
import {
  Cover,
  ErrorState,
  PageSection,
  Spinner,
  useDocumentTitle,
} from '@/components/common';
import { usePlayer } from '@/features/player/PlayerProvider';
import { cn } from '@/lib/utils';
import { cssVars } from '@/components/motion';
import type { Comment, PlaylistSummary, TrackDetail, TrackSummary } from '@/lib/types';

export default function TrackPage() {
  const params = useParams<{ id: string }>();
  const id = params.id ?? '';
  const { user, openSignIn } = useAuth();
  const player = usePlayer();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const [editing, setEditing] = useState(false);

  const trackQuery = useQuery({
    queryKey: ['track', id],
    queryFn: () => api.track(id),
    enabled: Boolean(id),
  });
  const track = trackQuery.data;

  const artistQuery = useQuery({
    queryKey: ['artist', track?.artistSlug ?? ''],
    queryFn: () => api.artist(track!.artistSlug),
    enabled: Boolean(track?.artistSlug),
  });

  const commentsQuery = useQuery({
    queryKey: ['comments', id],
    queryFn: () => api.comments(id),
    enabled: Boolean(id),
  });

  const favoritesQuery = useQuery({
    queryKey: ['library', 'favorites'],
    queryFn: api.favorites,
    enabled: Boolean(user),
  });

  const playlistsQuery = useQuery({
    queryKey: ['playlists'],
    queryFn: api.playlists,
    enabled: Boolean(user),
  });

  useDocumentTitle(
    track
      ? `${track.title} — ${track.artistName} — тише.`
      : 'Трек — тише.',
  );

  const isCurrent = Boolean(track && player.current?.id === track.id);
  const isLiked = (favoritesQuery.data ?? []).some((item) => item.id === id);
  const queue: TrackSummary[] =
    artistQuery.data?.tracks && artistQuery.data.tracks.length > 0
      ? artistQuery.data.tracks
      : track
        ? [track]
        : [];

  const like = useMutation({
    mutationFn: async (next: boolean) => {
      if (next) await api.favorite(id);
      else await api.unfavorite(id);
    },
    onSuccess: (_result, next) => {
      queryClient.setQueryData(['track', id], (current: TrackDetail | undefined) =>
        current
          ? {
              ...current,
              likeCount: Math.max(current.likeCount + (next ? 1 : -1), 0),
            }
          : current,
      );
      void queryClient.invalidateQueries({ queryKey: ['library', 'favorites'] });
      notify(next ? 'Трек в избранном' : 'Трек убран из избранного');
    },
    onError: () => notify('Не удалось обновить избранное', 'error'),
  });

  const deleteTrack = useMutation({
    mutationFn: () => api.deleteTrack(id),
    onSuccess: () => {
      notify('Трек удалён');
      void queryClient.invalidateQueries({ queryKey: ['home'] });
      void queryClient.invalidateQueries({ queryKey: ['artists'] });
      navigate('/');
    },
    onError: () => notify('Не удалось удалить трек', 'error'),
  });

  const addToQueue = () => {
    if (!track) return;
    player.addToQueue(track);
    notify('Добавлено в очередь');
  };

  if (trackQuery.isLoading) {
    return (
      <div className="grid gap-8 lg:grid-cols-[minmax(0,340px)_1fr]">
        <div className="aspect-square animate-pulse bg-white/[0.04]" />
        <div className="space-y-4">
          <div className="h-3 w-24 animate-pulse bg-white/[0.05]" />
          <div className="h-10 w-2/3 animate-pulse bg-white/[0.05]" />
          <div className="h-4 w-1/3 animate-pulse bg-white/[0.05]" />
        </div>
      </div>
    );
  }

  if (trackQuery.error || !track) {
    return (
      <PageSection>
        <ErrorState
          level={1}
          title="Трек не найден"
          message="Возможно, он был удалён или ссылка устарела."
          onRetry={() => void trackQuery.refetch()}
        />
      </PageSection>
    );
  }

  const isOwner = Boolean(user && user.id === track.artistUserId);

  return (
    <div className="space-y-14">
      <section className="reveal grid gap-7 lg:grid-cols-[minmax(0,300px)_1fr] lg:gap-10">
        <div className="mx-auto w-full max-w-[340px] lg:mx-0">
          <Cover
            src={track.coverPath}
            alt={track.title}
            className="aspect-square w-full rounded-sm border border-border"
            iconSize={48}
          />
        </div>

        <div className="flex flex-col justify-end">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
            <Link
              href={`/artists/${track.artistSlug}`}
              className="link-underline text-primary"
            >
              {track.artistName}
            </Link>
            {track.albumTitle ? <span>· {track.albumTitle}</span> : null}
            {track.genre ? <span>· {track.genre}</span> : null}
          </div>

          <h1 className="mt-4 text-[34px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[48px]">
            {track.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
            <span>{formatDate(track.publishedAt)}</span>
            <span>
              {formatNumber(track.playCount)}{' '}
              {plural(track.playCount, 'прослушивание', 'прослушивания', 'прослушиваний')}
            </span>
            <span>
              {formatNumber(track.likeCount)}{' '}
              {plural(track.likeCount, 'лайк', 'лайка', 'лайков')}
            </span>
            <span>
              {track.commentCount}{' '}
              {plural(track.commentCount, 'реакция', 'реакции', 'реакций')}
            </span>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="primary-button"
              onClick={() => {
                if (isCurrent) player.toggle();
                else player.play(track, queue, 0);
              }}
            >
              {isCurrent && player.isPlaying ? (
                <Pause size={14} fill="currentColor" />
              ) : (
                <Play size={14} fill="currentColor" />
              )}
              {isCurrent && player.isPlaying ? 'Пауза' : 'Слушать'}
            </button>

            <button
              type="button"
              className={cn(
                'secondary-button',
                isLiked && '!border-primary/50 !text-primary',
              )}
              onClick={() => {
                if (!user) openSignIn('login');
                else like.mutate(!isLiked);
              }}
              disabled={like.isPending}
              aria-pressed={isLiked}
            >
              <Heart size={14} fill={isLiked ? 'currentColor' : 'none'} />
              {isLiked ? 'В избранном' : 'В избранное'}
            </button>

            <button type="button" className="secondary-button" onClick={addToQueue}>
              <ListPlus size={14} />
              В очередь
            </button>

            {isOwner ? (
              <>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setEditing((value) => !value)}
                >
                  <Pencil size={13} />
                  {editing ? 'Свернуть' : 'Редактировать'}
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Удалить трек"
                  onClick={() => {
                    if (window.confirm('Удалить трек навсегда?')) {
                      deleteTrack.mutate();
                    }
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </>
            ) : null}
          </div>

          <AddToPlaylist
            playlists={playlistsQuery.data ?? []}
            trackId={track.id}
            signedIn={Boolean(user)}
            onRequireSignIn={() => openSignIn('login')}
          />
        </div>
      </section>

      {isOwner && editing ? (
        <OwnerEditor
          track={track}
          onDone={() => setEditing(false)}
        />
      ) : null}

      {track.lyrics ? (
        <PageSection>
          <p className="eyebrow">Текст</p>
          <h2 className="mb-4 mt-2 text-xl font-semibold">Лирика</h2>
          <div className="prose-tishe">{track.lyrics}</div>
        </PageSection>
      ) : null}

      <CommentsSection
        track={track}
        trackQueue={queue}
        comments={commentsQuery.data ?? []}
        loading={commentsQuery.isLoading}
        error={Boolean(commentsQuery.error)}
        onRetry={() => void commentsQuery.refetch()}
        signedIn={Boolean(user)}
        onRequireSignIn={() => openSignIn('login')}
      />
    </div>
  );
}

function AddToPlaylist({
  playlists,
  trackId,
  signedIn,
  onRequireSignIn,
}: {
  playlists: PlaylistSummary[];
  trackId: string;
  signedIn: boolean;
  onRequireSignIn: () => void;
}) {
  const [selected, setSelected] = useState('');
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const add = useMutation({
    mutationFn: (playlistId: string) => api.addPlaylistTrack(playlistId, trackId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['playlists'] });
      void queryClient.invalidateQueries({ queryKey: ['playlist', selected] });
      notify('Добавлено в плейлист');
      setSelected('');
    },
    onError: (error: unknown) =>
      notify(error instanceof Error ? error.message : 'Не удалось добавить трек', 'error'),
  });

  if (!signedIn) {
    return (
      <button
        type="button"
        onClick={onRequireSignIn}
        className="mt-5 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
      >
        <Plus size={12} />
        Войдите, чтобы добавить трек в плейлист
      </button>
    );
  }

  if (playlists.length === 0) {
    return (
      <p className="mt-5 text-[11px] text-muted-foreground">
        У вас ещё нет плейлистов.{' '}
        <Link href="/library?tab=playlists" className="text-primary hover:underline">
          Создать первый
        </Link>
        .
      </p>
    );
  }

  return (
    <div className="mt-5 flex max-w-sm items-center gap-2">
      <select
        value={selected}
        onChange={(event) => setSelected(event.target.value)}
        aria-label="Выбрать плейлист"
        className="!h-9 !py-0 !text-[11px]"
      >
        <option value="">Добавить в плейлист…</option>
        {playlists.map((playlist) => (
          <option key={playlist.id} value={playlist.id}>
            {playlist.name}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="secondary-button !min-h-9 !px-3 !text-[11px]"
        disabled={!selected || add.isPending}
        onClick={() => selected && add.mutate(selected)}
      >
        {add.isPending ? <Spinner className="h-3.5 w-3.5" /> : <Plus size={13} />}
        Добавить
      </button>
    </div>
  );
}

function CommentsSection({
  track,
  trackQueue,
  comments,
  loading,
  error,
  onRetry,
  signedIn,
  onRequireSignIn,
}: {
  track: TrackDetail;
  trackQueue: TrackSummary[];
  comments: Comment[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  signedIn: boolean;
  onRequireSignIn: () => void;
}) {
  const player = usePlayer();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [body, setBody] = useState('');
  const [attachTime, setAttachTime] = useState(false);

  const isCurrent = player.current?.id === track.id;
  const timestamp = attachTime && isCurrent ? Math.floor(player.currentTime) : null;

  const add = useMutation({
    mutationFn: () =>
      api.addComment(track.id, {
        body: body.trim(),
        timestampSeconds: timestamp,
      }),
    onSuccess: () => {
      setBody('');
      setAttachTime(false);
      void queryClient.invalidateQueries({ queryKey: ['comments', track.id] });
      void queryClient.invalidateQueries({ queryKey: ['track', track.id] });
      notify('Реакция отправлена');
    },
    onError: (cause: unknown) =>
      notify(cause instanceof Error ? cause.message : 'Не удалось отправить реакцию', 'error'),
  });

  const remove = useMutation({
    mutationFn: (commentId: string) => api.deleteComment(commentId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['comments', track.id] });
      void queryClient.invalidateQueries({ queryKey: ['track', track.id] });
      notify('Комментарий удалён');
    },
    onError: () => notify('Не удалось удалить комментарий', 'error'),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!body.trim()) return;
    add.mutate();
  }

  function jumpTo(seconds: number) {
    if (isCurrent) player.seek(seconds);
    else player.play(track, trackQueue, seconds);
  }

  return (
    <PageSection>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Обратная связь</p>
          <h2 className="mt-2 text-xl font-semibold">
            Реакции слушателей
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {comments.length}{' '}
            {plural(comments.length, 'реакция', 'реакции', 'реакций')} — видит автор
            трека.
          </p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-1">
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index} className="stagger-item border border-border p-4" style={cssVars({ '--stagger-index': index })}>
                  <div className="skeleton-shimmer h-2.5 w-1/3" />
                  <div className="skeleton-shimmer mt-3 h-2.5 w-2/3" />
                </div>
              ))}
            </div>
          ) : error ? (
            <ErrorState message="Не удалось загрузить реакции." onRetry={onRetry} />
          ) : comments.length === 0 ? (
            <div className="panel px-5 py-10 text-center">
              <MessageSquare
                size={20}
                className="mx-auto text-muted-foreground/50"
              />
              <p className="mt-3 text-sm font-semibold">Пока тихо</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Оставьте первую реакцию — особенно если есть момент, который
                зацепил.
              </p>
            </div>
          ) : (
            comments.map((comment, index) => (
              <article
                key={comment.id}
                className="group stagger-item border-b border-border/70 px-1 py-4"
                style={cssVars({ '--stagger-index': index })}
              >
                <div className="flex items-start gap-3">
                  <Cover
                    src={comment.avatarPath}
                    alt={comment.displayName}
                    className="h-8 w-8 rounded-full"
                    iconSize={13}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-semibold">{comment.displayName}</p>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {formatDate(comment.createdAt)}
                      </span>
                      {comment.timestampSeconds != null ? (
                        <button
                          type="button"
                          onClick={() => jumpTo(comment.timestampSeconds ?? 0)}
                          className="inline-flex items-center gap-1 border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] text-primary transition-colors hover:bg-primary/20"
                          title="Перейти к моменту"
                        >
                          <Play size={8} fill="currentColor" />
                          {fmtTime(comment.timestampSeconds)}
                        </button>
                      ) : null}
                    </div>
                    <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-foreground/85">
                      {comment.body}
                    </p>
                  </div>
                  {comment.canDelete ? (
                    <button
                      type="button"
                      className="icon-button !h-7 !w-7 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                      aria-label="Удалить комментарий"
                      onClick={() => remove.mutate(comment.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  ) : null}
                </div>
              </article>
            ))
          )}
        </div>

        <div>
          {signedIn ? (
            <form onSubmit={submit} className="panel sticky top-24 p-5">
              <p className="text-sm font-semibold">Оставить реакцию</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Что слышно? Что работает, а что можно сделать иначе.
              </p>
              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="Например: на 1:12 вступает гитара — мурашки."
                maxLength={1000}
                rows={4}
                className="mt-4"
                aria-label="Текст реакции"
                required
              />
              <label
                className={cn(
                  'mt-3 flex cursor-pointer items-center gap-2 text-[11px]',
                  isCurrent ? 'text-muted-foreground' : 'cursor-not-allowed text-muted-foreground/40',
                )}
              >
                <input
                  type="checkbox"
                  checked={attachTime}
                  disabled={!isCurrent}
                  onChange={(event) => setAttachTime(event.target.checked)}
                  className="accent-primary"
                />
                <Clock3 size={12} />
                {isCurrent
                  ? `Привязать к текущему моменту (${fmtTime(player.currentTime)})`
                  : 'Включите трек, чтобы привязать ко времени'}
              </label>
              <button
                type="submit"
                className="primary-button mt-4 w-full"
                disabled={add.isPending || !body.trim()}
              >
                {add.isPending ? <Spinner className="h-4 w-4" /> : null}
                Отправить
              </button>
            </form>
          ) : (
            <div className="panel sticky top-24 p-5">
              <p className="text-sm font-semibold">Хотите ответить?</p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Войдите, чтобы оставить реакцию с привязкой ко времени —
                или создайте профиль за минуту.
              </p>
              <button
                type="button"
                className="primary-button mt-4 w-full"
                onClick={onRequireSignIn}
              >
                Войти
              </button>
            </div>
          )}
        </div>
      </div>
    </PageSection>
  );
}

function OwnerEditor({
  track,
  onDone,
}: {
  track: TrackDetail;
  onDone: () => void;
}) {
  const [title, setTitle] = useState(track.title);
  const [albumTitle, setAlbumTitle] = useState(track.albumTitle ?? '');
  const [genre, setGenre] = useState(track.genre ?? '');
  const [lyrics, setLyrics] = useState(track.lyrics ?? '');
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const update = useMutation({
    mutationFn: () =>
      api.updateTrack(track.id, {
        title: title.trim(),
        albumTitle: albumTitle.trim() || null,
        genre: genre.trim() || null,
        lyrics: lyrics.trim() || null,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['track', track.id] });
      void queryClient.invalidateQueries({ queryKey: ['artist', track.artistSlug] });
      void queryClient.invalidateQueries({ queryKey: ['studio'] });
      notify('Трек обновлён');
      onDone();
    },
    onError: (error: unknown) =>
      notify(error instanceof Error ? error.message : 'Не удалось обновить трек', 'error'),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    update.mutate();
  }

  return (
    <form onSubmit={submit} className="panel space-y-4 p-5 sm:p-6">
      <div>
        <p className="eyebrow">Редактор</p>
        <h2 className="mt-2 text-lg font-semibold">Данные трека</h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="track-title" className="mb-1.5 block">
            Название
          </label>
          <input
            id="track-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={160}
            required
          />
        </div>
        <div>
          <label htmlFor="track-album" className="mb-1.5 block">
            Альбом / релиз
          </label>
          <input
            id="track-album"
            value={albumTitle}
            onChange={(event) => setAlbumTitle(event.target.value)}
            maxLength={160}
          />
        </div>
        <div>
          <label htmlFor="track-genre" className="mb-1.5 block">
            Жанр
          </label>
          <input
            id="track-genre"
            value={genre}
            onChange={(event) => setGenre(event.target.value)}
            maxLength={60}
          />
        </div>
      </div>
      <div>
        <label htmlFor="track-lyrics" className="mb-1.5 block">
          Текст
        </label>
        <textarea
          id="track-lyrics"
          value={lyrics}
          onChange={(event) => setLyrics(event.target.value)}
          rows={6}
          maxLength={20000}
        />
      </div>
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
