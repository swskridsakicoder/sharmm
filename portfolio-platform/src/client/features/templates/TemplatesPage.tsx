import { useEffect, useMemo, useState } from 'react';
import { Link } from 'wouter';
import { ArrowLeft, ArrowRight, Monitor, Search, Smartphone, Sparkles, Tablet } from 'lucide-react';
import { api } from '@/client/lib/api';
import { useAuth } from '@/client/lib/auth';
import { DocumentRenderer } from '@/client/components/renderer/DocumentRenderer';
import { TEMPLATES } from '@/shared/templates';
import { TEMPLATE_CATEGORIES } from '@/shared/registry';
import type { PageDocument, TemplateRecord, Theme } from '@/shared/types';
import { Badge, EmptyState, Input, Spinner, cn } from '@/client/components/ui';

interface GalleryItem {
  slug: string;
  name: string;
  category: string;
  description: string;
  theme: Theme;
  document: PageDocument;
  tags: string[];
  source: 'Библиотека' | 'Мой' | 'Сообщество';
}

interface TemplateView {
  name: string;
  description: string;
  theme: Theme;
  document: PageDocument;
}

type PreviewDevice = 'desktop' | 'tablet' | 'mobile';

const BUILT_IN_ITEMS: GalleryItem[] = TEMPLATES.map((template) => ({
  slug: template.slug,
  name: template.name,
  category: template.category,
  description: template.description,
  theme: template.theme,
  document: template.document,
  tags: template.tags,
  source: 'Библиотека',
}));

const DEVICE_OPTIONS: { value: PreviewDevice; label: string; icon: typeof Monitor }[] = [
  { value: 'desktop', label: 'Desktop', icon: Monitor },
  { value: 'tablet', label: 'Tablet', icon: Tablet },
  { value: 'mobile', label: 'Mobile', icon: Smartphone },
];

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Не удалось загрузить шаблоны';
}

function TemplatePreview({ item }: { item: GalleryItem }) {
  return (
    <div className="relative h-44 overflow-hidden rounded-t-2xl" style={{ background: item.theme.background }}>
      <div
        className="pointer-events-none absolute left-0 top-0 origin-top-left"
        style={{ width: 1280, transform: 'scale(0.14)' }}
      >
        <DocumentRenderer document={item.document} theme={item.theme} device="desktop" interactive={false} />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 to-transparent" />
      <div className="absolute left-3 top-3">
        <Badge tone={item.source === 'Библиотека' ? 'violet' : 'neutral'}>{item.source}</Badge>
      </div>
    </div>
  );
}

