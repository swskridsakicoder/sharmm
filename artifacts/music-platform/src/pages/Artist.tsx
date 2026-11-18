import { useParams } from 'wouter';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Play, UserPlus } from 'lucide-react';

import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatNumber, plural } from '@/lib/format';
import { useToast } from '@/lib/toast';
import {
  Cover,
  ErrorState,
  PageSection,
  Skeleton,
  useDocumentTitle,
} from '@/components/common';
import { TrackListSkeleton, TrackRow } from '@/components/track';
import { usePlayer } from '@/features/player/PlayerProvider';

export default function ArtistPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug ?? '';
  const { user, openSignIn } = useAuth();
  const { playQueue } = usePlayer();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const artistQuery = useQuery({
    queryKey: ['artist', slug],
    queryFn: () => api.artist(slug),
    enabled: Boolean(slug),
  });

  const data = artistQuery.data;
  const artist = data?.artist;
  const tracks = data?.tracks ?? [];

  useDocumentTitle(artist ? `${artist.name} — тише.` : 'Артист — тише.');

  const follow = useMutation({
    mutationFn: async (next: boolean) => {
      if (!artist) return;
      if (next) await api.follow(artist.id);
      else await api.unfollow(artist.id);
    },
    onSuccess: (_result, next) => {
      queryClient.setQueryData(
        ['artist', slug],
        (current: typeof data) =>
          current
            ? {
                ...current,
                isFollowing: next,
                artist: {
                  ...current.artist,
                  followerCount: Math.max(
                    current.artist.followerCount + (next ? 1 : -1),
                    0,
                  ),
                },
              }
            : current,
      );
      void queryClient.invalidateQueries({ queryKey: ['artists'] });
      notify(next ? 'Вы подписались на артиста' : 'Вы отписались');
    },
    onError: () => notify('Не удалось изменить подписку', 'error'),
  });

  function toggleFollow() {
    if (!user) {
      openSignIn('login');
      return;
    }
    follow.mutate(!data?.isFollowing);
  }

  if (artistQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-56 w-full sm:h-72" />
        <div className="px-2">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="mt-3 h-3 w-2/3" />
        </div>
        <TrackListSkeleton />
      </div>
    );
  }

  if (artistQuery.error || !artist) {
    return (
      <PageSection>
        <ErrorState
          level={1}
          title="Артист не найден"
          message="Возможно, ссылка устарела."
          onRetry={() => void artistQuery.refetch()}
        />
      </PageSection>
    );
  }

  return (
    <div className="space-y-10">
      <header className="reveal relative overflow-hidden border border-border">
        <Cover
          src={artist.bannerPath ?? artist.avatarPath}
          alt={artist.name}
          className="h-56 w-full opacity-70 sm:h-72"
          iconSize={40}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/55 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end gap-5 p-5 sm:p-7">
          <Cover
            src={artist.avatarPath}
            alt={artist.name}
            className="h-20 w-20 rounded-full border-2 border-background shadow-2xl sm:h-24 sm:w-24"
            iconSize={26}
          />
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-primary">
              Независимый артист
            </p>
            <h1 className="mt-1.5 text-3xl font-semibold leading-tight sm:text-4xl">
              {artist.name}
            </h1>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
              <span>
                {artist.trackCount}{' '}
                {plural(artist.trackCount, 'трек', 'трека', 'треков')}
              </span>
              <span>
                {formatNumber(artist.followerCount)}{' '}
                {plural(artist.followerCount, 'подписчик', 'подписчика', 'подписчиков')}
              </span>
              <span>{formatNumber(artist.playCount)} прослушиваний</span>
            </p>
          </div>
        </div>
      </header>

      <PageSection className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div>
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
            <button
              type="button"
              className={
                data?.isFollowing
                  ? 'secondary-button !border-primary/40 !text-primary'
                  : 'secondary-button'
              }
              onClick={toggleFollow}
              disabled={follow.isPending}
            >
              {data?.isFollowing ? <Check size={14} /> : <UserPlus size={14} />}
              {data?.isFollowing ? 'Вы подписаны' : 'Подписаться'}
            </button>
          </div>

          <p className="mt-6 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {artist.bio ?? 'Артист пока не рассказал о себе.'}
          </p>
        </div>

        <div className="panel p-5">
          <p className="eyebrow">Прямая связь</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Подписка добавляет релизы артиста на главную. Реакции на треках видит
            сам автор — это не комментарии в пустоту.
          </p>
        </div>
      </PageSection>

      <PageSection>
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 className="text-xl font-semibold">Релизы</h2>
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            {tracks.length} {plural(tracks.length, 'трек', 'трека', 'треков')}
          </span>
        </div>

        {tracks.length === 0 ? (
          <p className="panel px-5 py-10 text-center text-sm text-muted-foreground">
            У артиста пока нет опубликованных треков.
          </p>
        ) : (
          <div className="border-t border-border">
            {tracks.map((track, index) => (
              <TrackRow
                key={track.id}
                track={track}
                position={index + 1}
                index={index}
                queue={tracks}
              />
            ))}
          </div>
        )}
      </PageSection>
    </div>
  );
}
