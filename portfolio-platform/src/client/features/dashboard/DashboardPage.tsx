import { useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import {
  Copy,
  ExternalLink,
  Eye,
  FolderOpen,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api } from '@/client/lib/api';
import { TEMPLATES } from '@/shared/templates';
import type { PortfolioRecord } from '@/shared/types';
import {
  Badge,
  Button,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  Spinner,
  Textarea,
} from '@/client/components/ui';

const GRADIENTS = [
  'linear-gradient(135deg, #7c5cff, #2dd4bf)',
  'linear-gradient(135deg, #f97316, #facc15)',
  'linear-gradient(135deg, #ec4899, #8b5cf6)',
  'linear-gradient(135deg, #22d3ee, #3b82f6)',
  'linear-gradient(135deg, #a3e635, #14b8a6)',
];

function gradientFor(value: string): string {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) | 0;
  return GRADIENTS[Math.abs(hash) % GRADIENTS.length];
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Не удалось выполнить действие';
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value));
}

export default function DashboardPage() {
  const [location, navigate] = useLocation();
  const search = window.location.search || (location.includes('?') ? `?${location.split('?')[1]}` : '');
  const templateSlug = new URLSearchParams(search).get('template');

  const [portfolios, setPortfolios] = useState<PortfolioRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    mode: 'template' as 'template' | 'blank',
    templateId: '',
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<PortfolioRecord | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.portfolios
      .list()
      .then((result) => {
        if (!cancelled) setPortfolios(result.portfolios);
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
  }, []);

  useEffect(() => {
    if (!templateSlug) return;
    setForm((previous) => ({
      ...previous,
      mode: 'template',
      templateId: previous.templateId || templateSlug,
    }));
    setCreateOpen(true);
  }, [templateSlug]);

  function closeCreate() {
    setCreateOpen(false);
    setFormError('');
    if (templateSlug) navigate('/dashboard', { replace: true });
  }

  async function handleCreate() {
    if (form.title.trim().length < 2) {
      setFormError('Введите название от 2 символов');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const input: Parameters<typeof api.portfolios.create>[0] = {
        title: form.title.trim(),
        description: form.description.trim(),
        mode: form.mode,
        ...(form.mode === 'template' && form.templateId ? { templateId: form.templateId } : {}),
      };
      const result = await api.portfolios.create(input);
      setCreateOpen(false);
      navigate(`/editor/${result.portfolio.id}`);
    } catch (createError) {
      setFormError(errorMessage(createError));
    } finally {
      setSaving(false);
    }
  }

  async function handleDuplicate(portfolio: PortfolioRecord) {
    setBusyId(portfolio.id);
    setError('');
    try {
      const result = await api.portfolios.duplicate(portfolio.id);
      setPortfolios((previous) => [result.portfolio, ...previous]);
    } catch (duplicateError) {
      setError(errorMessage(duplicateError));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setBusyId(id);
    try {
      await api.portfolios.remove(id);
      setPortfolios((previous) => previous.filter((portfolio) => portfolio.id !== id));
      setDeleteTarget(null);
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Мои портфолио</h2>
          <p className="mt-1 text-sm text-white/40">Все ваши сайты в одном месте. Создавайте, редактируйте и публикуйте.</p>
        </div>
        <Button variant="primary" onClick={() => setCreateOpen(true)}>
          <Plus size={17} /> Новое портфолио
        </Button>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-sm text-rose-200" role="alert">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-white/40">
          <Spinner size={22} />
        </div>
      ) : portfolios.length === 0 ? (
        <EmptyState
          icon={<FolderOpen size={34} />}
          title="Портфолио пока нет"
          description="Создайте первое портфолио из готового шаблона или начните с чистого листа."
          action={
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              <Plus size={16} /> Создать портфолио
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {portfolios.map((portfolio) => {
            const published = portfolio.status === 'published';
            return (
              <article key={portfolio.id} className="pf-card group overflow-hidden transition-transform hover:-translate-y-0.5">
                <div className="relative h-32" style={{ background: gradientFor(portfolio.title) }}>
                  <div className="absolute inset-0 bg-black/25" />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-4">
                    <Badge tone={published ? 'success' : 'warning'}>
                      {published ? 'Опубликовано' : 'Черновик'}
                    </Badge>
                    <span className="text-[11px] text-white/60">Обновлено {formatDate(portfolio.updatedAt)}</span>
                  </div>
                </div>

                <div className="p-5">
                  <h3 className="truncate font-display text-lg font-bold">{portfolio.title}</h3>
                  <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-relaxed text-white/45">
                    {portfolio.description || 'Описание пока не добавлено'}
                  </p>

                  {published ? (
                    <Link
                      href={`/p/${portfolio.slug}`}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-mint-brand/80 hover:text-mint-brand"
                    >
                      /p/{portfolio.slug} <ExternalLink size={12} />
                    </Link>
                  ) : (
                    <p className="mt-3 text-xs text-white/25">/p/{portfolio.slug} · не опубликовано</p>
                  )}

                  <div className="mt-5 flex flex-wrap items-center gap-1.5 border-t border-white/8 pt-4">
                    <Link href={`/editor/${portfolio.id}`} className="pf-btn pf-btn-primary !px-3 !py-2 !text-xs">
                      <Pencil size={14} /> Редактировать
                    </Link>
                    <Link href={`/preview/${portfolio.id}`} className="pf-btn pf-btn-ghost !px-3 !py-2 !text-xs">
                      <Eye size={14} /> Просмотр
                    </Link>
                    <Button
                      variant="subtle"
                      className="!p-2"
                      title="Дублировать"
                      aria-label="Дублировать"
                      disabled={busyId === portfolio.id}
                      onClick={() => void handleDuplicate(portfolio)}
                    >
                      <Copy size={15} />
                    </Button>
                    <Button
                      variant="subtle"
                      className="!p-2 text-rose-300"
                      title="Удалить"
                      aria-label="Удалить"
                      disabled={busyId === portfolio.id}
                      onClick={() => setDeleteTarget(portfolio)}
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal open={createOpen} onClose={closeCreate} title="Новое портфолио">
        <div className="space-y-4">
          <Field label="Название">
            <Input
              value={form.title}
              onChange={(event) => setForm((previous) => ({ ...previous, title: event.target.value }))}
              placeholder="Например, Портфолио дизайнера"
              disabled={saving}
              autoFocus
            />
          </Field>

          <Field label="Описание">
            <Textarea
              value={form.description}
              onChange={(event) => setForm((previous) => ({ ...previous, description: event.target.value }))}
              placeholder="Коротко о проекте"
              rows={3}
              disabled={saving}
            />
          </Field>

          <Field label="Начало">
            <Select
              value={form.mode}
              onChange={(event) =>
                setForm((previous) => ({ ...previous, mode: event.target.value as 'template' | 'blank' }))
              }
              disabled={saving}
            >
              <option value="template">С готовым шаблоном</option>
              <option value="blank">Пустая страница</option>
            </Select>
          </Field>

          {form.mode === 'template' ? (
            <Field label="Шаблон" hint="Можно выбрать другой шаблон позже в редакторе">
              <Select
                value={form.templateId}
                onChange={(event) => setForm((previous) => ({ ...previous, templateId: event.target.value }))}
                disabled={saving}
              >
                <option value="">Базовый шаблон</option>
                {TEMPLATES.map((template) => (
                  <option key={template.slug} value={template.slug}>
                    {template.name} · {template.category}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}

          {formError ? (
            <p className="rounded-xl border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-xs text-rose-200" role="alert">
              {formError}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-white/8 pt-4">
            <Button variant="subtle" onClick={closeCreate} disabled={saving}>
              Отмена
            </Button>
            <Button variant="primary" onClick={() => void handleCreate()} disabled={saving}>
              {saving ? <Spinner size={16} /> : <Sparkles size={16} />}
              Создать и открыть редактор
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Удалить портфолио?">
        <p className="text-sm leading-relaxed text-white/55">
          Портфолио «{deleteTarget?.title}», его страницы и настройки будут удалены без возможности восстановления.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="subtle" onClick={() => setDeleteTarget(null)} disabled={busyId === deleteTarget?.id}>
            Отмена
          </Button>
          <Button
            variant="primary"
            className="!bg-rose-500 hover:!bg-rose-400"
            onClick={() => void handleDelete()}
            disabled={busyId === deleteTarget?.id}
          >
            {busyId === deleteTarget?.id ? <Spinner size={16} /> : <Trash2 size={16} />}
            Удалить
          </Button>
        </div>
      </Modal>
    </div>
  );
}
