import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { ListPlus, Pause, Play } from 'lucide-react';

import type { TrackSummary } from '@/lib/types';
import { formatNumber, fmtTime } from '@/lib/format';
import { usePlayer } from '@/features/player/PlayerProvider';
import { useToast } from '@/lib/toast';
import { cn } from '@/lib/utils';

import { Cover, Skeleton } from './common';
import { cssVars } from './motion';

interface TrackRowProps {
  track: TrackSummary;
  queue?: TrackSummary[];
  position?: number;
  showAlbum?: boolean;
  showStats?: boolean;
  trailing?: ReactNode;
  /** Position in the list, used for the staggered entrance. */
  index?: number;
}

export function TrackRow({
  track,
  queue,
  position,
  showAlbum = true,
  showStats = true,
  trailing,
  index = 0,
}: TrackRowProps) {
  const { current, isPlaying, play, toggle, addToQueue } = usePlayer();
  const { notify } = useToast();
  const active = current?.id === track.id;

  function handlePlay() {
    if (active) toggle();
    else play(track, queue);
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handlePlay}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          handlePlay();
        }
      }}
      data-active={active}
      style={cssVars({ '--stagger-index': Math.min(index, 14) })}
      className={cn(
        'group grid cursor-pointer items-center gap-3 border-b border-border/60 px-2 py-2.5 track-row stagger-item',
        'grid-cols-[24px_44px_minmax(0,1fr)_auto] sm:grid-cols-[24px_44px_minmax(0,2.4fr)_minmax(0,1.3fr)_auto_auto]',
        active && 'bg-white/[0.03]',
      )}
    >
      <div className="flex items-center justify-center">
        {active ? (
          <span className="equalizer" data-paused={!isPlaying}>
            <span />
            <span />
            <span />
          </span>
        ) : (
          <span className="relative flex h-4 w-6 items-center justify-center">
            <span className="absolute font-mono text-[11px] text-muted-foreground transition-opacity duration-200 group-hover:opacity-0">
              {position ? String(position).padStart(2, '0') : '—'}
            </span>
            <span className="absolute text-foreground opacity-0 transition-opacity duration-200 group-hover:opacity-100">
              {active && isPlaying ? (
                <Pause size={13} fill="currentColor" />
              ) : (
                <Play size={13} fill="currentColor" />
              )}
            </span>
          </span>
        )}
      </div>

      <Cover
        src={track.coverPath}
        alt={track.title}
        className="h-11 w-11 rounded-sm"
        iconSize={16}
      />

      <div className="min-w-0">
        <Link
          href={`/tracks/${track.id}`}
          onClick={(event) => event.stopPropagation()}
          className={cn(
            'block truncate py-1 text-[13px] font-semibold transition-colors hover:text-primary',
            active && 'text-primary',
          )}
        >
          {track.title}
        </Link>
        <Link
          href={`/artists/${track.artistSlug}`}
          onClick={(event) => event.stopPropagation()}
          className="mt-0.5 block truncate py-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
        >
          {track.artistName}
        </Link>
      </div>

      <div className="hidden min-w-0 sm:block">
        {showAlbum && track.albumTitle ? (
          <p className="truncate text-[11px] text-muted-foreground">
            {track.albumTitle}
          </p>
        ) : null}
        {showStats ? (
          <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            {formatNumber(track.playCount)} прослушиваний
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            addToQueue(track);
            notify('Добавлено в очередь');
          }}
          className="icon-button hidden !h-8 !w-8 opacity-0 group-hover:opacity-100 sm:inline-flex"
          aria-label="Добавить в очередь"
          title="Добавить в очередь"
        >
          <ListPlus size={15} />
        </button>
        <span className="w-10 text-right font-mono text-[11px] text-muted-foreground">
          {fmtTime(track.durationSeconds)}
        </span>
        {trailing}
      </div>
    </div>
  );
}

interface TrackCardProps {
  track: TrackSummary;
  queue?: TrackSummary[];
  /** Position in the grid, used for the staggered entrance. */
  index?: number;
}

export function TrackCard({ track, queue, index = 0 }: TrackCardProps) {
  const { current, isPlaying, play, toggle } = usePlayer();
  const active = current?.id === track.id;

  return (
    <article
      className="group hover-lift stagger-item"
      style={cssVars({ '--stagger-index': Math.min(index, 14) })}
    >
      <div className="relative overflow-hidden rounded-sm">
        <Link href={`/tracks/${track.id}`} aria-label={track.title}>
          <Cover
            src={track.coverPath}
            alt={track.title}
            className="aspect-square w-full transition-transform duration-500 group-hover:scale-[1.03]"
            iconSize={28}
          />
        </Link>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
        <button
          type="button"
          onClick={() => (active ? toggle() : play(track, queue))}
          className={cn(
            'absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl transition-all duration-300',
            'translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100',
            active && 'translate-y-0 opacity-100',
          )}
          aria-label={active && isPlaying ? 'Пауза' : 'Слушать'}
        >
          {active && isPlaying ? (
            <Pause size={15} fill="currentColor" />
          ) : (
            <Play size={15} fill="currentColor" className="ml-0.5" />
          )}
        </button>
      </div>

      <div className="mt-3">
        <Link
          href={`/tracks/${track.id}`}
          className={cn(
            'line-clamp-1 py-1 text-[13px] font-semibold transition-colors hover:text-primary',
            active && 'text-primary',
          )}
        >
          {track.title}
        </Link>
        <Link
          href={`/artists/${track.artistSlug}`}
          className="mt-0.5 block truncate py-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
        >
          {track.artistName}
        </Link>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          {track.genre ?? track.albumTitle ?? 'без жанра'}
        </p>
      </div>
    </article>
  );
}

export function TrackGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="stagger-item"
          style={cssVars({ '--stagger-index': Math.min(index, 14) })}
        >
          <Skeleton className="aspect-square w-full" />
          <Skeleton className="mt-3 h-3 w-3/4" />
          <Skeleton className="mt-2 h-2.5 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function TrackListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="space-y-1">
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="stagger-item flex items-center gap-3 px-2 py-3"
          style={cssVars({ '--stagger-index': Math.min(index, 14) })}
        >
          <Skeleton className="h-10 w-10" />
          <div className="flex-1">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="mt-2 h-2.5 w-1/5" />
          </div>
          <Skeleton className="h-3 w-8" />
        </div>
      ))}
    </div>
  );
}
