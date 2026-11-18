import { Link } from 'wouter';
import { Lock, Music2 } from 'lucide-react';

import type { PlaylistSummary } from '@/lib/types';
import { plural } from '@/lib/format';

function hueFor(value: string): number {
  return (
    Array.from(value).reduce((total, char) => total + char.charCodeAt(0), 0) %
    360
  );
}

export function PlaylistCard({ playlist }: { playlist: PlaylistSummary }) {
  const hue = hueFor(playlist.name);

  return (
    <Link
      href={`/playlists/${playlist.id}`}
      className="group block border border-border transition-colors hover:border-primary/40"
    >
      <div
        className="relative flex aspect-square items-end overflow-hidden p-4"
        style={{
          background: `linear-gradient(145deg, hsl(${hue} 26% 24%), hsl(${hue} 14% 12%) 68%, #101214)`,
        }}
      >
        <Music2
          size={64}
          strokeWidth={0.8}
          className="absolute -right-3 -top-3 text-white/10 transition-transform duration-500 group-hover:rotate-12"
        />
        <div className="relative">
          <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-white/45">
            Плейлист
          </p>
          <p className="mt-1 line-clamp-2 font-display text-lg font-semibold leading-tight text-white">
            {playlist.name}
          </p>
        </div>
        {!playlist.isPublic ? (
          <span className="absolute right-3 top-3 flex items-center gap-1 bg-black/40 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.14em] text-white/60">
            <Lock size={8} />
            скрыт
          </span>
        ) : null}
      </div>
      <div className="px-3 py-2.5">
        <p className="truncate text-[11px] text-muted-foreground">
          {playlist.ownerName} · {playlist.trackCount}{' '}
          {plural(playlist.trackCount, 'трек', 'трека', 'треков')}
        </p>
      </div>
    </Link>
  );
}
