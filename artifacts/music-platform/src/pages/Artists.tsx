import { Link } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';

import { api } from '@/lib/api';
import { formatNumber, plural } from '@/lib/format';
import { Cover, EmptyState, ErrorState, PageSection, Skeleton, useDocumentTitle } from '@/components/common';
import { StaggerItem, cssVars } from '@/components/motion';

export default function ArtistsPage() {
  useDocumentTitle('Артисты — тише.');
  const artists = useQuery({ queryKey: ['artists'], queryFn: api.artists });
  const list = artists.data ?? [];

  return (
    <div className="space-y-8">
      <header className="reveal max-w-3xl">
        <p className="eyebrow">Сцена</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Независимые артисты
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Люди, которые выпускают музыку сами. Слушайте релизы, подписывайтесь и
          оставляйте реакции — артисты увидят их без посредников.
        </p>
      </header>

      {artists.isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="stagger-item border border-border"
              style={cssVars({ '--stagger-index': index })}
            >
              <Skeleton className="h-32 w-full" />
              <div className="p-4">
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="mt-3 h-2.5 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : artists.error ? (
        <ErrorState
          message="Не удалось загрузить список артистов."
          onRetry={() => void artists.refetch()}
        />
      ) : list.length === 0 ? (
        <EmptyState
          title="Пока никого нет"
          description="Первый артист появится здесь сразу после регистрации и загрузки трека."
          actionLabel="Открыть студию"
          actionHref="/studio"
        />
      ) : (
        <PageSection className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((artist, index) => (
            <StaggerItem key={artist.id} index={index}>
              <Link
                href={`/artists/${artist.slug}`}
                className="group flex h-full flex-col border border-border transition-colors hover:border-primary/40"
              >
              <div className="relative">
                <Cover
                  src={artist.bannerPath ?? artist.avatarPath}
                  alt={artist.name}
                  className="h-32 w-full opacity-80 transition-opacity group-hover:opacity-100"
                  iconSize={24}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
                <div className="absolute -bottom-6 left-4">
                  <Cover
                    src={artist.avatarPath}
                    alt={artist.name}
                    className="h-14 w-14 rounded-full border-2 border-background"
                    iconSize={18}
                  />
                </div>
                <ArrowUpRight
                  size={16}
                  className="absolute right-4 top-4 text-white/40 transition-colors group-hover:text-primary"
                />
              </div>

              <div className="flex flex-1 flex-col px-4 pb-4 pt-8">
                <h2 className="text-base font-semibold">{artist.name}</h2>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {artist.bio ?? 'Независимый артист на тише.'}
                </p>
                <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                  <span>
                    {artist.trackCount}{' '}
                    {plural(artist.trackCount, 'трек', 'трека', 'треков')}
                  </span>
                  <span>
                    {formatNumber(artist.followerCount)}{' '}
                    {plural(artist.followerCount, 'подписчик', 'подписчика', 'подписчиков')}
                  </span>
                  <span>{formatNumber(artist.playCount)} прослушиваний</span>
                </div>
              </div>
              </Link>
            </StaggerItem>
          ))}
        </PageSection>
      )}
    </div>
  );
}
