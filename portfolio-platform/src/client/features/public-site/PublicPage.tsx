import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { api } from '@/client/lib/api';
import { DocumentRenderer } from '@/client/components/renderer/DocumentRenderer';
import { EmptyState, Spinner, cn } from '@/client/components/ui';
import type { PublicPortfolio } from '@/shared/types';

type PreviewDevice = 'desktop' | 'tablet' | 'mobile';

function deviceForWidth(width: number): PreviewDevice {
  if (width < 640) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

export default function PublicPage({ slug, pageSlug }: { slug: string; pageSlug?: string }) {
  const [data, setData] = useState<PublicPortfolio | null>(null);
  const [loading, setLoading] = useState(true);
  const [device, setDevice] = useState<PreviewDevice>(() => deviceForWidth(window.innerWidth));

  useEffect(() => {
    const handleResize = () => setDevice(deviceForWidth(window.innerWidth));
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.public
      .get(slug)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch(() => {
        if (!cancelled) setData(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950 text-white/40">
        <Spinner size={24} />
      </div>
    );
  }

  const page = data
    ? pageSlug
      ? data.pages.find((item) => item.slug === pageSlug)
      : data.pages.find((item) => item.isHome) ?? data.pages[0]
    : undefined;

  if (!data || !page) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950 px-4 text-paper">
        <div className="w-full max-w-xl">
          <EmptyState
            icon={<ArrowLeft size={34} />}
            title="Страница не найдена"
            description="Портфолио не опубликовано или ссылка указана неверно."
            action={
              <Link href="/" className="pf-btn pf-btn-primary !text-xs">
                На главную
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const theme = data.portfolio.theme;
  const navPages = data.pages.filter((item) => item.showInNav);

  return (
    <div
      className="min-h-screen"
      style={{
        background: theme.background,
        color: theme.text,
        fontFamily: theme.fontBody,
      }}
    >
      <header className="sticky top-0 z-30 border-b border-white/10 backdrop-blur-xl" style={{ background: `${theme.surface}ee` }}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href={`/p/${slug}`} className="font-display text-sm font-bold tracking-tight sm:text-base">
            {data.portfolio.title}
          </Link>
          <nav className="pf-scroll flex max-w-full items-center gap-1 overflow-x-auto">
            {navPages.map((item) => {
              const href = item.isHome ? `/p/${slug}` : `/p/${slug}/${item.slug}`;
              const active = item.id === page.id;
              return (
                <Link
                  key={item.id}
                  href={href}
                  className={cn(
                    'shrink-0 rounded-lg px-3 py-2 text-xs font-medium transition-colors',
                    active ? 'text-white' : 'opacity-60 hover:opacity-100',
                  )}
                  style={active ? { background: theme.primary, color: '#fff', opacity: 1 } : undefined}
                >
                  {item.title}
                </Link>
              );
            })}
          </nav>
          <span className="hidden items-center gap-1.5 text-[11px] opacity-40 sm:inline-flex">
            {device === 'mobile' ? 'Мобильная версия' : device === 'tablet' ? 'Планшет' : 'Десктоп'}
            <ExternalLink size={12} />
          </span>
        </div>
      </header>

      <main>
        <DocumentRenderer
          document={page.document}
          theme={theme}
          device={device}
          projects={data.projects}
          interactive
        />
      </main>

      <footer className="border-t border-white/10 px-4 py-8 text-center text-xs opacity-40 sm:px-6">
        {data.portfolio.title} · Создано в Portfolio Studio
      </footer>
    </div>
  );
}
