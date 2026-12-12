import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { Link } from 'wouter';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronDown,
  Cloud,
  CloudOff,
  Copy,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  GripVertical,
  Layers3,
  LayoutTemplate,
  Monitor,
  Plus,
  Redo2,
  Rocket,
  Search,
  Settings2,
  Smartphone,
  Tablet,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { Badge, Button, Field, Input, Modal, Spinner, cn } from '@/client/components/ui';
import { DocumentRenderer } from '@/client/components/renderer/DocumentRenderer';
import { api } from '@/client/lib/api';
import { SECTION_DEFINITIONS, SECTION_ORDER, createSection } from '@/shared/registry';
import { themeVars } from '@/shared/style';
import type { Device, PageRecord, ProjectRecord, Section, SectionStyle, Theme } from '@/shared/types';
import { activePage, activeSection, editorReducer, initialEditorState } from './editorStore';
import { Inspector, uploadFile } from './Inspector';

const DEVICE_ICONS: Record<Device, ReactNode> = {
  desktop: <Monitor size={15} />,
  tablet: <Tablet size={15} />,
  mobile: <Smartphone size={15} />,
};

const CATEGORY_LABELS: Record<string, string> = {
  basis: 'Основа',
  content: 'Контент',
  projects: 'Проекты',
  social: 'Коммуникация',
};

function SortableSection({
  section,
  theme,
  device,
  projects,
  selectedId,
  onSelect,
  onToggle,
  onDuplicate,
  onDelete,
}: {
  section: Section;
  theme: Theme;
  device: Device;
  projects: ProjectRecord[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 20 : 1, position: 'relative' }}
      className={cn('group/section', isDragging && 'opacity-70')}
    >
      <div className="absolute left-3 top-3 z-20 flex gap-1 rounded-lg border border-white/10 bg-black/70 p-1 opacity-0 backdrop-blur transition-opacity group-hover/section:opacity-100">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="rounded p-1 text-white/60 hover:bg-white/10 hover:text-white"
          aria-label="Переместить блок"
          onClick={(event) => event.stopPropagation()}
        >
          <GripVertical size={14} />
        </button>
        <button type="button" className="rounded p-1 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Скрыть блок" onClick={(event) => { event.stopPropagation(); onToggle(section.id); }}>
          {section.hidden ? <EyeOff size={14} /> : <Eye size={14} />}
        </button>
        <button type="button" className="rounded p-1 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Дублировать блок" onClick={(event) => { event.stopPropagation(); onDuplicate(section.id); }}>
          <Copy size={14} />
        </button>
        <button type="button" className="rounded p-1 text-rose-300/70 hover:bg-rose-500/20 hover:text-rose-200" aria-label="Удалить блок" onClick={(event) => { event.stopPropagation(); onDelete(section.id); }}>
          <Trash2 size={14} />
        </button>
      </div>
      {section.hidden ? (
        <div className="relative">
          <div className="pointer-events-none opacity-25"><SectionRendererMinimal section={section} theme={theme} device={device} projects={projects} selectedId={selectedId} onSelect={onSelect} /></div>
          <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-xs font-semibold uppercase tracking-widest text-white/60">Скрытый блок</div>
        </div>
      ) : (
        <SectionRendererMinimal section={section} theme={theme} device={device} projects={projects} selectedId={selectedId} onSelect={onSelect} />
      )}
    </div>
  );
}

function SectionRendererMinimal(props: { section: Section; theme: Theme; device: Device; projects: ProjectRecord[]; selectedId: string | null; onSelect: (id: string) => void }) {
  return <DocumentRenderer document={{ sections: [props.section] }} theme={props.theme} device={props.device} projects={props.projects} interactive={false} selectedId={props.selectedId} onSelect={props.onSelect} />;
}

