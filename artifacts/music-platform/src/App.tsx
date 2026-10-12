import { useEffect, useRef, useState, createContext, useContext, type ReactNode, type FormEvent } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Route, Switch, useLocation, useParams, Link, Router as WouterRouter } from 'wouter';
import { useAuth } from '@workspace/replit-auth-web';
import {
  useGetHomeFeed, useSearchMusic, useListTracks, useCreateTrack, useDeleteTrack, useGetTrack, useRecordTrackPlay,
  useAddFavorite, useRemoveFavorite, useListTrackComments, useCreateTrackComment, useListArtists,
  useCreateArtist, useGetArtist, useDeleteArtist, useFollowArtist, useUnfollowArtist, useGetMyProfile, useUpdateMyProfile,
  useUpdateTrackLyrics,
  useListFavorites, useListListeningHistory, useListPlaylists, useCreatePlaylist, useGetPlaylist,
  useDeletePlaylist, useAddPlaylistTrack, useRemovePlaylistTrack, useRequestUploadUrl,
  getGetHomeFeedQueryKey, getSearchMusicQueryKey, getListTracksQueryKey, getGetTrackQueryKey,
  getListTrackCommentsQueryKey, getListArtistsQueryKey, getGetArtistQueryKey, getGetMyProfileQueryKey,
  getListFavoritesQueryKey, getListListeningHistoryQueryKey, getListPlaylistsQueryKey, getGetPlaylistQueryKey,
} from '@workspace/api-client-react';
import type { Track, Artist, Playlist } from '@workspace/api-client-react';
import {
  AudioLines, Search, Library, Compass, Mic2, UserRound, Play, Pause, Heart, Plus,
  ChevronRight, ChevronLeft, Disc3, ArrowUpRight, Check, Music2, Upload,
  X, Trash2, Eye, EyeOff, Share2, Headphones, FileText,
} from 'lucide-react';

const queryClient = new QueryClient();
type PlayerState = { track: Track | null; playing: boolean; currentTime: number; duration: number; play: (track: Track) => void; toggle: () => void; stop: () => void };
const PlayerContext = createContext<PlayerState>({ track: null, playing: false, currentTime: 0, duration: 0, play: () => {}, toggle: () => {}, stop: () => {} });
const storageUrl = (path?: string | null) => path ? `/api/storage${path.startsWith('/') ? path : `/${path}`}` : '';
const fmtTime = (s?: number | null) => s == null || !Number.isFinite(s) ? '—' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const count = (n?: number) => new Intl.NumberFormat('ru-RU', { notation: n && n > 9999 ? 'compact' : 'standard' }).format(n || 0);

