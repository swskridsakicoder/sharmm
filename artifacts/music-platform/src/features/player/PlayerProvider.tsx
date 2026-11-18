import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { api } from '@/lib/api';
import { storageUrl } from '@/lib/format';
import type { TrackSummary } from '@/lib/types';

export type RepeatMode = 'off' | 'all' | 'one';

interface PlaylistState {
  items: TrackSummary[];
  index: number;
}

export interface PlayerContextValue {
  queue: TrackSummary[];
  index: number;
  current: TrackSummary | null;
  isPlaying: boolean;
  loading: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  play: (track: TrackSummary, queue?: TrackSummary[], startAt?: number) => void;
  playQueue: (tracks: TrackSummary[], startIndex?: number) => void;
  toggle: () => void;
  next: () => void;
  previous: () => void;
  seek: (seconds: number) => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueue: (track: TrackSummary) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  isCurrent: (id: string) => boolean;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

const VOLUME_KEY = 'tishe.volume';
const SESSION_KEY = 'tishe.session';

function getSessionId(): string {
  try {
    const stored = window.localStorage.getItem(SESSION_KEY);
    if (stored && stored.length >= 8) return stored;
    const value =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `s-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(SESSION_KEY, value);
    return value;
  } catch {
    return `s-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  }
}

function readStoredVolume(): number {
  try {
    const stored = window.localStorage.getItem(VOLUME_KEY);
    if (stored === null) return 0.8;
    const value = Number(stored);
    return Number.isFinite(value) && value >= 0 && value <= 1 ? value : 0.8;
  } catch {
    return 0.8;
  }
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [playlist, setPlaylist] = useState<PlaylistState>({
    items: [],
    index: 0,
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(readStoredVolume);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');

  const playlistRef = useRef(playlist);
  const repeatRef = useRef(repeat);
  const shuffleRef = useRef(shuffle);
  const isPlayingRef = useRef(isPlaying);
  const recordedRef = useRef<Set<string>>(new Set());
  const pendingSeekRef = useRef<{ id: string; time: number } | null>(null);
  const advanceRef = useRef<(direction: 1 | -1, auto?: boolean) => void>(
    () => undefined,
  );

  useEffect(() => {
    playlistRef.current = playlist;
  }, [playlist]);

  useEffect(() => {
    repeatRef.current = repeat;
  }, [repeat]);

  useEffect(() => {
    shuffleRef.current = shuffle;
  }, [shuffle]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  const current = playlist.items[playlist.index] ?? null;

  // Load the active track and drive playback.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !current) return;

    if (audio.dataset.trackId !== current.id) {
      audio.dataset.trackId = current.id;
      audio.src = storageUrl(current.audioPath);
      audio.load();
      setCurrentTime(0);
      setDuration(current.durationSeconds ?? 0);
      setLoading(true);
    }

    if (isPlaying) {
      const promise = audio.play();
      if (promise) {
        promise.catch(() => {
          setIsPlaying(false);
          setLoading(false);
        });
      }
    }
  }, [current, isPlaying]);

  // Volume + mute.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = muted;
    try {
      window.localStorage.setItem(VOLUME_KEY, String(volume));
    } catch {
      /* ignore */
    }
  }, [volume, muted]);

