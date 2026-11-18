import { useState, type CSSProperties } from 'react';
import { Link } from 'wouter';
import {
  ListMusic,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

import { fmtTime } from '@/lib/format';
import { cn } from '@/lib/utils';

import { Cover, Spinner } from '@/components/common';
import { usePlayer } from './PlayerProvider';

function rangeStyle(value: number, max: number): CSSProperties {
  const percent = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return { '--range-progress': `${percent}%` } as CSSProperties;
}

export function PlayerBar() {
  const player = usePlayer();
  const [queueOpen, setQueueOpen] = useState(false);

  if (!player.current) return null;

  const track = player.current;
  const max = player.duration > 0 ? player.duration : (track.durationSeconds ?? 0);

  return (
    <>
      {queueOpen ? (
        <div className="fixed bottom-[92px] right-3 z-50 w-[min(360px,calc(100vw-24px))] border border-border bg-[#0f1113] shadow-2xl rise-in sm:right-6">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div>
              <p className="eyebrow">Очередь</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {player.queue.length} треков
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                className="ghost-button !min-h-0 !px-2 !py-1.5 text-[11px]"
                onClick={player.clearQueue}
              >
                Очистить
              </button>
              <button
                type="button"
                className="icon-button !h-8 !w-8"
                onClick={() => setQueueOpen(false)}
                aria-label="Закрыть очередь"
              >
                <X size={15} />
              </button>
            </div>
          </div>
          <div className="soft-scroll max-h-[42vh] overflow-y-auto p-2">
            {player.queue.map((item, index) => (
              <div
                key={`${item.id}-${index}`}
                className={cn(
                  'group flex items-center gap-2 rounded-sm px-2 py-1.5',
                  index === player.index
                    ? 'bg-white/[0.05]'
                    : 'hover:bg-white/[0.03]',
                )}
              >
                <button
                  type="button"
                  onClick={() => player.playQueue(player.queue, index)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <span className="w-4 shrink-0 font-mono text-[10px] text-muted-foreground">
                    {index === player.index && player.isPlaying ? '▶' : index + 1}
                  </span>
                  <span className="min-w-0">
                    <span
                      className={cn(
                        'block truncate text-xs font-medium',
                        index === player.index && 'text-primary',
                      )}
                    >
                      {item.title}
                    </span>
                    <span className="block truncate text-[10px] text-muted-foreground">
                      {item.artistName}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => player.removeFromQueue(index)}
                  className="icon-button !h-7 !w-7 shrink-0 opacity-0 group-hover:opacity-100"
                  aria-label={`Убрать ${item.title} из очереди`}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="player-bar fixed inset-x-0 bottom-0 z-50 border-t border-border bg-[#0c0e10]/96 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1680px] flex-col gap-1.5 px-3 py-2 sm:px-5 md:grid md:grid-cols-[minmax(0,1fr)_minmax(320px,2fr)_minmax(0,1fr)] md:items-center md:gap-3 md:py-3">
          {/* Track */}
          <div className="flex min-w-0 items-center gap-3">
            <Link href={`/tracks/${track.id}`} className="shrink-0">
              <span key={track.id} className="cover-crossfade block">
                <Cover
                  src={track.coverPath}
                  alt={track.title}
                  className="h-10 w-10 rounded-sm md:h-11 md:w-11"
                  iconSize={16}
                />
              </span>
            </Link>
            <div className="min-w-0">
              <Link
                href={`/tracks/${track.id}`}
                className="block truncate text-[12px] font-semibold hover:text-primary md:text-[13px]"
              >
                {track.title}
              </Link>
              <Link
                href={`/artists/${track.artistSlug}`}
                className="block truncate text-[10px] text-muted-foreground hover:text-foreground md:text-[11px]"
              >
                {track.artistName}
              </Link>
            </div>

            {/* Compact transport for phones */}
            <div className="ml-auto flex shrink-0 items-center gap-0.5 md:hidden">
              <button
                type="button"
                onClick={player.previous}
                className="icon-button !h-8 !w-8"
                aria-label="Предыдущий трек"
              >
                <SkipBack size={15} fill="currentColor" />
              </button>
              <button
                type="button"
                onClick={player.toggle}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background transition-transform active:scale-95"
                aria-label={player.isPlaying ? 'Пауза' : 'Слушать'}
              >
                {player.loading ? (
                  <Spinner className="h-4 w-4 border-background/30 border-t-background" />
                ) : player.isPlaying ? (
                  <Pause size={15} fill="currentColor" />
                ) : (
                  <Play size={15} fill="currentColor" className="ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={player.next}
                className="icon-button !h-8 !w-8"
                aria-label="Следующий трек"
              >
                <SkipForward size={15} fill="currentColor" />
              </button>
            </div>
          </div>

          {/* Controls (desktop) */}
          <div className="hidden md:flex md:flex-col md:items-center md:justify-center md:gap-1.5">
            <div className="flex items-center gap-0.5 md:gap-2">
              <button
                type="button"
                onClick={player.toggleShuffle}
                data-active={player.shuffle}
                className="icon-button hidden !h-8 !w-8 md:inline-flex"
                aria-label="Перемешать"
                aria-pressed={player.shuffle}
              >
                <Shuffle size={14} />
              </button>
              <button
                type="button"
                onClick={player.previous}
                className="icon-button !h-9 !w-9"
                aria-label="Предыдущий трек"
              >
                <SkipBack size={16} fill="currentColor" />
              </button>
              <button
                type="button"
                onClick={player.toggle}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground text-background transition-transform hover:scale-105 active:scale-95"
                aria-label={player.isPlaying ? 'Пауза' : 'Слушать'}
              >
                {player.loading ? (
                  <Spinner className="h-4 w-4 border-background/30 border-t-background" />
                ) : player.isPlaying ? (
                  <Pause size={16} fill="currentColor" />
                ) : (
                  <Play size={16} fill="currentColor" className="ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={player.next}
                className="icon-button !h-9 !w-9"
                aria-label="Следующий трек"
              >
                <SkipForward size={16} fill="currentColor" />
              </button>
              <button
                type="button"
                onClick={player.cycleRepeat}
                data-active={player.repeat !== 'off'}
                className="icon-button hidden !h-8 !w-8 md:inline-flex"
                aria-label={`Повтор: ${player.repeat === 'off' ? 'выключен' : player.repeat === 'all' ? 'все' : 'один трек'}`}
              >
                {player.repeat === 'one' ? (
                  <Repeat1 size={14} />
                ) : (
                  <Repeat size={14} />
                )}
              </button>
            </div>

            <div className="hidden w-full max-w-xl items-center gap-2 md:flex">
              <span className="w-9 text-right font-mono text-[10px] tabular-nums text-muted-foreground">
                {fmtTime(player.currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={Math.max(max, 1)}
                step={1}
                value={Math.min(player.currentTime, Math.max(max, 1))}
                onChange={(event) => player.seek(Number(event.target.value))}
                style={rangeStyle(player.currentTime, Math.max(max, 1))}
                aria-label="Позиция трека"
              />
              <span className="w-9 font-mono text-[10px] tabular-nums text-muted-foreground">
                {fmtTime(max)}
              </span>
            </div>
          </div>

          {/* Progress (phones) */}
          <div className="flex w-full items-center gap-2 md:hidden">
            <span className="w-8 text-right font-mono text-[9px] tabular-nums text-muted-foreground">
              {fmtTime(player.currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(max, 1)}
              step={1}
              value={Math.min(player.currentTime, Math.max(max, 1))}
              onChange={(event) => player.seek(Number(event.target.value))}
              style={rangeStyle(player.currentTime, Math.max(max, 1))}
              className="flex-1"
              aria-label="Позиция трека"
            />
            <span className="w-8 font-mono text-[9px] tabular-nums text-muted-foreground">
              {fmtTime(max)}
            </span>
          </div>

          {/* Tools */}
          <div className="hidden items-center justify-end gap-1 md:flex">
            <button
              type="button"
              onClick={player.toggleMute}
              className="icon-button !h-8 !w-8"
              aria-label={player.muted ? 'Включить звук' : 'Выключить звук'}
            >
              {player.muted || player.volume === 0 ? (
                <VolumeX size={15} />
              ) : (
                <Volume2 size={15} />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={player.muted ? 0 : player.volume}
              onChange={(event) => player.setVolume(Number(event.target.value))}
              style={rangeStyle(player.muted ? 0 : player.volume, 1)}
              className="!w-20"
              aria-label="Громкость"
            />
            <button
              type="button"
              onClick={() => setQueueOpen((value) => !value)}
              data-active={queueOpen}
              className="icon-button !h-8 !w-8"
              aria-label="Очередь"
            >
              <ListMusic size={16} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
