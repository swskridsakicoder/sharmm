import { Link, Redirect, Route, Switch } from 'wouter';
import { Spinner } from '@/client/components/ui';
import { useAuth } from '@/client/lib/auth';
import { AuthPage } from '@/client/features/auth/AuthPage';
import LandingPage from '@/client/features/landing/LandingPage';
import TemplatesPage, { TemplateDemoPage } from '@/client/features/templates/TemplatesPage';
import DashboardPage from '@/client/features/dashboard/DashboardPage';
import ProjectsPage from '@/client/features/dashboard/ProjectsPage';
import MyTemplatesPage from '@/client/features/dashboard/MyTemplatesPage';
import SettingsPage from '@/client/features/dashboard/SettingsPage';
import PublicPage from '@/client/features/public-site/PublicPage';
import EditorPage, { PreviewPage } from '@/client/features/editor/EditorPage';

function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center"><Spinner size={28} /></div>;
  if (!user) return <Redirect to="/login" />;
  return <>{children}</>;
}

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
      <span className="font-display text-8xl font-black text-white/10">404</span>
      <h1 className="font-display text-2xl font-bold">Страница не найдена</h1>
      <p className="max-w-md text-sm text-white/45">Возможно, адрес изменился или портфолио ещё не опубликовано.</p>
      <Link href="/" className="pf-btn pf-btn-primary">На главную</Link>
    </div>
  );
}

export default function App() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/login"><AuthPage mode="login" /></Route>
      <Route path="/register"><AuthPage mode="register" /></Route>
      <Route path="/templates" component={TemplatesPage} />
      <Route path="/templates/:slug">{(params) => <TemplateDemoPage slug={params.slug} />}</Route>
      <Route path="/p/:slug">{(params) => <PublicPage slug={params.slug} />}</Route>
      <Route path="/p/:slug/:pageSlug">{(params) => <PublicPage slug={params.slug} pageSlug={params.pageSlug} />}</Route>
      <Route path="/dashboard"><Protected><DashboardPage /></Protected></Route>
      <Route path="/dashboard/projects"><Protected><ProjectsPage /></Protected></Route>
      <Route path="/dashboard/templates"><Protected><MyTemplatesPage /></Protected></Route>
      <Route path="/dashboard/settings"><Protected><SettingsPage /></Protected></Route>
      <Route path="/editor/:id">{(params) => <Protected><EditorPage portfolioId={params.id} /></Protected>}</Route>
      <Route path="/preview/:id">{(params) => <Protected><PreviewPage portfolioId={params.id} /></Protected>}</Route>
      <Route component={NotFound} />
    </Switch>
  );
}