function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><AppContent/></TooltipProvider></QueryClientProvider>;
}
function AppContent() {
  const [activeTrack, setActiveTrack] = useState<Track | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime,setCurrentTime]=useState(0);
  const [duration,setDuration]=useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const record=useRecordTrackPlay();
  const client=useQueryClient();
  const play = (track: Track) => { if(activeTrack?.id!==track.id){setCurrentTime(0);setDuration(track.durationSeconds||0);}setActiveTrack(track); setPlaying(true); record.mutate({trackId:track.id},{onSuccess:()=>void client.invalidateQueries({queryKey:getListListeningHistoryQueryKey()})}); };
  const toggle = () => setPlaying(v => !v);
  const stop = () => { setPlaying(false); setActiveTrack(null); setCurrentTime(0); setDuration(0); };
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !activeTrack) return;
    if (playing) void audio.play().catch(() => setPlaying(false));
    else audio.pause();
  }, [activeTrack, playing]);
  return <>
    <PlayerContext.Provider value={{ track: activeTrack, playing, currentTime, duration, play, toggle, stop }}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <RoutedErrorBoundary><AppShell>
          <Switch>
            <Route path="/" component={HomePage} />
            <Route path="/search" component={SearchPage} />
            <Route path="/library" component={LibraryPage} />
            <Route path="/playlists/:playlistId" component={PlaylistPage} />
            <Route path="/artists" component={ArtistsPage} />
            <Route path="/artists/:slug" component={ArtistPage} />
            <Route path="/tracks/:trackId" component={TrackPageView} />
            <Route path="/studio" component={StudioPage} />
            <Route path="/profile" component={ProfilePage} />
            <Route component={NotFoundPage} />
          </Switch>
        </AppShell></RoutedErrorBoundary>
      </WouterRouter>
      <audio ref={audioRef} src={activeTrack ? storageUrl(activeTrack.audioPath) : undefined}
        onEnded={() => setPlaying(false)} onPause={() => { if (audioRef.current && !audioRef.current.ended) setPlaying(false); }}
        onPlay={() => setPlaying(true)} onTimeUpdate={()=>setCurrentTime(audioRef.current?.currentTime||0)}
        onLoadedMetadata={()=>{if(audioRef.current)setDuration(audioRef.current.duration);}} />
      <Toaster />
    </PlayerContext.Provider>
  </>;
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function AppShell({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const player = useContext(PlayerContext);
  const [location] = useLocation();
  const nav = [
    { href: '/', label: 'Открытия', icon: Compass },
    { href: '/search', label: 'Поиск', icon: Search },
    { href: '/library', label: 'Моя музыка', icon: Library },
    { href: '/artists', label: 'Артисты', icon: Mic2 },
    { href: '/studio', label: 'Студия', icon: Upload },
  ];
  return <div className="min-h-[100dvh] bg-background text-foreground">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[244px] flex-col border-r border-border bg-[hsl(220_10%_7%)] px-5 pb-28 pt-7 lg:flex">
      <Link href="/" className="mb-12 flex items-center gap-3 px-2" data-testid="link-brand"><span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-foreground"><AudioLines size={20}/></span><span className="font-display text-[20px] font-bold tracking-tight">тише<span className="text-primary">.</span></span></Link>
      <p className="mb-3 px-3 font-mono text-[10px] uppercase tracking-[.2em] text-muted-foreground">Слушать</p>
      <nav className="space-y-1">{nav.map(({href,label,icon:Icon}) => <Link key={href} href={href} data-testid={`link-nav-${href.replace('/','home')}`}
        className={`flex items-center gap-3 rounded-lg px-3 py-3 text-[13px] font-semibold transition-colors ${location === href ? 'bg-white/[.07] text-foreground' : 'text-muted-foreground hover:bg-white/[.04] hover:text-foreground'}`}><Icon size={17}/>{label}</Link>)}</nav>
      <div className="mt-auto rounded-xl border border-border bg-white/[.025] p-4">
        <span className="font-mono text-[10px] uppercase tracking-[.18em] text-primary">Своя музыка</span>
        <p className="mb-4 mt-2 text-sm leading-5 text-foreground/80">Публикуйте треки и находите свою аудиторию.</p>
        <Link href="/studio" className="inline-flex items-center gap-2 text-xs font-bold text-foreground hover:text-primary" data-testid="link-studio">Открыть студию <ArrowUpRight size={14}/></Link>
      </div>
      <Link href="/profile" className="mt-5 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-white/[.04] hover:text-foreground" data-testid="link-profile-nav"><UserRound size={17}/>{auth.isAuthenticated ? 'Профиль' : 'Войти'}</Link>
    </aside>
    <header className="sticky top-0 z-20 flex h-[66px] items-center justify-between border-b border-border/80 bg-background/95 px-5 backdrop-blur-md lg:ml-[244px] lg:px-10">
      <div className="flex items-center gap-2 lg:hidden"><Link href="/" className="flex items-center gap-2 font-display font-bold"><span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground"><AudioLines size={17}/></span>тише.</Link></div>
      <div className="hidden items-center gap-2 text-xs text-muted-foreground lg:flex"><span className="h-1.5 w-1.5 rounded-full bg-[#74ad8f]"/>{location === '/' ? 'Место для новой музыки' : 'Независимая сцена рядом'}</div>
      <div className="ml-auto flex items-center gap-3">
        <Link href="/search" className="hidden items-center gap-2 rounded-full border border-border px-3 py-2 text-xs text-muted-foreground sm:flex" data-testid="link-search-top"><Search size={14}/> Найти музыку <kbd className="ml-3 rounded border border-border px-1.5 py-0.5 font-mono text-[9px]">⌘ K</kbd></Link>
        {auth.isLoading ? <div className="h-8 w-8 animate-pulse rounded-full bg-muted"/> : auth.isAuthenticated
          ? <button onClick={auth.logout} className="rounded-full border border-border px-4 py-2 text-xs font-semibold hover:border-primary/50" data-testid="button-log-out">Log out</button>
          : <button onClick={auth.login} className="rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90" data-testid="button-log-in">Log in</button>}
      </div>
    </header>
    <main className="min-h-[calc(100dvh-66px)] pb-32 lg:ml-[244px] lg:pb-36">{children}</main>
    <nav className="fixed bottom-[72px] left-0 right-0 z-30 flex border-t border-border bg-[hsl(220_10%_7%)] px-2 py-2 lg:hidden">{nav.map(({href,label,icon:Icon})=><Link key={href} href={href} className={`flex flex-1 flex-col items-center gap-1 py-1.5 text-[10px] ${location===href?'text-primary':'text-muted-foreground'}`} data-testid={`mobile-nav-${href}`}><Icon size={18}/>{label}</Link>)}</nav>
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-[hsl(220_10%_6%)] px-4 py-3 lg:left-[244px] lg:px-9">
      <div className="mx-auto flex max-w-[1500px] items-center gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-3 sm:max-w-[34%]">
          <Cover path={player.track?.coverPath} title={player.track?.title || 'Тишина'} size="sm"/>
          <div className="min-w-0"><p className="truncate text-xs font-bold">{player.track?.title || 'Выберите трек'}</p><p className="truncate text-[11px] text-muted-foreground">{player.track?.artistName || 'Новая независимая музыка'}</p></div>
          {player.track && <FavoriteButton track={player.track}/>}
        </div>
        <div className="flex flex-1 flex-col items-center gap-2">
          <button onClick={()=>player.track && player.toggle()} disabled={!player.track} className="grid h-9 w-9 place-items-center rounded-full bg-foreground text-background transition-transform hover:scale-105 disabled:opacity-30" data-testid="button-player-toggle">{player.playing?<Pause size={16} fill="currentColor"/>:<Play size={16} fill="currentColor" className="ml-0.5"/>}</button>
          <div className="hidden w-full max-w-[540px] items-center gap-3 sm:flex"><span className="font-mono text-[9px] text-muted-foreground">{fmtTime(player.currentTime)}</span><div className="h-[3px] flex-1 rounded bg-white/10"><div className="h-full rounded bg-primary" style={{width:`${player.duration?Math.min(100,player.currentTime/player.duration*100):0}%`}}/></div><span className="font-mono text-[9px] text-muted-foreground">{fmtTime(player.duration||player.track?.durationSeconds)}</span></div>
        </div>
        <div className="hidden flex-1 items-center justify-end gap-2 text-[11px] text-muted-foreground sm:flex"><Headphones size={15}/><span>Слушайте внимательно</span></div>
      </div>
    </div>
  </div>;
}

function Cover({path,title,size='md'}:{path?:string|null;title?:string;size?:'sm'|'md'|'lg'}) {
  const dims = size==='sm'?'h-11 w-11':size==='lg'?'h-48 w-48 sm:h-64 sm:w-64':'aspect-square w-full';
  return <div className={`${dims} relative shrink-0 overflow-hidden bg-[linear-gradient(145deg,#37373a,#1d1e20)] ${size==='sm'?'rounded-md':size==='lg'?'rounded-md':'rounded-sm'}`} data-testid="image-cover">
    {path ? <img src={storageUrl(path)} alt={title || 'Обложка'} className="cover-image absolute inset-0 h-full w-full"/> :
      <div className="absolute inset-0 grid place-items-center"><span className="font-display text-3xl font-bold text-white/20">{title?.slice(0,1) || <Disc3 size={32}/>}</span></div>}
    {!path && <span className="absolute bottom-2 right-2 h-1.5 w-1.5 rounded-full bg-primary/70"/>}
  </div>;
}

function PageHead({eyebrow,title,description,action}:{eyebrow?:string;title:string;description?:string;action?:ReactNode}) {
  return <div className="mb-9 flex flex-wrap items-end justify-between gap-5"><div>{eyebrow&&<p className="mb-3 font-mono text-[10px] uppercase tracking-[.2em] text-primary">{eyebrow}</p>}<h1 className="font-display text-4xl font-semibold tracking-[-.045em] sm:text-5xl">{title}</h1>{description&&<p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">{description}</p>}</div>{action}</div>;
}
function SectionTitle({title,caption,href}:{title:string;caption?:string;href?:string}) {
  return <div className="mb-4 flex items-end justify-between"><div><h2 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">{title}</h2>{caption&&<p className="mt-1 text-xs text-muted-foreground">{caption}</p>}</div>{href&&<Link href={href} className="flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-primary" data-testid={`link-section-${title}`}>Все <ChevronRight size={14}/></Link>}</div>;
}
function QueryState({loading,error,onRetry}:{loading:boolean;error:boolean;onRetry:()=>void}) {
  if(loading)return <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">{[0,1,2,3,4].map(i=><div key={i} className="animate-pulse"><div className="aspect-square rounded bg-white/[.055]"/><div className="mt-3 h-3 w-2/3 rounded bg-white/[.06]"/><div className="mt-2 h-2 w-1/3 rounded bg-white/[.04]"/></div>)}</div>;
  if(error)return <div className="border-y border-border py-8 text-sm text-muted-foreground"><p>Не удалось загрузить данные.</p><button onClick={onRetry} className="mt-3 text-primary" data-testid="button-retry">Попробовать снова</button></div>;
  return null;
}
function Empty({title,body,action}:{title:string;body:string;action?:ReactNode}) {return <div className="flex min-h-48 flex-col items-start justify-center border-y border-border py-8"><div className="mb-4 grid h-11 w-11 place-items-center rounded-full border border-border text-muted-foreground"><Music2 size={18}/></div><h3 className="font-display text-lg font-semibold">{title}</h3><p className="mt-1 max-w-md text-sm text-muted-foreground">{body}</p>{action&&<div className="mt-4">{action}</div>}</div>}
function AuthSkeleton({eyebrow,title}:{eyebrow:string;title:string}) {return <div className="mx-auto max-w-[1100px] px-5 py-9 sm:px-8 lg:px-12 lg:py-12"><PageHead eyebrow={eyebrow} title={title}/><div className="h-40 max-w-2xl animate-pulse border-y border-border bg-white/[.02]"/></div>}

function HomePage() {
  const {data,isLoading,isError,refetch}=useGetHomeFeed();
  const feed=data;
  return <div className="mx-auto max-w-[1500px] px-5 py-9 sm:px-8 lg:px-12 lg:py-12">
    <div className="relative mb-14 overflow-hidden border-b border-border pb-10 pt-2 sm:mb-16 sm:pb-14">
      <div className="absolute right-0 top-0 hidden h-44 w-[39%] overflow-hidden sm:block">
        <div className="absolute right-16 top-4 h-40 w-40 rotate-12 border border-primary/25"/><div className="absolute right-9 top-9 h-32 w-32 -rotate-12 border border-[#789681]/35"/>
        <div className="absolute right-24 top-14 h-20 w-20 rounded-full border border-foreground/15"/><span className="absolute right-5 top-14 font-mono text-[9px] uppercase tracking-[.22em] text-muted-foreground">слушай глубже / vol. 01</span>
      </div>
      <p className="mb-5 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[.21em] text-primary"><span className="h-px w-6 bg-primary"/> независимая музыка, каждый день</p>
      <h1 className="max-w-2xl font-display text-[clamp(3.4rem,9vw,7.3rem)] font-semibold leading-[.9] tracking-[-.065em]">Здесь звучит<br/><span className="text-foreground/45">непохожее.</span></h1>
      <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><p className="max-w-sm text-sm leading-6 text-muted-foreground">Открывайте артистов до того, как их услышат все. Без шума. Только музыка.</p><Link href="/search" className="inline-flex w-fit items-center gap-3 border-b border-primary/70 pb-2 text-sm font-semibold hover:text-primary" data-testid="link-hero-discover">Найти свой звук <ArrowUpRight size={16}/></Link></div>
    </div>
    {isLoading||isError?<QueryState loading={isLoading} error={isError} onRetry={()=>void refetch()}/>:<div className="space-y-14">
      {feed?.genres?.length ? <div className="flex flex-wrap gap-2">{feed.genres.map(g=><Link key={g} href={`/search?q=${encodeURIComponent(g)}`} className="rounded-full border border-border px-4 py-2 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground" data-testid={`genre-${g}`}>{g}</Link>)}</div>:null}
      <TrackGrid title="Новые релизы" caption="Свежие записи с независимой сцены" tracks={feed?.newReleases||[]} href="/search"/>
      <TrackList title="Сейчас слушают" caption="Треки, которые находят своих" tracks={feed?.popularTracks||[]} />
      <ArtistsStrip title="На подъёме" artists={feed?.risingArtists||[]}/>
      {!!feed?.recentlyPlayed?.length&&<TrackGrid title="Недавно звучало" tracks={feed.recentlyPlayed} href="/library"/>}
    </div>}
  </div>;
}

function TrackGrid({title,caption,tracks,href}:{title:string;caption?:string;tracks:Track[];href?:string}) {
  return <section><SectionTitle title={title} caption={caption} href={href}/>{tracks.length?<div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">{tracks.map((t,i)=><TrackTile track={t} key={t.id} index={i}/>)}</div>:<Empty title="Пока тихо" body="Здесь появятся треки, когда артисты опубликуют музыку."/>}</section>;
}
function TrackTile({track,index=0}:{track:Track;index?:number}) {
  const player=useContext(PlayerContext);
  return <article className="group min-w-0 rise-in" style={{animationDelay:`${Math.min(index,5)*55}ms`}} data-testid={`card-track-${track.id}`}>
    <div className="relative mb-3"><Cover path={track.coverPath} title={track.title}/><button onClick={()=>player.play(track)} className="absolute bottom-2 right-2 grid h-10 w-10 translate-y-1 place-items-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-lg transition-all group-hover:translate-y-0 group-hover:opacity-100 focus:opacity-100" aria-label={`Слушать ${track.title}`} data-testid={`button-play-${track.id}`}><Play size={17} fill="currentColor"/></button></div>
    <Link href={`/tracks/${track.id}`} className="block truncate text-sm font-bold hover:text-primary" data-testid={`link-track-${track.id}`}>{track.title}</Link>
    <Link href={`/artists/${track.artistSlug}`} className="mt-1 block truncate text-xs text-muted-foreground hover:text-foreground" data-testid={`link-artist-${track.artistSlug}`}>{track.artistName}</Link>
  </article>;
}
function TrackList({title,caption,tracks,remove,removeLabel='Убрать из списка',removeIcon,removeDisabled=false}:{title:string;caption?:string;tracks:Track[];remove?:(id:string)=>void;removeLabel?:string;removeIcon?:ReactNode;removeDisabled?:boolean}) {
  const player=useContext(PlayerContext);
  return <section><SectionTitle title={title} caption={caption}/>{tracks.length?<div className="divide-y divide-border/80 border-y border-border">{tracks.map((t,i)=><div key={t.id} className="group flex items-center gap-3 py-3" data-testid={`row-track-${t.id}`}>
    <span className="hidden w-5 text-right font-mono text-[10px] text-muted-foreground sm:block">{String(i+1).padStart(2,'0')}</span>
    <button onClick={()=>player.play(t)} className="relative shrink-0" aria-label={`Слушать ${t.title}`} data-testid={`button-list-play-${t.id}`}><Cover path={t.coverPath} title={t.title} size="sm"/><span className="absolute inset-0 grid place-items-center bg-black/45 opacity-0 transition-opacity group-hover:opacity-100"><Play size={14} fill="currentColor"/></span></button>
    <div className="min-w-0 flex-1"><Link href={`/tracks/${t.id}`} className="block truncate text-sm font-semibold hover:text-primary">{t.title}</Link><Link href={`/artists/${t.artistSlug}`} className="mt-1 block truncate text-xs text-muted-foreground">{t.artistName}</Link></div>
    <span className="hidden w-32 truncate text-xs text-muted-foreground md:block">{t.albumTitle||t.genre||'Сингл'}</span><span className="hidden font-mono text-[10px] text-muted-foreground sm:block">{fmtTime(t.durationSeconds)}</span>
    {remove?<button onClick={()=>remove(t.id)} disabled={removeDisabled} className="rounded p-2 text-muted-foreground hover:text-destructive disabled:cursor-wait disabled:opacity-40" aria-label={removeLabel} data-testid={`button-remove-track-${t.id}`}>{removeIcon||<X size={15}/>}</button>:<FavoriteButton track={t}/>}
  </div>)}</div>:<Empty title="Здесь пока пусто" body="Как только появятся подходящие треки, они будут здесь."/>}</section>;
}
function FavoriteButton({track}:{track:Track}) {
  const client=useQueryClient();
  const auth=useAuth();
  const favorites=useListFavorites({query:{queryKey:getListFavoritesQueryKey(),enabled:auth.isAuthenticated}});
  const {mutate:add,isPending:adding}=useAddFavorite({mutation:{onSuccess:()=>{void client.invalidateQueries({queryKey:getListFavoritesQueryKey()});void client.invalidateQueries({queryKey:getGetHomeFeedQueryKey()});}}});
  const {mutate:remove,isPending:removing}=useRemoveFavorite({mutation:{onSuccess:()=>{void client.invalidateQueries({queryKey:getListFavoritesQueryKey()});void client.invalidateQueries({queryKey:getGetHomeFeedQueryKey()});}}});
  const liked=!!favorites.data?.some(item=>item.id===track.id);
  return <button onClick={()=>{if(!auth.isAuthenticated){auth.login();return;}liked?remove({trackId:track.id}):add({trackId:track.id});}} disabled={adding||removing} className={`rounded p-2 transition-colors ${liked?'text-primary':'text-muted-foreground hover:text-foreground'}`} aria-label={liked?'Убрать из избранного':'В избранное'} data-testid={`button-favorite-${track.id}`}><Heart size={15} fill={liked?'currentColor':'none'}/></button>;
}
function ArtistsStrip({title,artists}:{title:string;artists:Artist[]}) {
  return <section><SectionTitle title={title} href="/artists"/>{artists.length?<div className="grid grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-3 md:grid-cols-4">{artists.map(a=><Link key={a.id} href={`/artists/${a.slug}`} className="group flex items-center gap-3" data-testid={`card-rising-artist-${a.id}`}><div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border border-border bg-white/[.04]">{a.avatarPath?<img src={storageUrl(a.avatarPath)} className="cover-image h-full w-full" alt={a.name}/>:<div className="grid h-full place-items-center font-display text-lg text-primary/70">{a.name.slice(0,1)}</div>}</div><div className="min-w-0"><p className="truncate text-sm font-semibold group-hover:text-primary">{a.name}</p><p className="mt-1 text-[11px] text-muted-foreground">{count(a.followerCount)} слушателей</p></div></Link>)}</div>:<Empty title="Новые имена скоро появятся" body="Следите за обновлениями независимой сцены."/>}</section>;
}

function SearchPage() {
  const [,setLocation]=useLocation(); const [input,setInput]=useState(new URLSearchParams(location.search).get('q')||''); const q=input.trim();
  const query=useSearchMusic({q:q||' '},{query:{enabled:q.length>0,queryKey:getSearchMusicQueryKey({q:q||' '})}});
  const {data,isLoading,isError,refetch}=query;
  return <div className="mx-auto max-w-[1500px] px-5 py-9 sm:px-8 lg:px-12 lg:py-12"><PageHead eyebrow="Проводник" title="Поиск" description="Треки, артисты и плейлисты — в одном месте."/>
    <form onSubmit={e=>{e.preventDefault();setLocation(`/search?q=${encodeURIComponent(input.trim())}`);}} className="mb-10 flex max-w-3xl items-center gap-3 border-b border-border pb-3 focus-within:border-primary"><Search size={20} className="text-primary"/><input value={input} onChange={e=>setInput(e.target.value)} placeholder="Название, артист или настроение" className="min-w-0 flex-1 bg-transparent py-2 text-lg outline-none placeholder:text-muted-foreground/60 sm:text-2xl" aria-label="Поиск музыки" data-testid="input-search"/>{input&&<button type="button" onClick={()=>setInput('')} className="text-muted-foreground" aria-label="Очистить"><X size={16}/></button>}<button className="text-xs font-bold text-primary" data-testid="button-search-submit">Искать</button></form>
    {!q?<Empty title="Что хочется услышать?" body="Введите название трека, имя артиста или плейлиста. Здесь нет случайных рекомендаций."/>:isLoading||isError?<QueryState loading={isLoading} error={isError} onRetry={()=>void refetch()}/>:<div className="space-y-10">
      {!!data?.tracks?.length&&<TrackList title="Треки" tracks={data.tracks}/>}
      {!!data?.artists?.length&&<ArtistsStrip title="Артисты" artists={data.artists}/>}
      {!!data?.playlists?.length&&<section><SectionTitle title="Плейлисты"/><div className="space-y-3">{data.playlists.map(p=><PlaylistLine key={p.id} playlist={p}/>)}</div></section>}
      {!data?.tracks?.length&&!data?.artists?.length&&!data?.playlists?.length&&<Empty title="Ничего не найдено" body="Попробуйте изменить запрос или искать по имени артиста."/>}
    </div>}
  </div>;
}
function PlaylistLine({playlist:p}:{playlist:Playlist}) {return <Link href={`/playlists/${p.id}`} className="flex items-center gap-4 border-b border-border py-3 hover:bg-white/[.02]" data-testid={`link-playlist-${p.id}`}><Cover path={p.coverPath} title={p.name} size="sm"/><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{p.name}</p><p className="mt-1 truncate text-xs text-muted-foreground">{p.ownerName} · {p.trackCount} треков</p></div><ChevronRight size={16} className="text-muted-foreground"/></Link>}

function LibraryPage() {
  const auth=useAuth();
  const [tab,setTab]=useState<'favorites'|'history'|'playlists'>('favorites');
  const fav=useListFavorites({query:{enabled:auth.isAuthenticated,queryKey:getListFavoritesQueryKey()}});
  const hist=useListListeningHistory({query:{enabled:auth.isAuthenticated,queryKey:getListListeningHistoryQueryKey()}});
  const pls=useListPlaylists({query:{enabled:auth.isAuthenticated,queryKey:getListPlaylistsQueryKey()}});
  const selected=tab==='favorites'?fav:tab==='history'?hist:pls;
  const [modal,setModal]=useState(false); const create=useCreatePlaylist(); const client=useQueryClient();
  const [name,setName]=useState(''); const [description,setDescription]=useState('');
  const submit=(e:FormEvent)=>{e.preventDefault(); if(!name.trim())return;create.mutate({data:{name:name.trim(),description:description||null,isPublic:true}},{onSuccess:()=>{void client.invalidateQueries({queryKey:getListPlaylistsQueryKey()});setModal(false);setName('');setDescription('');}});};
  const items=(tab==='favorites'?fav.data:tab==='history'?hist.data:pls.data) as Track[]|Playlist[]|undefined;
  if(auth.isLoading)return <AuthSkeleton eyebrow="Твоя полка" title="Моя музыка"/>;
  if(!auth.isAuthenticated)return <div className="mx-auto max-w-[1500px] px-5 py-9 sm:px-8 lg:px-12 lg:py-12"><PageHead eyebrow="Твоя полка" title="Моя музыка" description="Войдите, чтобы хранить любимые треки, историю и плейлисты."/><button onClick={auth.login} className="primary-button" data-testid="button-library-login">Log in <ArrowUpRight size={15}/></button></div>;
  return <div className="mx-auto max-w-[1500px] px-5 py-9 sm:px-8 lg:px-12 lg:py-12"><PageHead eyebrow="Твоя полка" title="Моя музыка" description="Сохранённые треки, история и плейлисты." action={<button onClick={()=>setModal(true)} className="inline-flex items-center gap-2 border border-border px-4 py-2.5 text-xs font-bold hover:border-primary/50" data-testid="button-create-playlist"><Plus size={15}/> Новый плейлист</button>}/>
    <div className="mb-8 flex gap-6 border-b border-border">{[['favorites','Избранное'],['history','История'],['playlists','Плейлисты']].map(([k,l])=><button key={k} onClick={()=>setTab(k as typeof tab)} className={`pb-3 text-sm ${tab===k?'border-b-2 border-primary font-bold':'text-muted-foreground hover:text-foreground'}`} data-testid={`tab-${k}`}>{l}</button>)}</div>
    {selected.isLoading||selected.isError?<QueryState loading={selected.isLoading} error={selected.isError} onRetry={()=>void selected.refetch()}/>:tab==='playlists'?<section>{(items as Playlist[]|undefined)?.length?<div className="divide-y divide-border border-y border-border">{(items as Playlist[]).map(p=><PlaylistLine key={p.id} playlist={p}/>)}</div>:<Empty title="Плейлисты начнутся с одного" body="Соберите музыку под настроение или момент." action={<button onClick={()=>setModal(true)} className="text-xs font-bold text-primary">Создать плейлист</button>}/>}</section>:<TrackList title={tab==='favorites'?'Сохранённое':'Слушали недавно'} tracks={(items as Track[]|undefined)||[]}/>}
    {modal&&<Modal title="Новый плейлист" close={()=>setModal(false)}><form onSubmit={submit} className="space-y-4"><Field label="Название"><input value={name} onChange={e=>setName(e.target.value)} required maxLength={100} autoFocus placeholder="Например, ночной автобус" data-testid="input-playlist-name"/></Field><Field label="Описание"><textarea value={description} onChange={e=>setDescription(e.target.value)} maxLength={500} placeholder="Для чего эта музыка?" data-testid="input-playlist-description"/></Field><button disabled={create.isPending} className="primary-button w-full" data-testid="button-submit-playlist">{create.isPending?'Создаём…':'Создать плейлист'}</button>{create.isError&&<p className="text-xs text-destructive">Не удалось создать плейлист.</p>}</form></Modal>}
  </div>;
}
function Modal({title,close,children}:{title:string;close:()=>void;children:ReactNode}) {return <div className="fixed inset-0 z-[60] grid place-items-center bg-black/65 p-4 backdrop-blur-sm" onMouseDown={e=>{if(e.target===e.currentTarget)close();}}><div className="w-full max-w-lg border border-border bg-[hsl(220_9%_11%)] p-6 sm:p-8"><div className="mb-6 flex items-center justify-between"><h2 className="font-display text-2xl font-semibold">{title}</h2><button onClick={close} className="rounded-full p-2 text-muted-foreground hover:bg-white/5" aria-label="Закрыть"><X size={18}/></button></div>{children}</div></div>}
function Field({label,children}:{label:string;children:ReactNode}) {return <label className="block space-y-2"><span className="font-mono text-[10px] uppercase tracking-[.15em] text-muted-foreground">{label}</span>{children}</label>}

function PlaylistPage() {
  const {playlistId=''}=useParams<{playlistId:string}>();
  const query=useGetPlaylist(playlistId,{query:{queryKey:getGetPlaylistQueryKey(playlistId),enabled:!!playlistId}});
  const tracksQuery=useListTracks({limit:30,page:1});
  const add=useAddPlaylistTrack(); const remove=useRemovePlaylistTrack(); const del=useDeletePlaylist();
  const auth=useAuth(); const client=useQueryClient(); const [,setLocation]=useLocation();
  const playlist=query.data?.playlist!;
  const owned=!!playlist&&playlist.ownerId===auth.user?.id;
  const [showAdd,setShowAdd]=useState(false);
  const refresh=()=>{void client.invalidateQueries({queryKey:getGetPlaylistQueryKey(playlistId)});void client.invalidateQueries({queryKey:getListPlaylistsQueryKey()});};
  if(query.isLoading)return <div className="mx-auto max-w-[1500px] px-5 py-12 sm:px-10"><QueryState loading error={false} onRetry={()=>void query.refetch()}/></div>;
  if(query.isError||!query.data)return <div className="mx-auto max-w-[1500px] px-5 py-12 sm:px-10"><QueryState loading={false} error onRetry={()=>void query.refetch()}/></div>;
  return <div className="mx-auto max-w-[1500px] px-5 py-9 sm:px-8 lg:px-12 lg:py-12">
    <Link href="/library" className="mb-7 inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"><ChevronLeft size={15}/> Моя музыка</Link>
    <div className="mb-11 flex flex-col gap-6 border-b border-border pb-9 sm:flex-row sm:items-end">
      <Cover path={playlist.coverPath} title={playlist.name} size="lg"/>
      <div className="min-w-0 flex-1"><p className="mb-2 font-mono text-[10px] uppercase tracking-[.18em] text-primary">{playlist.isPublic?'Публичный плейлист':'Личный плейлист'}</p><h1 className="font-display text-4xl font-semibold tracking-[-.05em] sm:text-6xl">{playlist.name}</h1><p className="mt-3 max-w-xl text-sm text-muted-foreground">{playlist.description||'Собранная вручную подборка.'}</p><p className="mt-5 text-xs text-muted-foreground">{playlist.ownerName} · {playlist.trackCount} треков</p></div>
      {owned&&<div className="flex gap-2"><button onClick={()=>setShowAdd(v=>!v)} className="secondary-button" data-testid="button-add-playlist-track"><Plus size={15}/> Добавить трек</button><button onClick={()=>{if(confirm('Удалить этот плейлист?'))del.mutate({playlistId},{onSuccess:()=>{void client.invalidateQueries({queryKey:getListPlaylistsQueryKey()});setLocation('/library');}});}} className="icon-button text-muted-foreground hover:text-destructive" aria-label="Удалить плейлист" data-testid="button-delete-playlist"><Trash2 size={16}/></button></div>}
    </div>
    {showAdd&&owned&&<section className="mb-9"><SectionTitle title="Добавить из каталога"/>{tracksQuery.isLoading?<QueryState loading error={false} onRetry={()=>void tracksQuery.refetch()}/>:tracksQuery.isError?<QueryState loading={false} error onRetry={()=>void tracksQuery.refetch()}/>:<div className="max-h-72 overflow-y-auto border-y border-border soft-scroll">{(tracksQuery.data?.items||[]).filter(t=>!query.data?.tracks.some(x=>x.id===t.id)).map(t=><div key={t.id} className="flex items-center gap-3 border-b border-border/70 py-2.5"><Cover path={t.coverPath} title={t.title} size="sm"/><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{t.title}</p><p className="truncate text-xs text-muted-foreground">{t.artistName}</p></div><button onClick={()=>add.mutate({playlistId,data:{trackId:t.id}},{onSuccess:refresh})} disabled={add.isPending} className="rounded-full border border-border px-3 py-1.5 text-xs hover:border-primary/60" data-testid={`button-add-track-${t.id}`}>Добавить</button></div>)}</div>}</section>}
    <TrackList title="В подборке" tracks={query.data.tracks} remove={owned?(trackId)=>remove.mutate({playlistId,trackId},{onSuccess:refresh}):undefined}/>
  </div>;
}

function ArtistsPage() {
  const query=useListArtists();
  return <div className="mx-auto max-w-[1500px] px-5 py-9 sm:px-8 lg:px-12 lg:py-12"><PageHead eyebrow="Сцена" title="Артисты" description="Люди, которые пишут музыку вне очевидных маршрутов."/>
    {query.isLoading||query.isError?<QueryState loading={query.isLoading} error={query.isError} onRetry={()=>void query.refetch()}/>:query.data?.length?<div className="grid grid-cols-1 gap-x-9 sm:grid-cols-2 xl:grid-cols-3">{query.data.map((a,i)=><ArtistCard key={a.id} artist={a} index={i}/>)}</div>:<Empty title="Сцена ждёт первых имён" body="Пока здесь нет опубликованных профилей артистов. Вернитесь чуть позже."/>}
  </div>;
}
function ArtistCard({artist:a,index}:{artist:Artist;index:number}) {return <Link href={`/artists/${a.slug}`} className="group flex items-center gap-4 border-b border-border py-5 rise-in" style={{animationDelay:`${index*45}ms`}} data-testid={`card-artist-${a.id}`}><div className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-full border border-border bg-white/[.04]">{a.avatarPath?<img src={storageUrl(a.avatarPath)} alt={a.name} className="cover-image h-full w-full"/>:<div className="grid h-full place-items-center font-display text-2xl text-primary/80">{a.name.slice(0,1)}</div>}</div><div className="min-w-0 flex-1"><p className="truncate font-display text-lg font-semibold group-hover:text-primary">{a.name}{a.verified&&<Check size={14} className="ml-2 inline text-primary"/>}</p><p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">{a.bio||'Независимый артист'}</p><p className="mt-2 font-mono text-[9px] uppercase tracking-[.1em] text-muted-foreground">{count(a.followerCount)} слушателей · {a.trackCount} релизов</p></div><ArrowUpRight size={16} className="text-muted-foreground transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-primary"/></Link>}

function ArtistPage() {
  const {slug=''}=useParams<{slug:string}>();
  const q=useGetArtist(slug,{query:{queryKey:getGetArtistQueryKey(slug),enabled:!!slug}});
  const follow=useFollowArtist(); const unfollow=useUnfollowArtist(); const client=useQueryClient(); const auth=useAuth();
  const artist=q.data?.artist;
  const act=()=>{if(!artist)return;if(!auth.isAuthenticated){auth.login();return;}const fn=q.data?.isFollowing?unfollow:follow;fn.mutate({artistId:artist.id},{onSuccess:()=>{void client.invalidateQueries({queryKey:getGetArtistQueryKey(slug)});void client.invalidateQueries({queryKey:getListArtistsQueryKey()});}});};
  if(q.isLoading||q.isError||!q.data)return <div className="mx-auto max-w-[1500px] px-5 py-12 sm:px-10"><QueryState loading={q.isLoading} error={q.isError||(!q.isLoading&&!q.data)} onRetry={()=>void q.refetch()}/></div>;
  return <div className="mx-auto max-w-[1500px] px-5 py-9 sm:px-8 lg:px-12 lg:py-12">
    <div className="relative mb-8 min-h-56 overflow-hidden border border-border bg-[hsl(220_8%_12%)] sm:min-h-72">{artist?.bannerPath?<img src={storageUrl(artist.bannerPath)} alt="" className="cover-image absolute inset-0 h-full w-full opacity-70"/>:<div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_25%,rgba(199,122,94,.14),transparent_35%),linear-gradient(130deg,transparent_40%,rgba(255,255,255,.025))]"/>}<div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent"/><span className="absolute bottom-5 left-5 font-mono text-[9px] uppercase tracking-[.2em] text-foreground/60 sm:bottom-7 sm:left-8">независимая сцена · {artist?.slug}</span></div>
    <div className="mb-12 flex flex-col gap-5 border-b border-border pb-9 sm:flex-row sm:items-end">
      <div className="-mt-20 ml-5 h-28 w-28 shrink-0 overflow-hidden rounded-full border-4 border-background bg-card sm:ml-8 sm:h-36 sm:w-36">{artist?.avatarPath?<img src={storageUrl(artist.avatarPath)} alt={artist.name} className="cover-image h-full w-full"/>:<div className="grid h-full place-items-center font-display text-4xl text-primary">{artist?.name.slice(0,1)}</div>}</div>
      <div className="min-w-0 flex-1"><p className="font-mono text-[10px] uppercase tracking-[.18em] text-primary">артист{artist?.verified?' · проверен':''}</p><h1 className="mt-2 font-display text-4xl font-semibold tracking-[-.05em] sm:text-6xl">{artist?.name}</h1><p className="mt-2 text-xs text-muted-foreground">{count(artist?.followerCount)} слушателей · {artist?.trackCount} треков</p></div>
      <button onClick={act} disabled={follow.isPending||unfollow.isPending} className={q.data.isFollowing?'secondary-button':'primary-button'} data-testid="button-follow-artist">{q.data.isFollowing?<Check size={15}/>:<Plus size={15}/>} {q.data.isFollowing?'Вы подписаны':'Подписаться'}</button>
    </div>
    {artist?.bio&&<p className="mb-12 max-w-2xl whitespace-pre-line text-sm leading-7 text-muted-foreground">{artist.bio}</p>}
    <TrackList title="Релизы" caption={`Музыка ${artist?.name}`} tracks={q.data.tracks}/>
  </div>;
}

function TrackPageView() {
  const {trackId=''}=useParams<{trackId:string}>();
  const query=useGetTrack(trackId,{query:{queryKey:getGetTrackQueryKey(trackId),enabled:!!trackId}});
  const comments=useListTrackComments(trackId,{query:{queryKey:getListTrackCommentsQueryKey(trackId),enabled:!!trackId}});
  const create=useCreateTrackComment(); const client=useQueryClient(); const player=useContext(PlayerContext); const auth=useAuth();
  const [body,setBody]=useState('');
  const [showLyrics,setShowLyrics]=useState(false);
  const track=query.data;
  const submit=(e:FormEvent)=>{e.preventDefault();if(!body.trim())return;if(!auth.isAuthenticated){auth.login();return;}create.mutate({trackId,data:{body:body.trim()}},{onSuccess:()=>{setBody('');void client.invalidateQueries({queryKey:getListTrackCommentsQueryKey(trackId)});}});};
  if(query.isLoading||query.isError||!track)return <div className="mx-auto max-w-[1500px] px-5 py-12 sm:px-10"><QueryState loading={query.isLoading} error={query.isError||(!query.isLoading&&!track)} onRetry={()=>void query.refetch()}/></div>;
  return <div className="mx-auto max-w-[1120px] px-5 py-9 sm:px-8 lg:px-12 lg:py-12">
    <Link href="/search" className="mb-8 inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"><ChevronLeft size={15}/> К открытиям</Link>
    <div className="grid gap-8 border-b border-border pb-9 md:grid-cols-[minmax(240px,360px)_1fr] md:items-end md:gap-12">
      <div className="relative"><Cover path={track.coverPath} title={track.title} size="lg"/><button onClick={()=>player.play(track)} className="absolute bottom-4 right-4 grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-xl hover:scale-105" data-testid="button-track-play"><Play size={23} fill="currentColor"/></button></div>
       <div><p className="mb-3 font-mono text-[10px] uppercase tracking-[.18em] text-primary">{track.genre||'Независимый релиз'}{track.albumTitle?` · ${track.albumTitle}`:''}</p><h1 className="font-display text-4xl font-semibold leading-[.98] tracking-[-.055em] sm:text-6xl">{track.title}</h1><Link href={`/artists/${track.artistSlug}`} className="mt-4 inline-block text-lg text-muted-foreground hover:text-primary">{track.artistName}</Link><div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground"><span>{count(track.playCount)} прослушиваний</span><span>{count(track.likeCount)} отметок</span><span>{fmtTime(track.durationSeconds)}</span></div><div className="mt-7 flex flex-wrap gap-2"><FavoriteButton track={track}/><button onClick={()=>void navigator.clipboard?.writeText(location.href)} className="secondary-button" data-testid="button-share-track"><Share2 size={15}/> Поделиться</button>{track.lyrics?.trim()&&<button onClick={()=>setShowLyrics(v=>!v)} aria-expanded={showLyrics} aria-controls="track-lyrics" className="secondary-button" data-testid="button-toggle-lyrics"><FileText size={15}/>{showLyrics?'Скрыть текст':'Текст песни'}</button>}</div></div>
    </div>
    {showLyrics&&track.lyrics?.trim()&&<section id="track-lyrics" className="mt-10 max-w-3xl" data-testid="section-track-lyrics"><SectionTitle title="Текст песни" caption={track.title}/><p className="whitespace-pre-wrap border-y border-border py-6 text-sm leading-7 text-foreground/85">{track.lyrics}</p></section>}
    <section className="mt-10 max-w-3xl"><SectionTitle title="Реакции" caption="Оставьте артисту несколько слов"/><form onSubmit={submit} className="mb-7 border-b border-border pb-3"><textarea value={body} onChange={e=>setBody(e.target.value)} maxLength={1000} placeholder={auth.isAuthenticated?'Что вы почувствовали?':'Войдите, чтобы оставить комментарий'} className="min-h-20 w-full resize-y bg-transparent text-sm outline-none placeholder:text-muted-foreground/60" data-testid="input-track-comment"/><div className="flex items-center justify-between"><span className="text-[10px] text-muted-foreground">{body.length}/1000</span><button disabled={!body.trim()||create.isPending} className="text-xs font-bold text-primary disabled:opacity-40" data-testid="button-comment-submit">Отправить</button></div></form>
      {comments.isLoading?<div className="h-16 animate-pulse bg-white/[.03]"/>:comments.isError?<QueryState loading={false} error onRetry={()=>void comments.refetch()}/>:comments.data?.length?<div className="space-y-5">{comments.data.map(c=><article key={c.id} className="border-b border-border pb-4" data-testid={`comment-${c.id}`}><div className="mb-2 flex items-center justify-between"><span className="text-sm font-semibold">{c.displayName}</span><time className="font-mono text-[9px] text-muted-foreground">{new Date(c.createdAt).toLocaleDateString('ru-RU')}</time></div><p className="whitespace-pre-line text-sm leading-6 text-muted-foreground">{c.body}</p></article>)}</div>:<Empty title="Первая реакция — ваша" body="Иногда одного предложения достаточно."/>}
    </section>
  </div>;
}

function StudioPage() {
  const auth=useAuth(); const client=useQueryClient();
  const artists=useListArtists();
  const createArtist=useCreateArtist(); const createTrack=useCreateTrack(); const uploadUrl=useRequestUploadUrl();
  const deleteTrack=useDeleteTrack(); const deleteArtist=useDeleteArtist(); const player=useContext(PlayerContext);
  const [artistName,setArtistName]=useState(''); const [bio,setBio]=useState('');
  const [trackTitle,setTrackTitle]=useState(''); const [album,setAlbum]=useState(''); const [genre,setGenre]=useState('');
  const [lyricsEnabled,setLyricsEnabled]=useState(false); const [lyricsDraft,setLyricsDraft]=useState('');
  const [audioFile,setAudioFile]=useState<File|null>(null); const [coverFile,setCoverFile]=useState<File|null>(null);
  const [uploading,setUploading]=useState(false); const [message,setMessage]=useState('');
  const [audioPath,setAudioPath]=useState(''); const [coverPath,setCoverPath]=useState('');
  const me=auth.user?.id;
  const ownArtist=artists.data?.find(a=>a.userId===me);
  const artistDetail=useGetArtist(ownArtist?.slug||'',{query:{queryKey:getGetArtistQueryKey(ownArtist?.slug||''),enabled:!!ownArtist?.slug}});
  const upload=async(file:File)=>{const signed=await uploadUrl.mutateAsync({data:{name:file.name,size:file.size,contentType:file.type||'application/octet-stream'}});const response=await fetch(signed.uploadURL,{method:'PUT',headers:{'Content-Type':file.type||'application/octet-stream'},body:file});if(!response.ok)throw new Error('upload failed');return signed.objectPath;};
  const createArtistProfile=(e:FormEvent)=>{e.preventDefault();createArtist.mutate({data:{name:artistName.trim(),bio:bio.trim()||null}},{onSuccess:()=>{setMessage('Профиль артиста опубликован.');void client.invalidateQueries({queryKey:getListArtistsQueryKey()});}});};
  const publish=async(e:FormEvent)=>{e.preventDefault();if(!audioFile||!trackTitle.trim())return;setUploading(true);setMessage('');try{const path=audioPath||await upload(audioFile);const image=coverFile?(coverPath||await upload(coverFile)):coverPath;setAudioPath(path);setCoverPath(image);createTrack.mutate({data:{title:trackTitle.trim(),audioPath:path,coverPath:image||null,albumTitle:album.trim()||null,genre:genre.trim()||null,lyrics:lyricsEnabled?lyricsDraft.trim()||null:null}},{onSuccess:()=>{setMessage('Трек опубликован. Он уже доступен слушателям.');setAudioFile(null);setCoverFile(null);setAudioPath('');setCoverPath('');setLyricsEnabled(false);setLyricsDraft('');void client.invalidateQueries({queryKey:getGetHomeFeedQueryKey()});void client.invalidateQueries({queryKey:getListTracksQueryKey({page:1,limit:30})});if(ownArtist){void client.invalidateQueries({queryKey:getGetArtistQueryKey(ownArtist.slug)});void client.invalidateQueries({queryKey:getListArtistsQueryKey()});}},onError:()=>setMessage('Не удалось опубликовать трек. Проверьте данные и попробуйте снова.')});}catch{setMessage('Не удалось загрузить файл. Попробуйте ещё раз.');}finally{setUploading(false);}};
  const removeOwnedTrack=(trackId:string)=>{const track=artistDetail.data?.tracks.find(item=>item.id===trackId);if(!track||!ownArtist||deleteTrack.isPending)return;if(!window.confirm(`Удалить «${track.title}» навсегда? Трек исчезнет из каталога, а комментарии, история, избранное и плейлисты с ним будут удалены.`))return;deleteTrack.mutate({trackId},{onSuccess:()=>{if(player.track?.id===trackId)player.stop();setMessage('Трек удалён.');void client.invalidateQueries();}});};
  const removeOwnArtist=()=>{if(!ownArtist||deleteArtist.isPending)return;if(!window.confirm(`Удалить профиль артиста «${ownArtist.name}» и все его релизы? Треки, комментарии, отметки, история и добавления в плейлисты будут удалены без возможности восстановления.`))return;deleteArtist.mutate(undefined,{onSuccess:()=>{if(player.track?.artistSlug===ownArtist.slug)player.stop();setMessage('Профиль артиста и его релизы удалены.');void client.invalidateQueries();}});};
  if(auth.isLoading)return <AuthSkeleton eyebrow="Для авторов" title="Студия"/>;
  if(!auth.isAuthenticated)return <div className="mx-auto max-w-[1000px] px-5 py-12 sm:px-10 lg:py-20"><p className="mb-4 font-mono text-[10px] uppercase tracking-[.2em] text-primary">пространство артиста</p><h1 className="max-w-2xl font-display text-5xl font-semibold tracking-[-.06em] sm:text-7xl">Ваша музыка<br/>может звучать дальше.</h1><p className="mt-5 max-w-lg text-sm leading-6 text-muted-foreground">Войдите, чтобы создать профиль артиста и публиковать записи.</p><button onClick={auth.login} className="primary-button mt-8" data-testid="button-studio-login">Log in <ArrowUpRight size={15}/></button></div>;
  return <div className="mx-auto max-w-[1100px] px-5 py-9 sm:px-8 lg:px-12 lg:py-12"><PageHead eyebrow="Для авторов" title="Студия" description="Публикуйте музыку и рассказывайте о себе. Только то, что вы хотите показать."/>
    {message&&<div className="mb-6 border-l-2 border-primary bg-primary/5 px-4 py-3 text-sm" role="status" data-testid="status-studio">{message}</div>}
    {artists.isLoading?<div className="h-20 animate-pulse bg-white/[.03]"/>:ownArtist?<><div className="mb-10 flex flex-wrap items-center gap-4 border-y border-border py-5"><div className="grid h-12 w-12 place-items-center rounded-full border border-primary/40 font-display text-xl text-primary">{ownArtist.name.slice(0,1)}</div><div className="min-w-0 flex-1"><p className="font-semibold">{ownArtist.name}</p><p className="mt-1 text-xs text-muted-foreground">Профиль артиста · {ownArtist.trackCount} треков</p></div><Link href={`/artists/${ownArtist.slug}`} className="text-xs font-semibold text-primary" data-testid="link-studio-artist">Открыть профиль <ArrowUpRight size={13} className="inline"/></Link><button type="button" onClick={removeOwnArtist} disabled={deleteArtist.isPending} className="inline-flex items-center gap-2 rounded border border-destructive/30 px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-50" data-testid="button-delete-artist">{deleteArtist.isPending?'Удаляем…':'Удалить артиста'} <Trash2 size={14}/></button></div>{deleteArtist.isError&&<p className="-mt-7 mb-8 text-xs text-destructive" role="alert">Не удалось удалить профиль артиста.</p>}</>:<section className="mb-14 max-w-2xl border-y border-border py-7"><div className="mb-5"><h2 className="font-display text-2xl font-semibold">Профиль артиста</h2><p className="mt-1 text-xs text-muted-foreground">Первый шаг — коротко представиться слушателям.</p></div><form onSubmit={createArtistProfile} className="space-y-4"><Field label="Имя артиста"><input value={artistName} onChange={e=>setArtistName(e.target.value)} required maxLength={100} placeholder="Как вас найти" data-testid="input-artist-name"/></Field><Field label="О себе"><textarea value={bio} onChange={e=>setBio(e.target.value)} maxLength={1000} placeholder="Пара предложений о музыке и её истории" data-testid="input-artist-bio"/></Field><button disabled={createArtist.isPending} className="primary-button" data-testid="button-create-artist">{createArtist.isPending?'Создаём…':'Создать профиль'} <ArrowUpRight size={15}/></button>{createArtist.isError&&<p className="text-xs text-destructive">Не удалось создать профиль.</p>}</form></section>}
    <section className="max-w-2xl border-y border-border py-7"><div className="mb-6 flex items-start gap-4"><div className="grid h-10 w-10 place-items-center rounded-full bg-primary/10 text-primary"><Upload size={17}/></div><div><h2 className="font-display text-2xl font-semibold">Новый релиз</h2><p className="mt-1 text-xs text-muted-foreground">Аудиофайл будет загружен напрямую в хранилище.</p></div></div>
      <form onSubmit={publish} className="space-y-4">
        <Field label="Название трека"><input value={trackTitle} onChange={e=>setTrackTitle(e.target.value)} required maxLength={160} placeholder="Название композиции" data-testid="input-track-title"/></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Релиз"><input value={album} onChange={e=>setAlbum(e.target.value)} maxLength={160} placeholder="Сингл или альбом" data-testid="input-track-album"/></Field><Field label="Жанр"><input value={genre} onChange={e=>setGenre(e.target.value)} maxLength={60} placeholder="Например, эмбиент" data-testid="input-track-genre"/></Field></div>
        <label className="flex cursor-pointer items-center gap-3 border-y border-border py-4 text-sm" data-testid="label-enable-lyrics"><input type="checkbox" checked={lyricsEnabled} onChange={e=>setLyricsEnabled(e.target.checked)} className="h-4 w-4 accent-primary" data-testid="input-enable-lyrics"/><span><span className="block font-semibold">Добавить текст песни</span><span className="mt-1 block text-xs text-muted-foreground">Текст будет доступен слушателям на странице трека.</span></span></label>
        {lyricsEnabled&&<Field label="Текст песни"><textarea value={lyricsDraft} onChange={e=>setLyricsDraft(e.target.value)} required maxLength={30000} rows={8} placeholder="Введите текст песни" data-testid="input-track-lyrics"/><p className="mt-1 text-right text-[10px] text-muted-foreground">{lyricsDraft.length}/30000</p></Field>}
        <FilePick label="Аудиофайл" accept="audio/*" file={audioFile} setFile={f=>{setAudioFile(f);setAudioPath('');}} testId="input-audio-file"/>
        <FilePick label="Обложка (по желанию)" accept="image/*" file={coverFile} setFile={f=>{setCoverFile(f);setCoverPath('');}} testId="input-cover-file"/>
        <button disabled={uploading||createTrack.isPending||!audioFile||!ownArtist} className="primary-button" data-testid="button-publish-track">{uploading?'Загружаем файл…':createTrack.isPending?'Публикуем…':'Опубликовать трек'} <ArrowUpRight size={15}/></button>
        {!ownArtist&&<p className="text-xs text-muted-foreground">Сначала создайте профиль артиста.</p>}
      </form>
    </section>
    {ownArtist&&<section className="mt-14 max-w-3xl" data-testid="section-owned-releases">
      <SectionTitle title="Ваши релизы" caption={ownArtist.name}/>
      {artistDetail.isLoading?<div className="h-40 animate-pulse bg-white/[.03]"/>:artistDetail.isError?<QueryState loading={false} error onRetry={()=>void artistDetail.refetch()}/>:artistDetail.data?.tracks.length?<div className="divide-y divide-border border-y border-border">{artistDetail.data.tracks.map(track=><ArtistReleaseRow key={track.id} track={track} onDelete={removeOwnedTrack} deleteDisabled={deleteTrack.isPending}/>)}</div>:<Empty title="Релизов пока нет" body="Опубликованные вами треки появятся здесь."/>}
      {deleteTrack.isError&&<p className="mt-3 text-xs text-destructive" role="alert">Не удалось удалить трек. Обновите страницу и попробуйте ещё раз.</p>}
    </section>}
  </div>;
}

function ArtistReleaseRow({track,onDelete,deleteDisabled}:{track:Track;onDelete:(id:string)=>void;deleteDisabled:boolean}) {
  const player=useContext(PlayerContext); const client=useQueryClient(); const updateLyrics=useUpdateTrackLyrics();
  const [editing,setEditing]=useState(false); const [draft,setDraft]=useState(track.lyrics||'');
  const saveLyrics=(e:FormEvent)=>{e.preventDefault();updateLyrics.mutate({trackId:track.id,data:{lyrics:draft.trim()||null}},{onSuccess:(updated)=>{setDraft(updated.lyrics||'');setEditing(false);void client.invalidateQueries();}});};
  return <article className="py-3" data-testid={`row-owned-release-${track.id}`}>
    <div className="flex flex-wrap items-center gap-3">
      <button onClick={()=>player.play(track)} className="relative shrink-0" aria-label={`Слушать ${track.title}`} data-testid={`button-owned-play-${track.id}`}><Cover path={track.coverPath} title={track.title} size="sm"/><span className="absolute inset-0 grid place-items-center bg-black/45 opacity-0 transition-opacity hover:opacity-100"><Play size={14} fill="currentColor"/></span></button>
      <div className="min-w-[120px] flex-1"><Link href={`/tracks/${track.id}`} className="block truncate text-sm font-semibold hover:text-primary">{track.title}</Link><p className="mt-1 text-xs text-muted-foreground">{track.lyrics?.trim()?'Текст добавлен':'Без текста'} · {track.albumTitle||track.genre||'Сингл'}</p></div>
      <button type="button" onClick={()=>{setDraft(track.lyrics||'');setEditing(v=>!v);}} className="inline-flex items-center gap-2 rounded border border-border px-3 py-2 text-xs font-semibold hover:border-primary/50" aria-expanded={editing} data-testid={`button-edit-lyrics-${track.id}`}><FileText size={14}/>{track.lyrics?.trim()?'Изменить текст':'Добавить текст'}</button>
      <button type="button" onClick={()=>onDelete(track.id)} disabled={deleteDisabled} className="rounded p-2 text-muted-foreground hover:text-destructive disabled:opacity-40" aria-label={`Удалить ${track.title}`} data-testid={`button-delete-owned-track-${track.id}`}><Trash2 size={15}/></button>
    </div>
    {editing&&<form onSubmit={saveLyrics} className="mt-4 border-l-2 border-primary/40 pl-4">
      <Field label={`Текст песни — ${track.title}`}><textarea value={draft} onChange={e=>setDraft(e.target.value)} rows={8} maxLength={30000} placeholder="Добавьте слова песни. Пустое поле удалит текст." data-testid={`input-lyrics-${track.id}`}/></Field>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3"><span className="text-[10px] text-muted-foreground">{draft.length}/30000</span><div className="flex gap-2"><button type="button" onClick={()=>{setDraft(track.lyrics||'');setEditing(false);}} className="secondary-button" data-testid={`button-cancel-lyrics-${track.id}`}>Отмена</button><button disabled={updateLyrics.isPending} className="primary-button" data-testid={`button-save-lyrics-${track.id}`}>{updateLyrics.isPending?'Сохраняем…':'Сохранить текст'} <Check size={14}/></button></div></div>
      {updateLyrics.isError&&<p className="mt-2 text-xs text-destructive" role="alert">Не удалось сохранить текст.</p>}
    </form>}
  </article>;
}

function FilePick({label,accept,file,setFile,testId}:{label:string;accept:string;file:File|null;setFile:(f:File|null)=>void;testId:string}) {
  return <Field label={label}><div className="flex items-center gap-3 border border-dashed border-border px-4 py-3 transition-colors hover:border-primary/50"><Upload size={16} className="shrink-0 text-primary"/><div className="min-w-0 flex-1"><p className="truncate text-xs text-foreground">{file?.name||'Выберите файл'}</p><p className="mt-1 text-[10px] text-muted-foreground">{file?`${(file.size/1024/1024).toFixed(1)} МБ`:'Файл будет передан напрямую в облачное хранилище'}</p></div>{file&&<button type="button" onClick={()=>setFile(null)} className="text-muted-foreground hover:text-foreground"><X size={15}/></button>}<label className="cursor-pointer rounded border border-border px-3 py-2 text-[10px] font-bold hover:border-primary/50">{file?'Заменить':'Выбрать'}<input type="file" accept={accept} className="sr-only" data-testid={testId} onChange={e=>setFile(e.target.files?.[0]||null)}/></label></div></Field>;
}

function ProfilePage() {
  const auth=useAuth(); const client=useQueryClient(); const q=useGetMyProfile({query:{queryKey:getGetMyProfileQueryKey(),enabled:auth.isAuthenticated}});
  const artists=useListArtists({query:{queryKey:getListArtistsQueryKey(),enabled:auth.isAuthenticated}});
  const linkedArtist=artists.data?.find(a=>a.userId===auth.user?.id);
  const update=useUpdateMyProfile(); const [displayName,setDisplayName]=useState(''); const [handle,setHandle]=useState(''); const [bio,setBio]=useState(''); const [isPublic,setIsPublic]=useState(true); const [avatarPath,setAvatarPath]=useState('');
  const [initialized,setInitialized]=useState(false); const uploadUrl=useRequestUploadUrl(); const [avatarFile,setAvatarFile]=useState<File|null>(null); const [uploading,setUploading]=useState(false);
  useEffect(()=>{if(q.data&&!initialized){setDisplayName(q.data.displayName);setHandle(q.data.handle);setBio(q.data.bio||'');setIsPublic(q.data.isPublic);setAvatarPath(q.data.avatarPath||'');setInitialized(true);}},[q.data,initialized]);
  const save=async(e:FormEvent)=>{e.preventDefault();if(!auth.isAuthenticated)return;setUploading(true);try{let avatar=avatarPath;if(avatarFile){const result=await uploadUrl.mutateAsync({data:{name:avatarFile.name,size:avatarFile.size,contentType:avatarFile.type||'application/octet-stream'}});const put=await fetch(result.uploadURL,{method:'PUT',headers:{'Content-Type':avatarFile.type||'application/octet-stream'},body:avatarFile});if(!put.ok)throw new Error('upload');avatar=result.objectPath;}update.mutate({data:{displayName:displayName.trim(),handle:handle.trim(),bio:bio.trim()||null,isPublic,avatarPath:avatar||null}},{onSuccess:()=>{setAvatarPath(avatar);setAvatarFile(null);void client.invalidateQueries({queryKey:getGetMyProfileQueryKey()});}});}catch{alert('Не удалось загрузить изображение.');}finally{setUploading(false);}};
  if(auth.isLoading)return <AuthSkeleton eyebrow="Ваш аккаунт" title="Профиль"/>;
  if(!auth.isAuthenticated)return <div className="mx-auto max-w-[1000px] px-5 py-16 sm:px-10"><PageHead eyebrow="Ваш аккаунт" title="Профиль" description="Войдите, чтобы редактировать профиль и настройки приватности."/><button onClick={auth.login} className="primary-button" data-testid="button-profile-login">Log in <ArrowUpRight size={15}/></button></div>;
  return <div className="mx-auto max-w-[1050px] px-5 py-9 sm:px-8 lg:px-12 lg:py-12"><PageHead eyebrow="Настройки слушателя" title="Профиль" description="Имя, заметка о себе и видимость вашей страницы."/>
    {q.isLoading?<div className="h-72 animate-pulse bg-white/[.03]"/>:q.isError?<QueryState loading={false} error onRetry={()=>void q.refetch()}/>:<form onSubmit={save} className="max-w-2xl space-y-6">
      <div className="flex items-center gap-4">{avatarPath?<img src={storageUrl(avatarPath)} alt="Аватар" className="h-16 w-16 rounded-full object-cover"/>:<div className="grid h-16 w-16 place-items-center rounded-full border border-border font-display text-2xl text-primary">{displayName.slice(0,1)||'?'}</div>}<div className="flex-1"><p className="font-semibold">{displayName||'Слушатель'}</p><p className="mt-1 text-xs text-muted-foreground">Изображение профиля</p></div></div>
      <FilePick label="Аватар" accept="image/*" file={avatarFile} setFile={setAvatarFile} testId="input-avatar"/>
      <Field label="Отображаемое имя"><input value={displayName} onChange={e=>setDisplayName(e.target.value)} required maxLength={80} data-testid="input-display-name"/></Field>
      <Field label="Имя пользователя"><div className="flex items-center border border-input bg-background px-3"><span className="text-sm text-muted-foreground">@</span><input value={handle} onChange={e=>setHandle(e.target.value)} required minLength={3} maxLength={30} className="border-0" data-testid="input-handle"/></div></Field>
      <Field label="О себе"><textarea value={bio} onChange={e=>setBio(e.target.value)} maxLength={500} placeholder="Что вы слушаете?" data-testid="input-profile-bio"/></Field>
      <button type="button" onClick={()=>setIsPublic(v=>!v)} className="flex w-full items-center gap-3 border-y border-border py-4 text-left" data-testid="button-profile-privacy"><span className={`grid h-9 w-9 place-items-center rounded-full ${isPublic?'bg-primary/10 text-primary':'bg-white/[.04] text-muted-foreground'}`}>{isPublic?<Eye size={16}/>:<EyeOff size={16}/>}</span><span className="flex-1"><span className="block text-sm font-semibold">{isPublic?'Публичный профиль':'Приватный профиль'}</span><span className="mt-1 block text-xs text-muted-foreground">{isPublic?'Страница доступна другим слушателям.':'Страница скрыта от других слушателей.'}</span></span><span className={`h-5 w-9 rounded-full p-0.5 ${isPublic?'bg-primary':'bg-muted'}`}><span className={`block h-4 w-4 rounded-full bg-foreground transition-transform ${isPublic?'translate-x-4':'translate-x-0'}`}/></span></button>
      <div className="flex flex-wrap items-center gap-4"><button disabled={uploading||update.isPending} className="primary-button" data-testid="button-save-profile">{uploading?'Сохраняем…':update.isPending?'Сохраняем…':'Сохранить изменения'} <Check size={15}/></button>{update.isSuccess&&<span className="text-xs text-[#8fc9a3]">Изменения сохранены</span>}{update.isError&&<span className="text-xs text-destructive">Не удалось сохранить изменения.</span>}</div>
    </form>}
    <section className="mt-14 max-w-2xl border-t border-border pt-7" data-testid="section-linked-artist">
      <p className="font-mono text-[10px] uppercase tracking-[.18em] text-primary">Аккаунт артиста</p>
      <h2 className="mt-2 font-display text-2xl font-semibold">Профиль артиста</h2>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">Профиль артиста привязан к вашему аккаунту и управляется из той же студии.</p>
      {artists.isLoading?<div className="mt-5 h-16 animate-pulse bg-white/[.03]"/>:artists.isError?<div className="mt-4"><QueryState loading={false} error onRetry={()=>void artists.refetch()}/></div>:linkedArtist?<Link href={`/artists/${linkedArtist.slug}`} className="mt-5 flex items-center gap-4 border border-border bg-card/50 p-4 transition-colors hover:border-primary/40" data-testid="link-linked-artist">
        <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-white/[.04] font-display text-xl text-primary">{linkedArtist.avatarPath?<img src={storageUrl(linkedArtist.avatarPath)} alt="" className="h-full w-full object-cover"/>:linkedArtist.name.slice(0,1)}</div>
        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{linkedArtist.name}</span><span className="mt-1 block text-xs text-muted-foreground">@{linkedArtist.slug} · {linkedArtist.trackCount} релизов</span></span>
        <span className="text-xs font-semibold text-primary">Открыть <ArrowUpRight size={13} className="inline"/></span>
      </Link>:<div className="mt-5 border border-dashed border-border p-4"><p className="text-sm font-semibold">Профиль артиста ещё не создан</p><p className="mt-1 text-xs text-muted-foreground">Создайте его, чтобы выпускать музыку и связать её с этим аккаунтом.</p><Link href="/studio" className="primary-button mt-4" data-testid="link-create-artist">Создать профиль артиста <ArrowUpRight size={14}/></Link></div>}
    </section>
    <div className="mt-14 border-t border-border pt-6"><button onClick={auth.logout} className="text-xs text-muted-foreground hover:text-foreground" data-testid="button-profile-logout">Log out</button></div>
  </div>;
}

function NotFoundPage() {
  return <div className="mx-auto max-w-[900px] px-5 py-20 sm:px-10"><p className="font-mono text-[10px] uppercase tracking-[.2em] text-primary">404 · вне эфира</p><h1 className="mt-4 font-display text-5xl font-semibold tracking-[-.06em] sm:text-7xl">Этой страницы<br/>пока нет.</h1><p className="mt-5 max-w-md text-sm leading-6 text-muted-foreground">Вернитесь к открытиям и найдите что-нибудь настоящее.</p><Link href="/" className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-primary">На главную <ArrowUpRight size={15}/></Link></div>;
}

export default App;