export default function TemplatesPage() {
  const { user } = useAuth();
  const [saved, setSaved] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('Все');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.templates
      .list()
      .then((result) => {
        if (cancelled) return;
        setSaved(
          result.templates.map((template: TemplateRecord) => ({
            slug: template.slug,
            name: template.name,
            category: template.category,
            description: template.description,
            theme: template.theme,
            document: template.document,
            tags: [],
            source: template.userId && template.userId === user?.id ? 'Мой' : 'Сообщество',
          })),
        );
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setError(errorMessage(loadError));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const items = useMemo(() => [...BUILT_IN_ITEMS, ...saved], [saved]);
  const categories = useMemo(
    () => [
      'Все',
      ...TEMPLATE_CATEGORIES,
      ...Array.from(new Set(saved.map((item) => item.category).filter((value) => !TEMPLATE_CATEGORIES.includes(value)))),
    ],
    [saved],
  );

  const query = search.trim().toLowerCase();
  const visible = items.filter((item) => {
    if (category !== 'Все' && item.category !== category) return false;
    if (!query) return true;
    return `${item.name} ${item.description} ${item.category} ${item.tags.join(' ')}`.toLowerCase().includes(query);
  });

  return (
    <div className="min-h-screen px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1400px]">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-violet-200">
              <Sparkles size={12} /> Библиотека
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Выберите <span className="pf-gradient-text">свой стиль</span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/45">
              Готовые шаблоны для разных профессий. Откройте демо, посмотрите живую страницу и создайте портфолио в пару кликов.
            </p>
          </div>
          <Link href="/dashboard" className="pf-btn pf-btn-ghost !text-xs">
            <ArrowLeft size={16} /> В кабинет
          </Link>
        </div>

        <div className="mt-8 space-y-4">
          <div className="relative max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Поиск по шаблонам"
              className="pl-9"
            />
          </div>

          <div className="pf-scroll flex gap-2 overflow-x-auto pb-2">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={cn(
                  'pf-chip shrink-0 transition-colors',
                  category === item
                    ? 'border-violet-400/40 bg-violet-400/15 text-violet-200'
                    : 'hover:bg-white/10',
                )}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <div className="mt-6 rounded-xl border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-sm text-rose-200" role="alert">
            {error}
          </div>
        ) : null}

        {loading ? (
          <div className="flex items-center justify-center py-20 text-white/40">
            <Spinner size={22} />
          </div>
        ) : visible.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={<Search size={34} />}
              title="Шаблоны не найдены"
              description="Попробуйте другой запрос или выберите категорию «Все»."
            />
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((item) => (
              <article key={`${item.source}-${item.slug}`} className="pf-card overflow-hidden transition-transform hover:-translate-y-0.5">
                <TemplatePreview item={item} />
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-lg font-bold">{item.name}</h2>
                      <p className="mt-0.5 text-[11px] uppercase tracking-wider text-white/35">{item.category}</p>
                    </div>
                  </div>
                  <p className="mt-3 line-clamp-2 min-h-10 text-xs leading-relaxed text-white/45">{item.description}</p>
                  <div className="mt-5 grid grid-cols-2 gap-2">
                    <Link href={`/templates/${item.slug}`} className="pf-btn pf-btn-ghost !px-3 !py-2 !text-xs">
                      Демо
                    </Link>
                    <Link
                      href={`${user ? '/dashboard' : '/register'}?template=${encodeURIComponent(item.slug)}`}
                      className="pf-btn pf-btn-primary !px-3 !py-2 !text-xs"
                    >
                      Использовать <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function TemplateDemoPage({ slug }: { slug: string }) {
  const { user } = useAuth();
  const [view, setView] = useState<TemplateView | null>(null);
  const [loading, setLoading] = useState(true);
  const [device, setDevice] = useState<PreviewDevice>('desktop');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setView(null);

    const fallback = TEMPLATES.find((template) => template.slug === slug);
    api.templates
      .get(slug)
      .then((result) => {
        if (!cancelled) {
          setView({
            name: result.template.name,
            description: result.template.description,
            theme: result.template.theme,
            document: result.template.document,
          });
        }
      })
      .catch(() => {
        if (cancelled) return;
        if (fallback) {
          setView({
            name: fallback.name,
            description: fallback.description,
            theme: fallback.theme,
            document: fallback.document,
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  return (
    <div className="min-h-screen bg-ink-950 text-paper">
      <header className="pf-glass sticky top-0 z-30 border-b border-white/8 px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-3">
          <Link href="/templates" className="pf-btn pf-btn-ghost !py-2 !text-xs">
            <ArrowLeft size={15} /> Вернуться в библиотеку
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{view?.name ?? 'Шаблон'}</p>
            <p className="truncate text-[11px] text-white/35">{view?.description ?? 'Предпросмотр шаблона'}</p>
          </div>
          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
            {DEVICE_OPTIONS.map((option) => {
              const Icon = option.icon;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setDevice(option.value)}
                  title={option.label}
                  aria-label={option.label}
                  className={cn(
                    'rounded-lg p-2 transition-colors',
                    device === option.value ? 'bg-violet-500/20 text-violet-200' : 'text-white/40 hover:text-white',
                  )}
                >
                  <Icon size={16} />
                </button>
              );
            })}
          </div>
          <Link
            href={`${user ? '/dashboard' : '/register'}?template=${encodeURIComponent(slug)}`}
            className="pf-btn pf-btn-primary !py-2 !text-xs"
          >
            Использовать шаблон <ArrowRight size={14} />
          </Link>
        </div>
      </header>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-white/40">
          <Spinner size={24} />
        </div>
      ) : !view ? (
        <div className="mx-auto max-w-xl px-4 py-20">
          <EmptyState
            icon={<Sparkles size={34} />}
            title="Шаблон не найден"
            description="Возможно, ссылка устарела или шаблон был удалён."
            action={
              <Link href="/templates" className="pf-btn pf-btn-primary !text-xs">
                Вернуться в библиотеку
              </Link>
            }
          />
        </div>
      ) : (
        <div className="px-3 py-6 sm:px-6">
          <div
            className={cn(
              'mx-auto overflow-hidden rounded-2xl border border-white/10 shadow-2xl transition-all',
              device === 'mobile' ? 'max-w-md' : device === 'tablet' ? 'max-w-3xl' : 'max-w-[1440px]',
            )}
          >
            <DocumentRenderer document={view.document} theme={view.theme} device={device} interactive />
          </div>
        </div>
      )}
    </div>
  );
}
