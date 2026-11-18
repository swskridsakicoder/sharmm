import type { ReactNode } from 'react';
import { Link, useSearch } from 'wouter';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';

import { api } from '@/lib/api';
import { formatNumber, plural } from '@/lib/format';
import { useDocumentTitle } from '@/components/common';
import { Cover, EmptyState, ErrorState, PageSection, SectionHeader } from '@/components/common';
import { StaggerItem } from '@/components/motion';
import { TrackCard, TrackGridSkeleton, TrackListSkeleton, TrackRow } from '@/components/track';
import { PlaylistCard } from '@/components/playlist';

export default function SearchPage() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const q = (params.get('q') ?? '').trim();
  const genre = (params.get('genre') ?? '').trim();
  const sort = params.get('sort') === 'popular' ? 'popular' : 'new';

  useDocumentTitle(
    q
      ? `Поиск: ${q} — тише.`
      : genre
        ? `${genre} — тише.`
        : 'Каталог — тише.',
  );

  const searchQuery = useQuery({
    queryKey: ['search', q],
    queryFn: () => api.search(q),
    enabled: q.length > 0,
  });

  const browseQuery = useInfiniteQuery({
    queryKey: ['tracks', genre, sort],
    queryFn: ({ pageParam }) =>
      api.tracks({
        page: pageParam,
        limit: 24,
        genre: genre || undefined,
        sort,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, pages) =>
      lastPage.hasMore ? pages.length + 1 : undefined,
    enabled: q.length === 0,
  });

  const loading = q ? searchQuery.isLoading : browseQuery.isLoading;
  const error = q ? searchQuery.error : browseQuery.error;

  const tracks = q
    ? (searchQuery.data?.tracks ?? [])
    : (browseQuery.data?.pages.flatMap((page) => page.items) ?? []);
  const artists = q ? (searchQuery.data?.artists ?? []) : [];
  const playlists = q ? (searchQuery.data?.playlists ?? []) : [];
  const empty =
    q.length > 0 &&
    !loading &&
    tracks.length === 0 &&
    artists.length === 0 &&
    playlists.length === 0;

  function hrefWith(next: Record<string, string | undefined>) {
    const merged: Record<string, string | undefined> = {
      q: q || undefined,
      genre: genre || undefined,
      sort: sort !== 'new' ? sort : undefined,
      ...next,
    };
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(merged)) {
      if (value) search.set(key, value);
    }
    const suffix = search.toString();
    return `/search${suffix ? `?${suffix}` : ''}`;
  }

  return (
    <div className="space-y-10">
      <header className="reveal">
        <p className="eyebrow">
          {q ? 'Результаты поиска' : genre ? 'Жанр' : 'Каталог'}
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-2">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {q ? `«${q}»` : genre || 'Вся музыка'}
          </h1>
          {(q || genre) && (
            <Link
              href="/search"
              className="ghost-button !min-h-0 !px-1 !py-1 text-[11px]"
            >
              <X size={12} />
              Сбросить
            </Link>
          )}
        </div>
        {q ? (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Ищем по названию трека, альбому, жанру и имени артиста.
          </p>
        ) : null}
      </header>

      {error ? (
        <ErrorState
          message="Не удалось загрузить каталог. Проверьте соединение с сервером."
          onRetry={() => {
            if (q) void searchQuery.refetch();
            else void browseQuery.refetch();
          }}
        />
      ) : empty ? (
        <EmptyState
          title="Ничего не найдено"
          description="Попробуйте другое написание, более короткий запрос или откройте каталог целиком."
          actionLabel="Весь каталог"
          actionHref="/search"
        />
      ) : loading ? (
        <>
          <TrackListSkeleton count={6} />
          <TrackGridSkeleton count={4} />
        </>
      ) : (
        <div className="space-y-12">
          {!q ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                {tracks.length} {plural(tracks.length, 'трек', 'трека', 'треков')}
                {browseQuery.hasNextPage ? ' · есть ещё' : ''}
              </p>
              <div className="flex items-center gap-1">
                <SortLink
                  href={hrefWith({ sort: undefined })}
                  active={sort === 'new'}
                >
                  Новые
                </SortLink>
                <SortLink
                  href={hrefWith({ sort: 'popular' })}
                  active={sort === 'popular'}
                >
                  Популярные
                </SortLink>
              </div>
            </div>
          ) : null}

          {tracks.length > 0 ? (
            <PageSection>
              {q ? (
                <SectionHeader
                  eyebrow="Треки"
                  title={`${tracks.length} ${plural(tracks.length, 'результат', 'результата', 'результатов')}`}
                />
              ) : null}
              {q ? (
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
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {tracks.map((track, index) => (
                      <TrackCard
                        key={track.id}
                        track={track}
                        queue={tracks}
                        index={index}
                      />
                    ))}
                  </div>
                  {browseQuery.hasNextPage ? (
                    <div className="mt-8 flex justify-center">
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => void browseQuery.fetchNextPage()}
                        disabled={browseQuery.isFetchingNextPage}
                      >
                        {browseQuery.isFetchingNextPage
                          ? 'Загружаем…'
                          : 'Показать ещё'}
                      </button>
                    </div>
                  ) : null}
                </>
              )}
            </PageSection>
          ) : null}

          {artists.length > 0 ? (
            <PageSection>
              <SectionHeader eyebrow="Артисты" title="Кого нашли" />
              <div className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
                {artists.map((artist, index) => (
                  <StaggerItem key={artist.id} index={index} className="bg-background">
                    <Link
                      href={`/artists/${artist.slug}`}
                      className="flex h-full items-center gap-3 p-4 transition-colors hover:bg-white/[0.03]"
                    >
                      <Cover
                        src={artist.avatarPath}
                        alt={artist.name}
                        className="h-12 w-12 rounded-full"
                        iconSize={18}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{artist.name}</p>
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {artist.trackCount}{' '}
                          {plural(artist.trackCount, 'трек', 'трека', 'треков')} ·{' '}
                          {formatNumber(artist.playCount)} прослушиваний
                        </p>
                      </div>
                    </Link>
                  </StaggerItem>
                ))}
              </div>
            </PageSection>
          ) : null}

          {playlists.length > 0 ? (
            <PageSection>
              <SectionHeader eyebrow="Плейлисты" title="Собрания слушателей" />
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {playlists.map((playlist, index) => (
                  <StaggerItem key={playlist.id} index={index}>
                    <PlaylistCard playlist={playlist} />
                  </StaggerItem>
                ))}
              </div>
            </PageSection>
          ) : null}

          {!q && tracks.length === 0 ? (
            <EmptyState
              title="Здесь пока тихо"
              description="В этом жанре ещё нет релизов. Загляните в весь каталог."
              actionLabel="Весь каталог"
              actionHref="/search"
            />
          ) : null}
        </div>
      )}
    </div>
  );
}

function SortLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={
        active
          ? 'border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-primary'
          : 'border border-transparent px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-foreground'
      }
    >
      {children}
    </Link>
  );
}
