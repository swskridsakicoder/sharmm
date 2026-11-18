import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'wouter';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Heart,
  MessageSquare,
  Music2,
  Play,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';

import { api, ApiError, readAudioDuration } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, formatNumber, fmtTime, plural } from '@/lib/format';
import { useToast } from '@/lib/toast';
import {
  Cover,
  EmptyState,
  ErrorState,
  PageSection,
  SectionHeader,
  Spinner,
  Stat,
  useDocumentTitle,
} from '@/components/common';
import { usePlayer } from '@/features/player/PlayerProvider';
import { StaggerItem, cssVars } from '@/components/motion';
import type { ArtistSummary, StudioStats, TrackSummary } from '@/lib/types';

export default function StudioPage() {
  useDocumentTitle('Студия — тише.');
  const { user, loading, openSignIn } = useAuth();

  const statsQuery = useQuery({
    queryKey: ['studio'],
    queryFn: api.studioStats,
    enabled: Boolean(user),
    retry: false,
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
          title="Студия для артистов"
          description="Войдите, чтобы загружать треки и видеть честную аналитику: прослушивания, дохождения и реакции."
        >
          <div className="mt-4 flex w-full max-w-xs flex-col gap-2 sm:flex-row">
            <button
              type="button"
              className="primary-button flex-1"
              onClick={() => openSignIn('register')}
            >
              Стать артистом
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

  const noArtist =
    statsQuery.error instanceof ApiError && statsQuery.error.status === 404;

  if (noArtist) {
    return (
      <div className="space-y-8">
        <header>
          <p className="eyebrow">Студия</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Создайте профиль артиста
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Один аккаунт — один артист. После создания профиля вы сможете
            загружать треки, собирать статистику и отвечать на реакции.
          </p>
        </header>
        <CreateArtistForm />
      </div>
    );
  }

  if (statsQuery.isLoading) {
    return (
      <div className="space-y-6">
        <div className="skeleton-shimmer h-32" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="skeleton-shimmer h-24" />
          ))}
        </div>
      </div>
    );
  }

  if (statsQuery.error || !statsQuery.data) {
    return (
      <ErrorState
        message="Не удалось загрузить студию."
        onRetry={() => void statsQuery.refetch()}
      />
    );
  }

  return <StudioDashboard stats={statsQuery.data} />;
}

