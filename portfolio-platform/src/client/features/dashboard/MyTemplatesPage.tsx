import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { CalendarDays, LayoutTemplate, Layers3, Trash2 } from 'lucide-react';
import { api } from '@/client/lib/api';
import { useAuth } from '@/client/lib/auth';
import type { TemplateRecord } from '@/shared/types';
import { Badge, Button, EmptyState, Modal, Spinner } from '@/client/components/ui';

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Не удалось выполнить действие';
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value));
}

export default function MyTemplatesPage() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState<TemplateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<TemplateRecord | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.templates
      .list()
      .then((result) => {
        if (!cancelled) setTemplates(result.templates.filter((template) => template.userId === user?.id));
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

  async function handleDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setBusy(true);
    try {
      await api.templates.remove(id);
      setTemplates((previous) => previous.filter((template) => template.id !== id));
      setDeleteTarget(null);
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Мои шаблоны</h2>
          <p className="mt-1 text-sm text-white/40">Дизайны, сохранённые вами в редакторе.</p>
        </div>
        <Link href="/templates" className="pf-btn pf-btn-ghost !text-xs">
          <LayoutTemplate size={16} /> Библиотека шаблонов
        </Link>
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
      ) : templates.length === 0 ? (
        <EmptyState
          icon={<LayoutTemplate size={34} />}
          title="Сохранённых шаблонов нет"
          description="Настройте страницу в редакторе и сохраните её как шаблон. Он появится здесь и будет доступен для новых портфолио."
          action={
            <Link href="/templates" className="pf-btn pf-btn-primary !text-xs">
              Открыть библиотеку
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {templates.map((template) => (
            <article key={template.id} className="pf-card overflow-hidden">
              <div
                className="relative flex h-28 items-center justify-center overflow-hidden"
                style={{
                  background: `radial-gradient(circle at 20% 20%, ${template.theme.primary}, transparent 60%), ${template.theme.background}`,
                }}
              >
                <span className="font-display text-lg font-bold text-white/85">{template.name}</span>
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate font-display text-base font-bold">{template.name}</h3>
                  <Badge>{template.category}</Badge>
                </div>
                <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-relaxed text-white/45">
                  {template.description || 'Описание не добавлено'}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/35">
                  <span className="inline-flex items-center gap-1.5">
                    <Layers3 size={12} /> {template.document.sections.length} секций
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays size={12} /> {formatDate(template.createdAt)}
                  </span>
                </div>
                <div className="mt-4 flex gap-1.5 border-t border-white/10 pt-4">
                  <Link href={`/templates/${template.slug}`} className="pf-btn pf-btn-ghost flex-1 !py-2 !text-xs">
                    Посмотреть демо
                  </Link>
                  <Button
                    variant="subtle"
                    className="!p-2 text-rose-300"
                    aria-label="Удалить шаблон"
                    onClick={() => setDeleteTarget(template)}
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Удалить шаблон?">
        <p className="text-sm leading-relaxed text-white/55">
          Шаблон «{deleteTarget?.name}» будет удалён. Портфолио, созданные на его основе, не пострадают.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="subtle" onClick={() => setDeleteTarget(null)} disabled={busy}>
            Отмена
          </Button>
          <Button
            variant="primary"
            className="!bg-rose-500 hover:!bg-rose-400"
            onClick={() => void handleDelete()}
            disabled={busy}
          >
            {busy ? <Spinner size={16} /> : <Trash2 size={16} />}
            Удалить
          </Button>
        </div>
      </Modal>
    </div>
  );
}
