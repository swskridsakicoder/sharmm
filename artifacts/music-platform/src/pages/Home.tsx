import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Clock3, MessageSquare, Play, Sparkles } from 'lucide-react';

import { api } from '@/lib/api';
import { formatNumber, plural } from '@/lib/format';
import { useAuth } from '@/lib/auth';
import { useDocumentTitle } from '@/components/common';
import { Cover, ErrorState, PageSection, SectionHeader } from '@/components/common';
import {
  AnimatedNumber,
  Reveal,
  Stagger,
  StaggerItem,
  cssVars,
} from '@/components/motion';
import { TrackCard, TrackGridSkeleton, TrackRow, TrackListSkeleton } from '@/components/track';
import { usePlayer } from '@/features/player/PlayerProvider';

export default function HomePage() {
  useDocumentTitle('тише. — независимая музыка, которую слышно');
  const { user, openSignIn } = useAuth();
  const { playQueue } = usePlayer();
  const home = useQuery({ queryKey: ['home'], queryFn: api.home });

  const data = home.data;
  const newReleases = data?.newReleases ?? [];
  const featured = newReleases[0];

  return (
    <div className="space-y-16">
      {/* Hero */}
      <PageSection className="grid items-end gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-12">
        <div>
          <Reveal className="flex items-center gap-3">
            <span className="accent-breathe h-1.5 w-1.5 rounded-full bg-primary" />
            <p className="eyebrow">Независимая сцена · {new Date().getFullYear()}</p>
          </Reveal>
          <div className="relative mt-5">
            <span className="hero-glow" aria-hidden="true" />
            <Reveal delay={80} className="relative">
              <h1 className="max-w-2xl text-[42px] font-bold leading-[0.98] tracking-[-0.045em] sm:text-[56px] lg:text-[64px]">
                Музыка,
                <br />
                которую <span className="text-primary">слышно</span>.
              </h1>
            </Reveal>
          </div>
          <Reveal delay={160}>
            <p className="mt-6 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              тише. — это не поток бесконечных плейлистов. Здесь слушают
              внимательнее: оставляют реакции с привязкой ко времени, а артисты
              видят, где именно их музыка трогает людей.
            </p>
          </Reveal>

          <Reveal delay={240} className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="primary-button"
              disabled={newReleases.length === 0}
              onClick={() => playQueue(newReleases, 0)}
            >
              <Play size={14} fill="currentColor" />
              Слушать новинки
            </button>
            <Link href="/artists" className="secondary-button">
              Открыть артистов
              <ArrowRight size={14} />
            </Link>
            {!user ? (
              <button
                type="button"
                className="ghost-button"
                onClick={() => openSignIn('register')}
              >
                <Sparkles size={14} />
                Создать профиль
              </button>
            ) : null}
          </Reveal>

          <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4 border-t border-border pt-6">
            <MiniMetric
              label="Релизов"
              value={data ? data.stats.tracks : null}
              index={0}
            />
            <MiniMetric
              label="Артистов"
              value={data ? data.stats.artists : null}
              index={1}
            />
            <MiniMetric
              label="Жанров"
              value={data ? data.stats.genres : null}
              index={2}
            />
          </dl>
        </div>

        {featured ? (
          <div className="relative">
            <div className="relative overflow-hidden rounded-sm border border-border">
              <Cover
                src={featured.coverPath}
                alt={featured.title}
                className="aspect-[4/5] w-full"
                iconSize={48}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <p className="font-mono text-[9px] uppercase tracking-[0.24em] text-primary">
                  Свежий релиз
                </p>
                <Link
                  href={`/tracks/${featured.id}`}
                  className="mt-2 block text-xl font-semibold leading-tight hover:text-primary sm:text-2xl"
                >
                  {featured.title}
                </Link>
                <div className="mt-1 flex items-center gap-2 text-xs text-white/65">
                  <Link
                    href={`/artists/${featured.artistSlug}`}
                    className="hover:text-white"
                  >
                    {featured.artistName}
                  </Link>
                  {featured.genre ? <span>· {featured.genre}</span> : null}
                </div>
                <button
                  type="button"
                  onClick={() => playQueue(newReleases, 0)}
                  className="primary-button mt-4 !min-h-9 !px-3.5 !text-[11px]"
                >
                  <Play size={13} fill="currentColor" />
                  Включить
                </button>
              </div>
            </div>
            <div className="absolute -right-3 -top-3 hidden border border-border bg-background px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground sm:block">
              vol. 01
            </div>
          </div>
        ) : (
          <div className="panel flex aspect-[4/5] items-center justify-center px-6 text-center text-sm text-muted-foreground">
            {home.isLoading
              ? 'Загружаем релизы…'
              : home.isError
                ? 'Не удалось загрузить релизы.'
                : 'Пока нет релизов'}
          </div>
        )}
      </PageSection>

      {home.isError ? (
        <ErrorState
          message="Не удалось загрузить главную страницу. Проверьте соединение и попробуйте ещё раз."
          onRetry={() => void home.refetch()}
        />
      ) : null}

      {/* Value props */}
      <PageSection className="grid gap-px border border-border bg-border sm:grid-cols-3">
        <h2 className="sr-only">Три принципа тише.</h2>
        <ValueCard
          index={0}
          icon={<Play size={15} />}
          title="Слушайте целиком"
          text="Нормальный плеер: очередь, перемотка, скорость реакции и никаких обрывков по 15 секунд."
        />
        <ValueCard
          index={1}
          icon={<MessageSquare size={15} />}
          title="Реакция ко времени"
          text="Комментарий привязывается к секунде трека. Артист видит, какой момент зацепил."
        />
        <ValueCard
          index={2}
          icon={<Clock3 size={15} />}
          title="Честная аналитика"
          text="Прослушивание считается только после порога. Никаких накрученных цифр."
        />
      </PageSection>

      {/* New releases */}
      <PageSection>
        <SectionHeader
          eyebrow="Новое"
          title="Свежие релизы"
          action={
            <Link
              href="/search?sort=new"
              className="ghost-button link-underline !min-h-0 !px-0 text-[11px]"
            >
              Смотреть все
              <ArrowRight size={13} />
            </Link>
          }
        />
        {home.isLoading ? (
          <TrackGridSkeleton />
        ) : newReleases.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
            {newReleases.map((track, index) => (
              <TrackCard
                key={track.id}
                track={track}
                queue={newReleases}
                index={index}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Релизов пока нет. Если вы артист — загрузите первый трек в студии.
          </p>
        )}
      </PageSection>

      {/* Popular + artists */}
      <PageSection className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <SectionHeader eyebrow="Слушают сейчас" title="Популярное" />
          {home.isLoading ? (
            <TrackListSkeleton />
          ) : (
            <div className="border-t border-border">
              {(data?.popularTracks ?? []).map((track, index) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  position={index + 1}
                  index={index}
                  queue={data?.popularTracks}
                  showAlbum={false}
                />
              ))}
            </div>
          )}
        </div>

        <div>
          <SectionHeader
            eyebrow="Сцена"
            title="Артисты"
            action={
              <Link
                href="/artists"
                className="ghost-button link-underline !min-h-0 !px-0 text-[11px]"
              >
                Все
                <ArrowRight size={13} />
              </Link>
            }
          />
          <Stagger className="space-y-1" step={45}>
            {(data?.risingArtists ?? []).slice(0, 5).map((artist, index) => (
              <StaggerItem key={artist.id} index={index}>
                <Link
                  href={`/artists/${artist.slug}`}
                  className="flex items-center gap-3 border-b border-border/60 px-1 py-3 transition-colors hover:bg-white/[0.03]"
                >
                  <Cover
                    src={artist.avatarPath}
                    alt={artist.name}
                    className="h-11 w-11 rounded-full"
                    iconSize={16}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold">
                      {artist.name}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      {artist.trackCount}{' '}
                      {plural(artist.trackCount, 'трек', 'трека', 'треков')} ·{' '}
                      {formatNumber(artist.followerCount)}{' '}
                      {plural(artist.followerCount, 'подписчик', 'подписчика', 'подписчиков')}
                    </p>
                  </div>
                  <ArrowRight
                    size={14}
                    className="shrink-0 text-muted-foreground"
                  />
                </Link>
              </StaggerItem>
            ))}
          </Stagger>
          {!home.isLoading && (data?.risingArtists.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">Пока никого нет.</p>
          ) : null}
        </div>
      </PageSection>

      {/* Genres */}
      {(data?.genres.length ?? 0) > 0 ? (
        <PageSection>
          <SectionHeader eyebrow="Навигация" title="Жанры" />
          <Stagger className="flex flex-wrap gap-2" step={35}>
            {(data?.genres ?? []).map((genre, index) => (
              <StaggerItem key={genre} index={index}>
                <Link
                  href={`/search?genre=${encodeURIComponent(genre)}`}
                  className="border border-border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                >
                  {genre}
                </Link>
              </StaggerItem>
            ))}
          </Stagger>
        </PageSection>
      ) : null}

      {/* Personal */}
      {user &&
      ((data?.recentlyPlayed.length ?? 0) > 0 ||
        (data?.followingReleases.length ?? 0) > 0) ? (
        <PageSection className="grid gap-10 lg:grid-cols-2">
          {(data?.recentlyPlayed.length ?? 0) > 0 ? (
            <div>
              <SectionHeader eyebrow="Вы слушали" title="Недавнее" />
              <div className="border-t border-border">
                {(data?.recentlyPlayed ?? []).map((track, index) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    position={index + 1}
                    index={index}
                    queue={data?.recentlyPlayed}
                    showAlbum={false}
                    showStats={false}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {(data?.followingReleases.length ?? 0) > 0 ? (
            <div>
              <SectionHeader eyebrow="Вы подписаны" title="От любимых артистов" />
              <div className="border-t border-border">
                {(data?.followingReleases ?? []).map((track, index) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    position={index + 1}
                    index={index}
                    queue={data?.followingReleases}
                    showAlbum={false}
                    showStats={false}
                  />
                ))}
              </div>
            </div>
          ) : null}
        </PageSection>
      ) : null}

      {/* Artist CTA */}
      <PageSection className="relative overflow-hidden border border-border px-6 py-10 sm:px-10">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full border border-primary/20" />
        <div className="absolute -right-6 -top-6 h-32 w-32 rounded-full border border-border" />
        <div className="relative max-w-xl">
          <Sparkles size={18} className="text-primary" />
          <h2 className="mt-4 text-2xl font-semibold sm:text-3xl">
            Выпускаете музыку? Слушайте, что слышат другие.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Загружайте треки, следите за честными прослушиваниями и читайте
            реакции, привязанные к конкретным секундам. Без алгоритмической
            лотереи.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/studio" className="primary-button">
              Открыть студию
              <ArrowRight size={14} />
            </Link>
            <Link href="/artists" className="secondary-button">
              Как это выглядит
            </Link>
          </div>
        </div>
      </PageSection>
    </div>
  );
}

function MiniMetric({
  label,
  value,
  index = 0,
}: {
  label: string;
  value: number | null;
  index?: number;
}) {
  return (
    <div
      className="stagger-item"
      style={cssVars({ '--stagger-index': index })}
    >
      <dt className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 font-display text-xl font-semibold">
        {value == null ? '—' : <AnimatedNumber value={value} format={formatNumber} />}
      </dd>
    </div>
  );
}

function ValueCard({
  icon,
  title,
  text,
  index = 0,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  index?: number;
}) {
  return (
    <div
      className="group stagger-item bg-background p-6"
      style={cssVars({ '--stagger-index': index })}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-primary transition-transform duration-300 group-hover:scale-110">
        {icon}
      </span>
      <h3 className="mt-4 text-sm font-semibold">{title}</h3>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{text}</p>
    </div>
  );
}