export default function EditorPage({ portfolioId }: { portfolioId: string }) {
  const [state, dispatch] = useReducer(editorReducer, initialEditorState);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [restored, setRestored] = useState(false);
  const [leftTab, setLeftTab] = useState<'pages' | 'sections'>('sections');
  const [addSectionOpen, setAddSectionOpen] = useState(false);
  const [sectionSearch, setSectionSearch] = useState('');
  const [addPageOpen, setAddPageOpen] = useState(false);
  const [newPage, setNewPage] = useState({ title: '', slug: '' });
  const [publishOpen, setPublishOpen] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [publishSlug, setPublishSlug] = useState('');
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  const draftKey = useMemo(() => `formica-draft:${portfolioId}`, [portfolioId]);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const [portfolioResult, projectsResult] = await Promise.all([
          api.portfolios.get(portfolioId),
          api.projects.list({ portfolioId }),
        ]);
        if (!alive) return;
        let portfolio = portfolioResult.portfolio;
        let pages = portfolio.pages ?? [];
        try {
          const raw = localStorage.getItem(draftKey);
          if (raw) {
            const draft = JSON.parse(raw) as { savedAt: number; pages: PageRecord[]; portfolio: typeof portfolio };
            if (draft.savedAt > Date.parse(portfolio.updatedAt) && draft.pages?.length) {
              pages = draft.pages;
              portfolio = { ...portfolio, ...draft.portfolio, pages };
              setRestored(true);
            }
          }
        } catch {
          localStorage.removeItem(draftKey);
        }
        dispatch({ type: 'LOAD', portfolio, pages });
        setProjects(projectsResult.projects);
        setPublishSlug(portfolio.slug);
      } catch (error) {
        if (alive) setLoadError(error instanceof Error ? error.message : 'Не удалось загрузить портфолио');
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => { alive = false; };
  }, [portfolioId, draftKey]);

  useEffect(() => {
    if (!state.portfolio || (!state.dirtyPageIds.length && !state.portfolioDirty)) return;
    const timer = window.setTimeout(async () => {
      const current = stateRef.current;
      if (!current.portfolio) return;
      dispatch({ type: 'SAVE_START' });
      try {
        for (const pageId of current.dirtyPageIds) {
          const page = current.pages.find((item) => item.id === pageId);
          if (!page) continue;
          await api.portfolios.updatePage(pageId, {
            title: page.title,
            slug: page.slug,
            isHome: page.isHome,
            showInNav: page.showInNav,
            seo: page.seo,
            document: page.document,
            position: page.position,
          });
        }
        if (current.portfolioDirty) {
          await api.portfolios.update(current.portfolio.id, {
            title: current.portfolio.title,
            description: current.portfolio.description,
            cover: current.portfolio.cover,
            slug: current.portfolio.slug,
            theme: current.portfolio.theme,
            customDomain: current.portfolio.customDomain,
          });
        }
        localStorage.setItem(draftKey, JSON.stringify({ savedAt: Date.now(), pages: current.pages, portfolio: { ...current.portfolio, pages: undefined } }));
        dispatch({ type: 'SAVED' });
      } catch (error) {
        dispatch({ type: 'SAVE_ERROR', message: error instanceof Error ? error.message : 'Ошибка сохранения' });
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [state.dirtyPageIds, state.portfolioDirty, state.pages, state.portfolio, draftKey]);

  useEffect(() => {
    if (!state.portfolio || (!state.dirtyPageIds.length && !state.portfolioDirty)) return;
    localStorage.setItem(draftKey, JSON.stringify({ savedAt: Date.now(), pages: state.pages, portfolio: { ...state.portfolio, pages: undefined } }));
  }, [state.pages, state.portfolio, state.dirtyPageIds, state.portfolioDirty, draftKey]);

  const undo = useCallback(() => dispatch({ type: 'UNDO' }), []);
  const redo = useCallback(() => dispatch({ type: 'REDO' }), []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo(); else undo();
      }
      if ((event.key === 'Delete' || event.key === 'Backspace') && stateRef.current.selectedSectionId) {
        event.preventDefault();
        dispatch({ type: 'DELETE_SECTION', sectionId: stateRef.current.selectedSectionId });
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const page = activePage(state);
  const section = activeSection(state);
  const sections = page?.document.sections ?? [];

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = sections.findIndex((item) => item.id === active.id);
    const to = sections.findIndex((item) => item.id === over.id);
    if (from >= 0 && to >= 0) dispatch({ type: 'MOVE_SECTION', from, to });
  };

  const handleAddPage = async () => {
    if (!newPage.title.trim() || !state.portfolio) return;
    const slug = newPage.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-') || `page-${Date.now().toString(36)}`;
    try {
      const result = await api.portfolios.addPage(state.portfolio.id, { title: newPage.title.trim(), slug, withSections: true });
      dispatch({ type: 'ADD_PAGE', page: result.page });
      setNewPage({ title: '', slug: '' });
      setAddPageOpen(false);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Не удалось создать страницу');
    }
  };

  const handleDeletePage = async (pageId: string) => {
    if (state.pages.length <= 1) return;
    if (!window.confirm('Удалить страницу? Это действие нельзя отменить.')) return;
    try {
      await api.portfolios.removePage(pageId);
      dispatch({ type: 'DELETE_PAGE', pageId });
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Не удалось удалить страницу');
    }
  };

  const handlePublish = async () => {
    if (!state.portfolio) return;
    try {
      const result = await api.portfolios.update(state.portfolio.id, {
        slug: publishSlug,
        status: 'published',
        customDomain: state.portfolio.customDomain,
      });
      dispatch({ type: 'UPDATE_PORTFOLIO', patch: { slug: result.portfolio.slug, status: 'published', publishedAt: result.portfolio.publishedAt } });
      dispatch({ type: 'SAVED' });
      localStorage.removeItem(draftKey);
      setPublishOpen(false);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Не удалось опубликовать');
    }
  };

  const handleUnpublish = async () => {
    if (!state.portfolio) return;
    try {
      await api.portfolios.update(state.portfolio.id, { status: 'draft' });
      dispatch({ type: 'UPDATE_PORTFOLIO', patch: { status: 'draft' } });
      dispatch({ type: 'SAVED' });
      setPublishOpen(false);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Не удалось снять с публикации');
    }
  };

  const checkSlug = async (value: string) => {
    setPublishSlug(value);
    if (value.length < 3) { setSlugAvailable(null); return; }
    try {
      const result = await api.public.slugCheck(value);
      setSlugAvailable(result.available || value === state.portfolio?.slug);
    } catch {
      setSlugAvailable(null);
    }
  };

  const handleSaveTemplate = async () => {
    if (!state.portfolio || !page || !templateName.trim()) return;
    try {
      await api.templates.save({
        name: templateName.trim(),
        description: state.portfolio.description,
        category: 'Мои шаблоны',
        theme: state.portfolio.theme,
        document: page.document,
      });
      setTemplateOpen(false);
      setTemplateName('');
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Не удалось сохранить шаблон');
    }
  };

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center"><Spinner size={28} /></div>;
  }
  if (loadError && !state.portfolio) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <p className="text-rose-300">{loadError}</p>
        <Link href="/dashboard"><Button>Вернуться в кабинет</Button></Link>
      </div>
    );
  }
  if (!state.portfolio || !page) return null;

  const saveStatusLabel = state.saveStatus.state === 'saving' ? 'Сохранение…' : state.saveStatus.state === 'saved' ? 'Сохранено' : state.saveStatus.state === 'error' ? state.saveStatus.message ?? 'Ошибка' : 'Есть изменения';
  const deviceWidth = state.device === 'desktop' ? '100%' : state.device === 'tablet' ? 820 : 390;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#08080b] text-white">
      <header className="z-30 flex h-14 shrink-0 items-center gap-3 border-b border-white/8 bg-[#0d0d12] px-3">
        <Link href="/dashboard" className="flex h-8 w-8 items-center justify-center rounded-lg text-white/50 hover:bg-white/8 hover:text-white" aria-label="Назад">
          <ArrowLeft size={17} />
        </Link>
        <div className="hidden items-center gap-2 md:flex">
          <span className="font-display text-sm font-black tracking-tight">formica<span className="text-violet-400">.</span></span>
          <span className="text-white/15">/</span>
        </div>
        <input
          value={state.portfolio.title}
          onChange={(event) => dispatch({ type: 'UPDATE_PORTFOLIO', patch: { title: event.target.value } })}
          className="min-w-0 max-w-[220px] flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-semibold outline-none hover:border-white/10 focus:border-violet-400/50"
          aria-label="Название портфолио"
        />
        <Badge tone={state.portfolio.status === 'published' ? 'success' : 'warning'}>
          {state.portfolio.status === 'published' ? 'Опубликовано' : 'Черновик'}
        </Badge>

        <div className="ml-auto flex items-center gap-1">
          <span className={cn('mr-2 hidden items-center gap-1.5 text-[11px] lg:flex', state.saveStatus.state === 'error' ? 'text-rose-300' : 'text-white/40')}>
            {state.saveStatus.state === 'saving' ? <Cloud size={13} className="animate-pulse" /> : state.saveStatus.state === 'error' ? <CloudOff size={13} /> : <Check size={13} />}
            {saveStatusLabel}
          </span>
          <Button variant="subtle" className="!p-2" onClick={undo} disabled={!state.past.length} aria-label="Отменить"><Undo2 size={16} /></Button>
          <Button variant="subtle" className="!p-2" onClick={redo} disabled={!state.future.length} aria-label="Повторить"><Redo2 size={16} /></Button>
          <div className="mx-1 hidden h-5 w-px bg-white/10 sm:block" />
          <div className="hidden items-center gap-1 rounded-xl bg-black/30 p-1 sm:flex">
            {(['desktop', 'tablet', 'mobile'] as Device[]).map((device) => (
              <button
                key={device}
                type="button"
                onClick={() => dispatch({ type: 'SET_DEVICE', device })}
                className={cn('rounded-lg p-1.5 transition-colors', state.device === device ? 'bg-violet-500/90 text-white' : 'text-white/40 hover:text-white')}
                aria-label={`Режим ${device}`}
              >
                {DEVICE_ICONS[device]}
              </button>
            ))}
          </div>
          <Button variant="subtle" className="!px-2.5" onClick={() => setTemplateOpen(true)} title="Сохранить как шаблон"><LayoutTemplate size={16} /><span className="hidden xl:inline">Шаблон</span></Button>
          <Button variant="ghost" className="!px-2.5" onClick={() => setFocusMode(!focusMode)} title="Предпросмотр"><Eye size={16} /><span className="hidden xl:inline">Предпросмотр</span></Button>
          {state.portfolio.status === 'published' ? (
            <a href={`/p/${state.portfolio.slug}`} target="_blank" rel="noreferrer"><Button variant="subtle" className="!px-2.5"><ArrowUpIcon /></Button></a>
          ) : null}
          <Button variant="primary" className="!px-3" onClick={() => setPublishOpen(true)}><Rocket size={15} /><span className="hidden sm:inline">Опубликовать</span></Button>
        </div>
      </header>

      {restored ? (
        <div className="flex items-center justify-between gap-3 border-b border-amber-400/20 bg-amber-400/[0.07] px-4 py-2 text-xs text-amber-200/90">
          <span>Восстановлен последний черновик из этого браузера.</span>
          <button type="button" onClick={() => setRestored(false)} aria-label="Закрыть"><X size={14} /></button>
        </div>
      ) : null}
      {loadError ? (
        <div className="flex items-center justify-between gap-3 border-b border-rose-400/20 bg-rose-400/[0.07] px-4 py-2 text-xs text-rose-200">
          <span>{loadError}</span>
          <button type="button" onClick={() => setLoadError('')} aria-label="Закрыть"><X size={14} /></button>
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1">
        {!focusMode ? (
          <aside className="pf-panel pf-scroll flex w-[260px] shrink-0 flex-col overflow-y-auto border-r">
            <div className="sticky top-0 z-10 grid grid-cols-2 gap-1 border-b border-white/8 bg-[#111117]/95 p-2 backdrop-blur">
              <button type="button" onClick={() => setLeftTab('pages')} className={cn('flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold', leftTab === 'pages' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/70')}><FileText size={14} /> Страницы</button>
              <button type="button" onClick={() => setLeftTab('sections')} className={cn('flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold', leftTab === 'sections' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/70')}><Layers3 size={14} /> Блоки</button>
            </div>

            {leftTab === 'pages' ? (
              <div className="space-y-3 p-3">
                <Button variant="ghost" className="w-full" onClick={() => setAddPageOpen(true)}><FilePlus2 size={15} /> Новая страница</Button>
                <div className="space-y-1">
                  {state.pages.map((item) => (
                    <div key={item.id} className={cn('group flex items-center gap-2 rounded-xl px-2 py-2 transition-colors', item.id === page.id ? 'bg-violet-500/15 text-white' : 'text-white/55 hover:bg-white/5')}>
                      <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => dispatch({ type: 'SELECT_PAGE', pageId: item.id })}>
                        <FileText size={14} className="shrink-0 opacity-60" />
                        <span className="truncate text-xs font-medium">{item.title}</span>
                        {item.isHome ? <span className="rounded bg-violet-400/20 px-1 text-[9px] text-violet-200">Главная</span> : null}
                        {!item.showInNav ? <EyeOff size={12} className="shrink-0 opacity-50" /> : null}
                      </button>
                      <button type="button" className="rounded p-1 text-white/30 opacity-0 transition-opacity hover:text-rose-300 group-hover:opacity-100" onClick={() => void handleDeletePage(item.id)} disabled={state.pages.length <= 1} aria-label="Удалить страницу"><Trash2 size={12} /></button>
                    </div>
                  ))}
                </div>
                <div className="rounded-xl border border-white/8 bg-white/[0.03] p-3 text-[11px] leading-relaxed text-white/40">
                  Главная страница открывается по адресу портфолио. Остальные страницы доступны по своим URL и отображаются в меню.
                </div>
              </div>
            ) : (
              <div className="space-y-3 p-3">
                <Button variant="primary" className="w-full" onClick={() => setAddSectionOpen(true)}><Plus size={15} /> Добавить блок</Button>
                <div className="px-1 text-[10px] font-semibold uppercase tracking-widest text-white/30">{page.title} · {sections.length} блоков</div>
                <div className="space-y-1">
                  {sections.map((item, index) => {
                    const definition = SECTION_DEFINITIONS[item.type];
                    return (
                      <div key={item.id} className={cn('group flex items-center gap-1.5 rounded-xl px-2 py-2', item.id === state.selectedSectionId ? 'bg-violet-500/15' : 'hover:bg-white/5')}>
                        <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => dispatch({ type: 'SELECT_SECTION', sectionId: item.id })}>
                          <span className="text-[10px] text-white/25">{index + 1}</span>
                          <span className="truncate text-xs text-white/70">{definition?.label ?? item.type}</span>
                          {item.hidden ? <EyeOff size={12} className="ml-auto shrink-0 text-white/30" /> : null}
                        </button>
                        <div className="flex opacity-0 transition-opacity group-hover:opacity-100">
                          <button type="button" className="rounded p-1 text-white/35 hover:text-white" onClick={() => dispatch({ type: 'MOVE_SECTION', from: index, to: Math.max(0, index - 1) })} disabled={index === 0} aria-label="Выше"><ArrowUp size={12} /></button>
                          <button type="button" className="rounded p-1 text-white/35 hover:text-white" onClick={() => dispatch({ type: 'MOVE_SECTION', from: index, to: Math.min(sections.length - 1, index + 1) })} disabled={index === sections.length - 1} aria-label="Ниже"><ArrowDown size={12} /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {!sections.length ? <div className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-white/35">Пустая страница. Добавьте первый блок.</div> : null}
              </div>
            )}
          </aside>
        ) : null}

        <main className="pf-scroll relative min-w-0 flex-1 overflow-y-auto bg-[#08080b] p-4 sm:p-8">
          <div className="mx-auto mb-4 flex max-w-5xl items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-white/35">
              <Settings2 size={13} /> {page.title}
              <ChevronDown size={12} />
              <span>{state.device === 'desktop' ? 'Desktop' : state.device === 'tablet' ? 'Tablet' : 'Mobile'}</span>
            </div>
            <span className="text-[11px] text-white/25">Нажмите на блок, чтобы настроить</span>
          </div>
          <div
            className="mx-auto overflow-hidden rounded-2xl border border-white/10 bg-white shadow-[0_40px_120px_rgba(0,0,0,.55)] transition-all duration-300"
            style={{ width: deviceWidth, maxWidth: '100%', background: state.portfolio.theme.background }}
          >
            <div style={{ width: '100%', minHeight: 500, background: state.portfolio.theme.background }}>
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={sections.map((item) => item.id)} strategy={verticalListSortingStrategy}>
                  <div style={themeVars(state.portfolio.theme)} onClick={() => dispatch({ type: 'SELECT_SECTION', sectionId: null })}>
                    {sections.map((item) => (
                      <SortableSection
                        key={item.id}
                        section={item}
                        theme={state.portfolio!.theme}
                        device={state.device}
                        projects={projects}
                        selectedId={state.selectedSectionId}
                        onSelect={(id) => dispatch({ type: 'SELECT_SECTION', sectionId: id })}
                        onToggle={(id) => dispatch({ type: 'TOGGLE_HIDDEN', sectionId: id })}
                        onDuplicate={(id) => dispatch({ type: 'DUPLICATE_SECTION', sectionId: id })}
                        onDelete={(id) => dispatch({ type: 'DELETE_SECTION', sectionId: id })}
                      />
                    ))}
                    {!sections.length ? (
                      <button type="button" onClick={(event) => { event.stopPropagation(); setAddSectionOpen(true); }} className="flex min-h-[420px] w-full flex-col items-center justify-center gap-3 text-white/40">
                        <Plus size={32} />
                        <span className="font-display text-lg font-semibold">Начните с первого блока</span>
                        <span className="text-xs">Выберите готовую секцию из библиотеки</span>
                      </button>
                    ) : null}
                  </div>
                </SortableContext>
              </DndContext>
            </div>
          </div>
          <div className="mx-auto mt-6 max-w-5xl text-center text-[11px] text-white/25">
            {state.device === 'mobile' ? 'Мобильная версия · 390 px' : state.device === 'tablet' ? 'Планшетная версия · 820 px' : 'Десктопная версия · адаптивная ширина'}
          </div>
        </main>

        {!focusMode ? (
          <Inspector
            section={section}
            page={page}
            theme={state.portfolio.theme}
            device={state.device}
            onProps={(patch) => section && dispatch({ type: 'UPDATE_PROPS', sectionId: section.id, patch })}
            onStyle={(patch) => section && dispatch({ type: 'UPDATE_STYLE', sectionId: section.id, device: state.device, patch: patch as SectionStyle })}
            onTheme={(patch) => dispatch({ type: 'UPDATE_PORTFOLIO', patch: { theme: { ...state.portfolio!.theme, ...patch } } })}
            onPage={(patch) => dispatch({ type: 'UPDATE_PAGE', pageId: page.id, patch })}
            onUpload={uploadFile}
          />
        ) : null}
      </div>

      <Modal open={addSectionOpen} onClose={() => setAddSectionOpen(false)} title="Добавить блок" wide>
        <div className="mb-4 flex items-center gap-2">
          <Search size={16} className="text-white/35" />
          <Input value={sectionSearch} onChange={(event) => setSectionSearch(event.target.value)} placeholder="Поиск блока" autoFocus />
        </div>
        <div className="pf-scroll max-h-[60vh] space-y-5 overflow-y-auto pr-1">
          {Object.entries(CATEGORY_LABELS).map(([key, label]) => {
            const items = SECTION_ORDER.filter((type) => SECTION_DEFINITIONS[type].category === key && `${SECTION_DEFINITIONS[type].label} ${SECTION_DEFINITIONS[type].description}`.toLowerCase().includes(sectionSearch.toLowerCase()));
            if (!items.length) return null;
            return (
              <div key={key}>
                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-widest text-white/35">{label}</h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {items.map((type) => {
                    const definition = SECTION_DEFINITIONS[type];
                    return (
                      <button key={type} type="button" onClick={() => { dispatch({ type: 'ADD_SECTION', section: createSection(type) }); setAddSectionOpen(false); setSectionSearch(''); }} className="rounded-xl border border-white/8 bg-white/[0.03] p-3 text-left transition-all hover:border-violet-400/40 hover:bg-violet-400/[0.07]">
                        <div className="text-sm font-semibold">{definition.label}</div>
                        <div className="mt-1 text-xs leading-snug text-white/40">{definition.description}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Modal>

      <Modal open={addPageOpen} onClose={() => setAddPageOpen(false)} title="Новая страница">
        <div className="space-y-4">
          <Field label="Название"><Input value={newPage.title} onChange={(event) => setNewPage({ ...newPage, title: event.target.value })} placeholder="Услуги" autoFocus /></Field>
          <Field label="URL"><Input value={newPage.slug} onChange={(event) => setNewPage({ ...newPage, slug: event.target.value })} placeholder="uslugi" /></Field>
          <div className="flex justify-end gap-2"><Button onClick={() => setAddPageOpen(false)}>Отмена</Button><Button variant="primary" onClick={() => void handleAddPage()}>Создать</Button></div>
        </div>
      </Modal>

      <Modal open={publishOpen} onClose={() => setPublishOpen(false)} title="Публикация портфолио">
        <div className="space-y-4">
          <Field label="Адрес страницы" hint="Только латинские буквы, цифры и дефис.">
            <Input value={publishSlug} onChange={(event) => void checkSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} />
          </Field>
          {slugAvailable !== null ? <p className={cn('text-xs', slugAvailable ? 'text-emerald-300' : 'text-rose-300')}>{slugAvailable ? 'Адрес свободен' : 'Этот адрес уже занят'}</p> : null}
          <div className="rounded-xl border border-white/8 bg-white/[0.03] p-3 text-xs text-white/50">
            Ваша страница: <span className="text-violet-200">/p/{publishSlug || state.portfolio.slug}</span>
          </div>
          <Field label="Собственный домен" hint="Подключение домена появится в следующем релизе; поле сохраняется в настройках.">
            <Input value={state.portfolio.customDomain ?? ''} onChange={(event) => dispatch({ type: 'UPDATE_PORTFOLIO', patch: { customDomain: event.target.value || null } })} placeholder="example.com" />
          </Field>
          {state.portfolio.status === 'published' ? (
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="subtle" onClick={() => void handleUnpublish()}>Снять с публикации</Button>
              <a href={`/p/${state.portfolio.slug}`} target="_blank" rel="noreferrer"><Button variant="ghost">Открыть сайт</Button></a>
              <Button variant="primary" onClick={() => void handlePublish()} disabled={slugAvailable === false}>Обновить</Button>
            </div>
          ) : (
            <div className="flex justify-end gap-2"><Button onClick={() => setPublishOpen(false)}>Отмена</Button><Button variant="primary" onClick={() => void handlePublish()} disabled={slugAvailable === false || publishSlug.length < 3}><Rocket size={15} /> Опубликовать</Button></div>
          )}
        </div>
      </Modal>

      <Modal open={templateOpen} onClose={() => setTemplateOpen(false)} title="Сохранить как шаблон">
        <div className="space-y-4">
          <Field label="Название"><Input value={templateName} onChange={(event) => setTemplateName(event.target.value)} placeholder="Мой фирменный стиль" autoFocus /></Field>
          <p className="text-xs leading-relaxed text-white/45">Текущая тема и блоки активной страницы будут сохранены в личной библиотеке шаблонов.</p>
          <div className="flex justify-end gap-2"><Button onClick={() => setTemplateOpen(false)}>Отмена</Button><Button variant="primary" onClick={() => void handleSaveTemplate()} disabled={!templateName.trim()}>Сохранить</Button></div>
        </div>
      </Modal>
    </div>
  );
}

function ArrowUpIcon() {
  return <span className="text-[10px]">↗</span>;
}

export function PreviewPage({ portfolioId }: { portfolioId: string }) {
  const [portfolio, setPortfolio] = useState<Awaited<ReturnType<typeof api.portfolios.get>>['portfolio'] | null>(null);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    Promise.all([api.portfolios.get(portfolioId), api.projects.list({ portfolioId })])
      .then(([result, projectResult]) => {
        if (!alive) return;
        setPortfolio(result.portfolio);
        setProjects(projectResult.projects);
        setActiveId(result.portfolio.pages?.find((item) => item.isHome)?.id ?? result.portfolio.pages?.[0]?.id ?? null);
      })
      .catch((reason) => { if (alive) setError(reason instanceof Error ? reason.message : 'Ошибка загрузки'); });
    return () => { alive = false; };
  }, [portfolioId]);

  if (error) return <div className="flex min-h-screen items-center justify-center text-rose-300">{error}</div>;
  if (!portfolio) return <div className="flex min-h-screen items-center justify-center"><Spinner size={28} /></div>;
  const pages = portfolio.pages ?? [];
  const page = pages.find((item) => item.id === activeId) ?? pages[0];

  return (
    <div style={{ background: portfolio.theme.background, color: portfolio.theme.text, minHeight: '100vh' }}>
      <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-black/40 px-6 py-3 backdrop-blur">
        <Link href="/dashboard" className="text-xs font-semibold text-white/70 hover:text-white">← В кабинет</Link>
        <span className="rounded-full bg-violet-400/15 px-3 py-1 text-[11px] font-semibold text-violet-200">Предпросмотр · черновик</span>
        <Link href={`/editor/${portfolio.id}`} className="text-xs font-semibold text-violet-200 hover:text-white">Редактировать</Link>
      </div>
      {page ? (
        <div>
          <nav className="flex flex-wrap items-center justify-between gap-4 px-6 py-5" style={{ maxWidth: 1240, margin: '0 auto' }}>
            <span className="font-display text-lg font-black" style={{ fontFamily: 'var(--font-heading)' }}>{portfolio.title}</span>
            <div className="flex flex-wrap gap-5 text-sm" style={{ opacity: 0.7 }}>
              {pages.filter((item) => item.showInNav).map((item) => (
                <button key={item.id} type="button" onClick={() => setActiveId(item.id)} style={{ fontWeight: item.id === page.id ? 700 : 400 }}>{item.title}</button>
              ))}
            </div>
          </nav>
          <DocumentRenderer document={page.document} theme={portfolio.theme} projects={projects} device="desktop" />
        </div>
      ) : null}
    </div>
  );
}
