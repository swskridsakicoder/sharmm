import { useEffect, type ReactNode } from 'react';
import { Route, Switch, useLocation } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { AuthProvider } from '@/lib/auth';
import { ToastProvider } from '@/lib/toast';
import { AppShell } from '@/app/AppShell';
import { ErrorBoundary } from '@/components/error-boundary';
import { PageTransition, markAppBooted } from '@/components/motion';
import { PlayerProvider } from '@/features/player/PlayerProvider';

import HomePage from '@/pages/Home';
import SearchPage from '@/pages/Search';
import LibraryPage from '@/pages/Library';
import PlaylistPage from '@/pages/Playlist';
import ArtistsPage from '@/pages/Artists';
import ArtistPage from '@/pages/Artist';
import TrackPage from '@/pages/Track';
import StudioPage from '@/pages/Studio';
import ProfilePage from '@/pages/Profile';
import NotFoundPage from '@/pages/NotFound';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

function ScrollToTop() {
  const [location] = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location]);
  return null;
}

function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <PlayerProvider>{children}</PlayerProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}

function Routes() {
  const [location] = useLocation();

  // The first paint must not animate the whole page: only route changes do.
  useEffect(() => {
    markAppBooted();
  }, []);

  return (
    <ErrorBoundary resetKey={location}>
      <AppShell>
        <PageTransition routeKey={location}>
          <Switch>
            <Route path="/" component={HomePage} />
            <Route path="/search" component={SearchPage} />
            <Route path="/library" component={LibraryPage} />
            <Route path="/playlists/:id" component={PlaylistPage} />
            <Route path="/artists" component={ArtistsPage} />
            <Route path="/artists/:slug" component={ArtistPage} />
            <Route path="/tracks/:id" component={TrackPage} />
            <Route path="/studio" component={StudioPage} />
            <Route path="/profile" component={ProfilePage} />
            <Route component={NotFoundPage} />
          </Switch>
        </PageTransition>
      </AppShell>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <Providers>
      <ScrollToTop />
      <Routes />
    </Providers>
  );
}