  // Native audio events.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => setLoading(true);
    const onPlaying = () => setLoading(false);
    const onCanPlay = () => setLoading(false);
    const onError = () => {
      // A broken or unreachable audio URL must not leave the UI spinning.
      setLoading(false);
      setIsPlaying(false);
    };
    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
      const pending = pendingSeekRef.current;
      if (pending && pending.id === audio.dataset.trackId) {
        audio.currentTime = pending.time;
        setCurrentTime(pending.time);
        pendingSeekRef.current = null;
      }
    };

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      const track = playlistRef.current.items[playlistRef.current.index];
      if (!track || recordedRef.current.has(track.id)) return;

      const threshold = track.durationSeconds
        ? Math.max(10, Math.min(30, Math.ceil(track.durationSeconds / 2)))
        : 30;
      if (audio.currentTime >= threshold) {
        recordedRef.current.add(track.id);
        void api
          .recordPlay(track.id, {
            listenedSeconds: Math.round(audio.currentTime),
            completed: false,
            sessionId: getSessionId(),
          })
          .catch(() => undefined);
      }
    };

    const onEnded = () => {
      const track = playlistRef.current.items[playlistRef.current.index];
      if (track && !recordedRef.current.has(track.id)) {
        recordedRef.current.add(track.id);
        void api
          .recordPlay(track.id, {
            listenedSeconds: Math.round(
              Number.isFinite(audio.duration)
                ? audio.duration
                : (track.durationSeconds ?? 0),
            ),
            completed: true,
            sessionId: getSessionId(),
          })
          .catch(() => undefined);
      }
      advanceRef.current(1, true);
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('error', onError);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  const play = useCallback(
    (track: TrackSummary, queue?: TrackSummary[], startAt?: number) => {
      const audio = audioRef.current;
      const alreadyCurrent =
        playlistRef.current.items[playlistRef.current.index]?.id === track.id;

      if (alreadyCurrent && audio) {
        if (typeof startAt === 'number') {
          audio.currentTime = Math.min(
            Math.max(startAt, 0),
            Number.isFinite(audio.duration) ? audio.duration : startAt,
          );
          setCurrentTime(audio.currentTime);
        } else if (!audio.paused) {
          audio.currentTime = 0;
        }
        if (audio.paused) {
          void audio.play().catch(() => setIsPlaying(false));
        }
        setIsPlaying(true);
        return;
      }

      if (typeof startAt === 'number') {
        pendingSeekRef.current = { id: track.id, time: startAt };
      }

      const items =
        queue && queue.length > 0
          ? queue
          : [track];
      let index = items.findIndex((item) => item.id === track.id);
      if (index < 0) index = 0;

      setPlaylist({ items, index });
      setIsPlaying(true);
    },
    [],
  );

  const playQueue = useCallback(
    (tracks: TrackSummary[], startIndex = 0) => {
      if (tracks.length === 0) return;
      const index = Math.min(Math.max(startIndex, 0), tracks.length - 1);
      setPlaylist({ items: tracks, index });
      setIsPlaying(true);
    },
    [],
  );

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    const { items } = playlistRef.current;
    if (!audio || items.length === 0) return;

    if (audio.paused) {
      void audio.play().catch(() => setIsPlaying(false));
      setIsPlaying(true);
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, []);

  const advance = useCallback(
    (direction: 1 | -1, auto = false) => {
      const audio = audioRef.current;
      const { items, index } = playlistRef.current;
      if (items.length === 0) return;

      if (auto && repeatRef.current === 'one') {
        if (audio) {
          audio.currentTime = 0;
          void audio.play().catch(() => setIsPlaying(false));
        }
        return;
      }

      let nextIndex: number;
      if (shuffleRef.current && items.length > 1) {
        do {
          nextIndex = Math.floor(Math.random() * items.length);
        } while (nextIndex === index);
      } else {
        nextIndex = index + direction;
      }

      if (nextIndex < 0) nextIndex = items.length - 1;

      if (nextIndex >= items.length) {
        if (auto && repeatRef.current === 'off') {
          if (audio) {
            audio.pause();
            audio.currentTime = 0;
          }
          setCurrentTime(0);
          setIsPlaying(false);
          setPlaylist({ items, index: items.length - 1 });
          return;
        }
        nextIndex = 0;
      }

      setPlaylist({ items, index: nextIndex });
      setIsPlaying(true);
    },
    [],
  );

  useEffect(() => {
    advanceRef.current = advance;
  }, [advance]);

  const next = useCallback(() => advance(1), [advance]);

  const previous = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    advance(-1);
  }, [advance]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const limit = Number.isFinite(audio.duration) ? audio.duration : seconds;
    const value = Math.min(Math.max(seconds, 0), limit);
    audio.currentTime = value;
    setCurrentTime(value);
  }, []);

  const setVolume = useCallback((value: number) => {
    const nextVolume = Math.min(Math.max(value, 0), 1);
    setVolumeState(nextVolume);
    if (nextVolume > 0) setMuted(false);
  }, []);

  const toggleMute = useCallback(() => setMuted((value) => !value), []);
  const toggleShuffle = useCallback(() => setShuffle((value) => !value), []);
  const cycleRepeat = useCallback(
    () =>
      setRepeat((value) =>
        value === 'off' ? 'all' : value === 'all' ? 'one' : 'off',
      ),
    [],
  );

  const addToQueue = useCallback(
    (track: TrackSummary) => {
      const { items, index } = playlistRef.current;
      if (items.length === 0) {
        setPlaylist({ items: [track], index: 0 });
        setIsPlaying(true);
        return;
      }
      if (items.some((item) => item.id === track.id)) return;
      const nextItems = [...items, track];
      setPlaylist({ items: nextItems, index });
    },
    [],
  );

  const removeFromQueue = useCallback((removeIndex: number) => {
    const { items, index } = playlistRef.current;
    if (removeIndex < 0 || removeIndex >= items.length) return;

    const nextItems = items.filter((_, position) => position !== removeIndex);
    if (nextItems.length === 0) {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
        delete audio.dataset.trackId;
      }
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      setPlaylist({ items: [], index: 0 });
      return;
    }

    let nextIndex = index;
    if (removeIndex < index) nextIndex = index - 1;
    if (removeIndex === index) nextIndex = Math.min(index, nextItems.length - 1);

    setPlaylist({ items: nextItems, index: nextIndex });
  }, []);

  const clearQueue = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      delete audio.dataset.trackId;
    }
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setPlaylist({ items: [], index: 0 });
  }, []);

  const isCurrent = useCallback(
    (id: string) => current?.id === id,
    [current],
  );

  // Media Session (lock screen / hardware keys).
  useEffect(() => {
    if (!('mediaSession' in navigator) || !current) return;
    const artwork = current.coverPath
      ? [{ src: storageUrl(current.coverPath), sizes: '900x900', type: 'image/jpeg' }]
      : undefined;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.title,
      artist: current.artistName,
      album: current.albumTitle ?? 'тише.',
      artwork,
    });
  }, [current]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;

    const handlers: Array<[MediaSessionAction, MediaSessionActionHandler]> = [
      ['play', () => setIsPlaying(true)],
      ['pause', () => setIsPlaying(false)],
      ['nexttrack', () => advanceRef.current(1)],
      ['previoustrack', () => advanceRef.current(-1)],
      [
        'seekto',
        (details) => {
          if (typeof details.seekTime === 'number') seek(details.seekTime);
        },
      ],
    ];

    for (const [action, handler] of handlers) {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        /* unsupported action */
      }
    }

    return () => {
      for (const [action] of handlers) {
        try {
          navigator.mediaSession.setActionHandler(action, null);
        } catch {
          /* ignore */
        }
      }
    };
  }, [seek]);

  useEffect(() => {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    }
  }, [isPlaying]);

  // Global keyboard shortcuts.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          'input, textarea, select, button, a, [contenteditable="true"]',
        )
      ) {
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        toggle();
      } else if (event.code === 'ArrowRight' && event.shiftKey) {
        event.preventDefault();
        seek((audioRef.current?.currentTime ?? 0) + 10);
      } else if (event.code === 'ArrowLeft' && event.shiftKey) {
        event.preventDefault();
        seek((audioRef.current?.currentTime ?? 0) - 10);
      } else if (event.code === 'KeyM') {
        toggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggle, seek, toggleMute]);

  const value = useMemo<PlayerContextValue>(
    () => ({
      queue: playlist.items,
      index: playlist.index,
      current,
      isPlaying,
      loading,
      currentTime,
      duration,
      volume,
      muted,
      shuffle,
      repeat,
      play,
      playQueue,
      toggle,
      next,
      previous,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      addToQueue,
      removeFromQueue,
      clearQueue,
      isCurrent,
    }),
    [
      playlist,
      current,
      isPlaying,
      loading,
      currentTime,
      duration,
      volume,
      muted,
      shuffle,
      repeat,
      play,
      playQueue,
      toggle,
      next,
      previous,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      addToQueue,
      removeFromQueue,
      clearQueue,
      isCurrent,
    ],
  );

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <audio ref={audioRef} preload="metadata" className="hidden" />
    </PlayerContext.Provider>
  );
}

export function usePlayer(): PlayerContextValue {
  const context = useContext(PlayerContext);
  if (!context) {
    throw new Error('usePlayer must be used inside <PlayerProvider>');
  }
  return context;
}