function StudioDashboard({ stats }: { stats: StudioStats }) {
  const { artist } = stats;

  const artistQuery = useQuery({
    queryKey: ['artist', artist.slug],
    queryFn: () => api.artist(artist.slug),
  });

  const tracks = artistQuery.data?.tracks ?? [];

  return (
    <div className="space-y-12">
      <header className="reveal flex flex-wrap items-end justify-between gap-6 border-b border-border pb-7">
        <div className="flex items-end gap-4">
          <Cover
            src={artist.avatarPath}
            alt={artist.name}
            className="h-16 w-16 rounded-full border border-border"
            iconSize={22}
          />
          <div>
            <p className="eyebrow">Студия</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">
              {artist.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              <span>
                {stats.tracks} {plural(stats.tracks, 'трек', 'трека', 'треков')}
              </span>
              <span>
                {formatNumber(stats.followers)}{' '}
                {plural(stats.followers, 'подписчик', 'подписчика', 'подписчиков')}
              </span>
            </div>
          </div>
        </div>
        <Link href={`/artists/${artist.slug}`} className="secondary-button">
          Публичная страница
          <ArrowUpRight size={14} />
        </Link>
      </header>

      <PageSection>
        <SectionHeader
          eyebrow="За всё время"
          title="Аналитика"
          description="Считаются только квалифицированные прослушивания: трек должен прозвучать не меньше порога или до конца."
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StaggerItem index={0}>
            <Stat
              label="Прослушивания"
              value={formatNumber(stats.plays)}
              hint={`${formatNumber(stats.last30Days)} за последние 30 дней`}
            />
          </StaggerItem>
          <StaggerItem index={1}>
            <Stat
              label="Уникальные слушатели"
              value={formatNumber(stats.uniqueListeners)}
              hint="По аккаунтам и анонимным сессиям"
            />
          </StaggerItem>
          <StaggerItem index={2}>
            <Stat
              label="Доходят до конца"
              value={`${stats.completionRate}%`}
              hint="Доля завершённых прослушиваний"
            />
          </StaggerItem>
          <StaggerItem index={3}>
            <Stat
              label="Среднее время"
              value={fmtTime(stats.avgListenSeconds)}
              hint="На одно прослушивание"
            />
          </StaggerItem>
        </div>
      </PageSection>

      <PageSection className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <SectionHeader eyebrow="Динамика" title="14 дней" />
          <DailyChart daily={stats.daily} />
        </div>
        <div>
          <SectionHeader eyebrow="Вовлечение" title="Социальные сигналы" />
          <div className="grid grid-cols-3 gap-3">
            <MiniStat index={0} icon={<Heart size={13} />} label="Лайки" value={stats.favorites} />
            <MiniStat
              index={1}
              icon={<MessageSquare size={13} />}
              label="Реакции"
              value={stats.comments}
            />
            <MiniStat
              index={2}
              icon={<Users size={13} />}
              label="Подписки"
              value={stats.followers}
            />
          </div>
          <div className="panel mt-4 p-4">
            <p className="eyebrow">Что важно</p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Высокий процент дохождения — сильный сигнал. Если трек слушают
              часто, но бросают рано, посмотрите реакции ко времени: там обычно
              и находится причина.
            </p>
          </div>
        </div>
      </PageSection>

      {stats.topTracks.length > 0 ? (
        <PageSection>
          <SectionHeader eyebrow="Топ" title="Лучшие треки" />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                  <th className="py-2 pr-3 font-normal">Трек</th>
                  <th className="px-3 py-2 text-right font-normal">Прослушивания</th>
                  <th className="px-3 py-2 text-right font-normal">До конца</th>
                </tr>
              </thead>
              <tbody>
                {stats.topTracks.map((track) => (
                  <tr key={track.id} className="border-b border-border/60">
                    <td className="py-3 pr-3">
                      <Link
                        href={`/tracks/${track.id}`}
                        className="flex items-center gap-2.5 text-[13px] font-medium hover:text-primary"
                      >
                        <Cover
                          src={track.coverPath}
                          alt={track.title}
                          className="h-8 w-8"
                          iconSize={12}
                        />
                        {track.title}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs text-muted-foreground">
                      {formatNumber(track.plays)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs text-muted-foreground">
                      {track.completionRate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </PageSection>
      ) : null}

      <PageSection>
        <SectionHeader
          eyebrow="Релизы"
          title="Ваши треки"
          description="Новый релиз появляется в каталоге сразу после загрузки."
        />
        <UploadTrackForm artistSlug={artist.slug} />
        <div className="mt-8">
          {artistQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index} className="skeleton-shimmer h-14" />
              ))}
            </div>
          ) : tracks.length === 0 ? (
            <p className="panel px-5 py-10 text-center text-sm text-muted-foreground">
              Пока нет треков. Загрузите первый — это займёт минуту.
            </p>
          ) : (
            <StudioTrackList tracks={tracks} slug={artist.slug} />
          )}
        </div>
      </PageSection>

      <PageSection>
        <SectionHeader eyebrow="Профиль" title="Как вас видят слушатели" />
        <EditArtistForm artist={artist} />
      </PageSection>
    </div>
  );
}

function DailyChart({ daily }: { daily: StudioStats['daily'] }) {
  if (daily.length === 0) {
    return (
      <div className="panel flex h-40 items-center justify-center text-xs text-muted-foreground">
        Пока нет данных за 14 дней.
      </div>
    );
  }

  const max = Math.max(1, ...daily.map((point) => point.plays));

  return (
    <div className="panel p-4">
      <div className="flex h-40 items-end gap-1.5">
        {daily.map((point, index) => {
          const height = Math.max((point.plays / max) * 100, 2);
          return (
            <div key={point.day} className="group flex h-full flex-1 flex-col justify-end">
              <div className="relative flex h-full items-end">
                <div
                  className="chart-bar w-full bg-primary/55 transition-colors group-hover:bg-primary"
                  style={{ height: `${height}%`, ...cssVars({ '--stagger-index': index }) }}
                  title={`${point.day}: ${point.plays}`}
                />
              </div>
              <span className="mt-1.5 hidden text-center font-mono text-[8px] text-muted-foreground sm:block">
                {point.day.slice(5).replace('-', '.')}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MiniStat({
  icon,
  label,
  value,
  index = 0,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  index?: number;
}) {
  return (
    <div
      className="panel stagger-item px-3 py-3"
      style={cssVars({ '--stagger-index': index })}
    >
      <span className="text-muted-foreground">{icon}</span>
      <p className="mt-2 font-display text-lg font-semibold">
        {formatNumber(value)}
      </p>
      <p className="mt-0.5 text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}

function CreateArtistForm() {
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const { notify } = useToast();
  const queryClient = useQueryClient();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      let avatarPath: string | null = null;
      if (avatarFile) avatarPath = await api.uploadFile(avatarFile);
      await api.createArtist({
        name: name.trim(),
        bio: bio.trim() || null,
        avatarPath,
      });
      await queryClient.invalidateQueries({ queryKey: ['studio'] });
      await queryClient.invalidateQueries({ queryKey: ['artists'] });
      notify('Профиль артиста создан');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Не удалось создать профиль', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="panel max-w-2xl space-y-4 p-6">
      <div>
        <label htmlFor="artist-name" className="mb-1.5 block">
          Имя артиста *
        </label>
        <input
          id="artist-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Как вас подписывать"
          maxLength={100}
          required
        />
      </div>
      <div>
        <label htmlFor="artist-bio" className="mb-1.5 block">
          О себе
        </label>
        <textarea
          id="artist-bio"
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          placeholder="Где пишете, на чём играете, что важно знать слушателю"
          maxLength={2000}
          rows={4}
        />
      </div>
      <FileField
        label="Аватар"
        accept="image/*"
        file={avatarFile}
        onChange={setAvatarFile}
        hint="JPG, PNG, WebP"
      />
      <button type="submit" className="primary-button" disabled={busy || !name.trim()}>
        {busy ? <Spinner className="h-4 w-4" /> : null}
        Создать профиль
      </button>
    </form>
  );
}

function EditArtistForm({ artist }: { artist: ArtistSummary }) {
  const [name, setName] = useState(artist.name);
  const [bio, setBio] = useState(artist.bio ?? '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const update = useMutation({
    mutationFn: async () => {
      const avatarPath = avatarFile ? await api.uploadFile(avatarFile) : undefined;
      const bannerPath = bannerFile ? await api.uploadFile(bannerFile) : undefined;
      return api.updateArtist({
        name: name.trim(),
        bio: bio.trim() || null,
        ...(avatarPath ? { avatarPath } : {}),
        ...(bannerPath ? { bannerPath } : {}),
      });
    },
    onSuccess: () => {
      setAvatarFile(null);
      setBannerFile(null);
      void queryClient.invalidateQueries({ queryKey: ['studio'] });
      void queryClient.invalidateQueries({ queryKey: ['artist', artist.slug] });
      notify('Профиль обновлён');
    },
    onError: (error: unknown) =>
      notify(error instanceof Error ? error.message : 'Не удалось обновить профиль', 'error'),
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim()) update.mutate();
      }}
      className="panel max-w-3xl space-y-4 p-6"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="edit-artist-name" className="mb-1.5 block">
            Имя артиста
          </label>
          <input
            id="edit-artist-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            required
          />
        </div>
        <div>
          <label htmlFor="edit-artist-bio" className="mb-1.5 block">
            О себе
          </label>
          <textarea
            id="edit-artist-bio"
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            maxLength={2000}
            rows={2}
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FileField
          label="Новый аватар"
          accept="image/*"
          file={avatarFile}
          onChange={setAvatarFile}
          hint="Квадратное изображение"
        />
        <FileField
          label="Новый баннер"
          accept="image/*"
          file={bannerFile}
          onChange={setBannerFile}
          hint="Широкое изображение"
        />
      </div>
      <button type="submit" className="primary-button" disabled={update.isPending}>
        {update.isPending ? <Spinner className="h-4 w-4" /> : null}
        Сохранить профиль
      </button>
    </form>
  );
}

function UploadTrackForm({ artistSlug }: { artistSlug: string }) {
  const [title, setTitle] = useState('');
  const [albumTitle, setAlbumTitle] = useState('');
  const [genre, setGenre] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [stage, setStage] = useState<string | null>(null);
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const create = useMutation({
    mutationFn: async () => {
      if (!audioFile) throw new Error('Добавьте аудиофайл');
      setStage('Читаем длительность…');
      const duration = await readAudioDuration(audioFile);
      setStage('Загружаем аудио…');
      const audioPath = await api.uploadFile(audioFile);
      let coverPath: string | null = null;
      if (coverFile) {
        setStage('Загружаем обложку…');
        coverPath = await api.uploadFile(coverFile);
      }
      setStage('Публикуем…');
      return api.createTrack({
        title: title.trim(),
        audioPath,
        coverPath,
        durationSeconds: duration,
        albumTitle: albumTitle.trim() || null,
        genre: genre.trim() || null,
        lyrics: lyrics.trim() || null,
      });
    },
    onSuccess: () => {
      setTitle('');
      setAlbumTitle('');
      setGenre('');
      setLyrics('');
      setAudioFile(null);
      setCoverFile(null);
      setStage(null);
      void queryClient.invalidateQueries({ queryKey: ['studio'] });
      void queryClient.invalidateQueries({ queryKey: ['artist', artistSlug] });
      void queryClient.invalidateQueries({ queryKey: ['home'] });
      void queryClient.invalidateQueries({ queryKey: ['artists'] });
      notify('Трек опубликован');
    },
    onError: (error: unknown) => {
      setStage(null);
      notify(error instanceof Error ? error.message : 'Не удалось загрузить трек', 'error');
    },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (title.trim() && audioFile) create.mutate();
      }}
      className="panel space-y-4 p-5 sm:p-6"
    >
      <div className="flex items-center gap-2">
        <Upload size={15} className="text-primary" />
        <h3 className="text-sm font-semibold">Новый трек</h3>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="upload-title" className="mb-1.5 block">
            Название *
          </label>
          <input
            id="upload-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={160}
            required
          />
        </div>
        <div>
          <label htmlFor="upload-album" className="mb-1.5 block">
            Альбом / релиз
          </label>
          <input
            id="upload-album"
            value={albumTitle}
            onChange={(event) => setAlbumTitle(event.target.value)}
            maxLength={160}
          />
        </div>
        <div>
          <label htmlFor="upload-genre" className="mb-1.5 block">
            Жанр
          </label>
          <input
            id="upload-genre"
            value={genre}
            onChange={(event) => setGenre(event.target.value)}
            maxLength={60}
            placeholder="эмбиент, инди, лоу-фай…"
          />
        </div>
        <FileField
          label="Обложка"
          accept="image/*"
          file={coverFile}
          onChange={setCoverFile}
          hint="Квадратное изображение"
        />
      </div>

      <FileField
        label="Аудиофайл *"
        accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.flac"
        file={audioFile}
        onChange={setAudioFile}
        hint="MP3, M4A, AAC, WAV, OGG, FLAC до 80 МБ"
      />

      <div>
        <label htmlFor="upload-lyrics" className="mb-1.5 block">
          Текст песни
        </label>
        <textarea
          id="upload-lyrics"
          value={lyrics}
          onChange={(event) => setLyrics(event.target.value)}
          maxLength={20000}
          rows={3}
          placeholder="Необязательно"
        />
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          className="primary-button"
          disabled={create.isPending || !title.trim() || !audioFile}
        >
          {create.isPending ? <Spinner className="h-4 w-4" /> : <Upload size={14} />}
          Опубликовать
        </button>
        {stage ? (
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            {stage}
          </span>
        ) : null}
      </div>
    </form>
  );
}

function StudioTrackList({ tracks, slug }: { tracks: TrackSummary[]; slug: string }) {
  const { playQueue } = usePlayer();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const remove = useMutation({
    mutationFn: (trackId: string) => api.deleteTrack(trackId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['studio'] });
      void queryClient.invalidateQueries({ queryKey: ['artist', slug] });
      void queryClient.invalidateQueries({ queryKey: ['home'] });
      void queryClient.invalidateQueries({ queryKey: ['artists'] });
      notify('Трек удалён');
    },
    onError: () => notify('Не удалось удалить трек', 'error'),
  });

  return (
    <div className="border-t border-border">
      {tracks.map((track, index) => (
        <div
          key={track.id}
          className="group stagger-item flex items-center gap-3 border-b border-border/60 py-2.5"
          style={cssVars({ '--stagger-index': index })}
        >
          <span className="w-5 text-center font-mono text-[10px] text-muted-foreground">
            {index + 1}
          </span>
          <Cover
            src={track.coverPath}
            alt={track.title}
            className="h-9 w-9"
            iconSize={13}
          />
          <div className="min-w-0 flex-1">
            <Link
              href={`/tracks/${track.id}`}
              className="block truncate text-[13px] font-medium hover:text-primary"
            >
              {track.title}
            </Link>
            <p className="truncate font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground/55">
              {formatDate(track.publishedAt)} · {formatNumber(track.playCount)}{' '}
              {plural(track.playCount, 'прослушивание', 'прослушивания', 'прослушиваний')}
            </p>
          </div>
          <button
            type="button"
            className="icon-button !h-8 !w-8"
            onClick={() => playQueue(tracks, index)}
            aria-label={`Слушать ${track.title}`}
          >
            <Play size={13} />
          </button>
          <Link
            href={`/tracks/${track.id}`}
            className="icon-button !h-8 !w-8"
            aria-label="Открыть и редактировать"
          >
            <Music2 size={14} />
          </Link>
          <button
            type="button"
            className="icon-button !h-8 !w-8 hover:!text-destructive"
            aria-label={`Удалить ${track.title}`}
            onClick={() => {
              if (window.confirm(`Удалить «${track.title}» навсегда?`)) {
                remove.mutate(track.id);
              }
            }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

function FileField({
  label,
  accept,
  file,
  onChange,
  hint,
}: {
  label: string;
  accept: string;
  file: File | null;
  onChange: (file: File | null) => void;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer flex-col gap-1 border border-dashed border-border px-3 py-2.5 transition-colors hover:border-primary/40">
      <span className="flex items-center justify-between gap-2 text-[11px] text-foreground">
        {label}
        <span className="truncate font-mono text-[10px] text-muted-foreground">
          {file ? file.name : 'Выбрать файл'}
        </span>
      </span>
      {hint ? (
        <span className="text-[10px] text-muted-foreground">{hint}</span>
      ) : null}
      <input
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
      />
    </label>
  );
}
