import { useEffect, useState } from 'react';
import {
  EyeOff,
  FolderKanban,
  ImagePlus,
  Link2,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api } from '@/client/lib/api';
import { PROJECT_CATEGORIES, PROJECT_KINDS } from '@/shared/registry';
import type { ProjectKind, ProjectRecord } from '@/shared/types';
import {
  Badge,
  Button,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  Spinner,
  Switch,
  Textarea,
  cn,
} from '@/client/components/ui';

const GRADIENTS = [
  'linear-gradient(135deg, #7c5cff, #2dd4bf)',
  'linear-gradient(135deg, #f97316, #facc15)',
  'linear-gradient(135deg, #ec4899, #8b5cf6)',
  'linear-gradient(135deg, #22d3ee, #3b82f6)',
  'linear-gradient(135deg, #a3e635, #14b8a6)',
];

interface ProjectForm {
  title: string;
  kind: ProjectKind;
  category: string;
  description: string;
  cover: string;
  gallery: string[];
  tools: string;
  links: { label: string; url: string }[];
  track: string;
  artist: string;
  url: string;
  stack: string;
  role: string;
  pinned: boolean;
  hidden: boolean;
}

function emptyForm(): ProjectForm {
  return {
    title: '',
    kind: 'web',
    category: PROJECT_CATEGORIES.web[0] ?? 'Другое',
    description: '',
    cover: '',
    gallery: [],
    tools: '',
    links: [{ label: '', url: '' }],
    track: '',
    artist: '',
    url: '',
    stack: '',
    role: '',
    pinned: false,
    hidden: false,
  };
}

function gradientFor(value: string): string {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) | 0;
  return GRADIENTS[Math.abs(hash) % GRADIENTS.length];
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Не удалось выполнить действие';
}

function kindLabel(kind: ProjectKind): string {
  return PROJECT_KINDS.find((item) => item.value === kind)?.label ?? 'Другое';
}

function metaValue(meta: Record<string, unknown>, key: string): string {
  const value = meta[key];
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return '';
  return String(value);
}

function formFromProject(project: ProjectRecord): ProjectForm {
  return {
    title: project.title,
    kind: project.kind,
    category: project.category,
    description: project.description,
    cover: project.cover,
    gallery: [...project.gallery],
    tools: project.tools.join(', '),
    links: project.links.length ? project.links.map((link) => ({ ...link })) : [{ label: '', url: '' }],
    track: metaValue(project.meta, 'track'),
    artist: metaValue(project.meta, 'artist'),
    url: metaValue(project.meta, 'url'),
    stack: metaValue(project.meta, 'stack'),
    role: metaValue(project.meta, 'role'),
    pinned: project.pinned,
    hidden: project.hidden,
  };
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [kindFilter, setKindFilter] = useState<ProjectKind | 'all'>('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectRecord | null>(null);
  const [form, setForm] = useState<ProjectForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ProjectRecord | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.projects
      .list()
      .then((result) => {
        if (!cancelled) setProjects(result.projects);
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

  function openCreate() {
    setEditing(null);
    setForm(emptyForm());
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(project: ProjectRecord) {
    setEditing(project);
    setForm(formFromProject(project));
    setFormError('');
    setModalOpen(true);
  }

  function update<K extends keyof ProjectForm>(key: K, value: ProjectForm[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function changeKind(kind: ProjectKind) {
    setForm((previous) => ({
      ...previous,
      kind,
      category: PROJECT_CATEGORIES[kind]?.[0] ?? 'Другое',
    }));
  }

  function updateLink(index: number, key: 'label' | 'url', value: string) {
    setForm((previous) => ({
      ...previous,
      links: previous.links.map((link, linkIndex) => (linkIndex === index ? { ...link, [key]: value } : link)),
    }));
  }

  async function uploadCover(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setFormError('');
    try {
      const result = await api.media.upload(file);
      update('cover', result.url);
    } catch (uploadError) {
      setFormError(errorMessage(uploadError));
    } finally {
      setUploading(false);
    }
  }

  async function uploadGallery(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    setFormError('');
    try {
      const uploaded = await Promise.all(Array.from(files).map((file) => api.media.upload(file)));
      setForm((previous) => ({
        ...previous,
        gallery: [...previous.gallery, ...uploaded.map((item) => item.url)].slice(0, 30),
      }));
    } catch (uploadError) {
      setFormError(errorMessage(uploadError));
    } finally {
      setUploading(false);
    }
  }

  async function handleSave() {
    if (form.title.trim().length < 2) {
      setFormError('Введите название от 2 символов');
      return;
    }

    const meta: Record<string, unknown> = {};
    if (form.kind === 'music') {
      meta.track = form.track.trim();
      meta.artist = form.artist.trim();
    } else if (form.kind === 'web') {
      meta.url = form.url.trim();
      meta.stack = form.stack.trim();
      meta.role = form.role.trim();
    }

    const input: Parameters<typeof api.projects.create>[0] = {
      title: form.title.trim(),
      kind: form.kind,
      category: form.category.trim() || PROJECT_CATEGORIES[form.kind]?.[0] || 'Другое',
      description: form.description.trim(),
      cover: form.cover,
      gallery: form.gallery,
      tools: form.tools
        .split(',')
        .map((tool) => tool.trim())
        .filter(Boolean),
      links: form.links
        .filter((link) => link.label.trim() || link.url.trim())
        .map((link) => ({ label: link.label.trim(), url: link.url.trim() })),
      meta,
      pinned: form.pinned,
      hidden: form.hidden,
      portfolioId: editing?.portfolioId ?? null,
    };

    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        const result = await api.projects.update(editing.id, input);
        setProjects((previous) => previous.map((project) => (project.id === result.project.id ? result.project : project)));
      } else {
        const result = await api.projects.create(input);
        setProjects((previous) => [result.project, ...previous]);
      }
      setModalOpen(false);
      setEditing(null);
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setSaving(true);
    try {
      await api.projects.remove(id);
      setProjects((previous) => previous.filter((project) => project.id !== id));
      setDeleteTarget(null);
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    } finally {
      setSaving(false);
    }
  }

  const query = search.trim().toLowerCase();
  const visible = projects.filter((project) => {
    if (kindFilter !== 'all' && project.kind !== kindFilter) return false;
    if (!query) return true;
    return `${project.title} ${project.category} ${project.description} ${project.tools.join(' ')}`
      .toLowerCase()
      .includes(query);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Проекты</h2>
          <p className="mt-1 text-sm text-white/40">Единая библиотека работ для всех ваших портфолио.</p>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus size={17} /> Добавить проект
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1 sm:max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Поиск по названию, категории, инструментам"
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setKindFilter('all')}
            className={cn(
              'pf-chip transition-colors',
              kindFilter === 'all' ? 'border-violet-400/40 bg-violet-400/15 text-violet-200' : 'hover:bg-white/8',
            )}
          >
            Все · {projects.length}
          </button>
          {PROJECT_KINDS.map((kind) => (
            <button
              key={kind.value}
              type="button"
              onClick={() => setKindFilter(kind.value)}
              className={cn(
                'pf-chip transition-colors',
                kindFilter === kind.value
                  ? 'border-violet-400/40 bg-violet-400/15 text-violet-200'
                  : 'hover:bg-white/8',
              )}
            >
              {kind.label}
            </button>
          ))}
        </div>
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
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<FolderKanban size={34} />}
          title={projects.length === 0 ? 'Проектов пока нет' : 'Ничего не найдено'}
          description={
            projects.length === 0
              ? 'Добавьте первую работу: обложку, галерею, инструменты и ссылки. Проекты появятся на публичных страницах автоматически.'
              : 'Измените запрос или фильтр по типу проекта.'
          }
          action={
            projects.length === 0 ? (
              <Button variant="primary" onClick={openCreate}>
                <Plus size={16} /> Добавить проект
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((project) => (
            <article key={project.id} className="pf-card overflow-hidden">
              <div className="relative h-36" style={{ background: gradientFor(project.title) }}>
                {project.cover ? (
                  <img src={project.cover} alt="" className="h-full w-full object-cover" loading="lazy" />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex flex-wrap gap-1.5 p-3">
                  <Badge tone="violet">{kindLabel(project.kind)}</Badge>
                  <Badge>{project.category}</Badge>
                  {project.pinned ? <Badge tone="success"><Pin size={11} /> Закреплён</Badge> : null}
                  {project.hidden ? <Badge tone="warning"><EyeOff size={11} /> Скрыт</Badge> : null}
                </div>
              </div>
              <div className="p-5">
                <h3 className="truncate font-display text-base font-bold">{project.title}</h3>
                <p className="mt-1.5 line-clamp-2 min-h-10 text-xs leading-relaxed text-white/45">
                  {project.description || 'Описание не добавлено'}
                </p>
                {project.tools.length ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {project.tools.slice(0, 4).map((tool) => (
                      <span key={tool} className="rounded-md bg-white/5 px-2 py-1 text-[10px] text-white/45">
                        {tool}
                      </span>
                    ))}
                  </div>
                ) : null}
                <div className="mt-4 flex gap-1.5 border-t border-white/10 pt-4">
                  <Button variant="ghost" className="flex-1 !py-2 !text-xs" onClick={() => openEdit(project)}>
                    <Pencil size={14} /> Редактировать
                  </Button>
                  <Button
                    variant="subtle"
                    className="!p-2 text-rose-300"
                    aria-label="Удалить проект"
                    onClick={() => setDeleteTarget(project)}
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Редактировать проект' : 'Новый проект'} wide>
        <div className="pf-scroll max-h-[70vh] space-y-5 overflow-y-auto pr-1">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Название">
              <Input value={form.title} onChange={(event) => update('title', event.target.value)} placeholder="Название работы" />
            </Field>
            <Field label="Тип проекта">
              <Select
                value={form.kind}
                onChange={(event) => changeKind(event.target.value as ProjectKind)}
              >
                {PROJECT_KINDS.map((kind) => (
                  <option key={kind.value} value={kind.value}>
                    {kind.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Категория">
            <Select value={form.category} onChange={(event) => update('category', event.target.value)}>
              {(PROJECT_CATEGORIES[form.kind] ?? ['Другое']).map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Описание">
            <Textarea
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
              placeholder="Задача, процесс и результат"
              rows={4}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Обложка" hint="PNG, JPG, WEBP или GIF">
              <div className="space-y-2">
                {form.cover ? (
                  <div className="relative h-28 overflow-hidden rounded-xl">
                    <img src={form.cover} alt="Обложка проекта" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => update('cover', '')}
                      className="absolute right-2 top-2 rounded-lg bg-black/70 p-1.5 text-white/70 hover:text-white"
                      aria-label="Удалить обложку"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : null}
                <label className="pf-btn pf-btn-ghost w-full cursor-pointer !py-2.5 !text-xs">
                  <Upload size={15} /> {uploading ? 'Загрузка…' : 'Загрузить обложку'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploading}
                    onChange={(event) => void uploadCover(event.target.files?.[0])}
                  />
                </label>
              </div>
            </Field>

            <Field label="Галерея" hint="Можно выбрать несколько изображений">
              <div className="space-y-2">
                {form.gallery.length ? (
                  <div className="flex flex-wrap gap-2">
                    {form.gallery.map((url, index) => (
                      <div key={`${url}-${index}`} className="relative h-16 w-20 overflow-hidden rounded-lg">
                        <img src={url} alt={`Изображение ${index + 1}`} className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => update('gallery', form.gallery.filter((_, itemIndex) => itemIndex !== index))}
                          className="absolute right-1 top-1 rounded bg-black/70 p-1 text-white/70 hover:text-white"
                          aria-label="Удалить изображение"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
                <label className="pf-btn pf-btn-ghost w-full cursor-pointer !py-2.5 !text-xs">
                  <ImagePlus size={15} /> Добавить изображения
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    disabled={uploading}
                    onChange={(event) => void uploadGallery(event.target.files)}
                  />
                </label>
              </div>
            </Field>
          </div>

          <Field label="Инструменты" hint="Через запятую: Figma, React, Blender">
            <Input value={form.tools} onChange={(event) => update('tools', event.target.value)} placeholder="Figma, React, Blender" />
          </Field>

          {form.kind === 'music' ? (
            <div className="grid gap-4 rounded-xl border border-white/8 bg-white/[0.02] p-4 sm:grid-cols-2">
              <Field label="Трек">
                <Input value={form.track} onChange={(event) => update('track', event.target.value)} placeholder="Название трека" />
              </Field>
              <Field label="Артист">
                <Input value={form.artist} onChange={(event) => update('artist', event.target.value)} placeholder="Исполнитель" />
              </Field>
            </div>
          ) : null}

          {form.kind === 'web' ? (
            <div className="grid gap-4 rounded-xl border border-white/8 bg-white/[0.02] p-4 sm:grid-cols-3">
              <Field label="Ссылка на сайт">
                <Input value={form.url} onChange={(event) => update('url', event.target.value)} placeholder="https://" />
              </Field>
              <Field label="Стек">
                <Input value={form.stack} onChange={(event) => update('stack', event.target.value)} placeholder="React, Node.js" />
              </Field>
              <Field label="Роль">
                <Input value={form.role} onChange={(event) => update('role', event.target.value)} placeholder="Frontend, дизайн" />
              </Field>
            </div>
          ) : null}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="pf-label !mb-0">Ссылки</span>
              <Button
                variant="subtle"
                className="!p-1.5 !text-xs"
                onClick={() => update('links', [...form.links, { label: '', url: '' }])}
              >
                <Link2 size={14} /> Добавить ссылку
              </Button>
            </div>
            <div className="space-y-2">
              {form.links.map((link, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input
                    value={link.label}
                    onChange={(event) => updateLink(index, 'label', event.target.value)}
                    placeholder="Название"
                    className="sm:w-40"
                  />
                  <Input
                    value={link.url}
                    onChange={(event) => updateLink(index, 'url', event.target.value)}
                    placeholder="https://"
                  />
                  <Button
                    variant="subtle"
                    className="!p-2"
                    aria-label="Удалить ссылку"
                    onClick={() => update('links', form.links.filter((_, itemIndex) => itemIndex !== index))}
                  >
                    <X size={15} />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-3 rounded-xl border border-white/8 bg-white/[0.02] p-4 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Закреплённый проект</p>
                <p className="text-[11px] text-white/40">Показывается первым в сетках</p>
              </div>
              <Switch checked={form.pinned} onChange={(value) => update('pinned', value)} label="Закреплённый проект" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Скрыть проект</p>
                <p className="text-[11px] text-white/40">Не появится на публичных страницах</p>
              </div>
              <Switch checked={form.hidden} onChange={(value) => update('hidden', value)} label="Скрыть проект" />
            </div>
          </div>

          {formError ? (
            <p className="rounded-xl border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-xs text-rose-200" role="alert">
              {formError}
            </p>
          ) : null}

          <div className="sticky bottom-0 flex justify-end gap-2 border-t border-white/10 bg-ink-900/95 py-4 backdrop-blur">
            <Button variant="subtle" onClick={() => setModalOpen(false)} disabled={saving || uploading}>
              Отмена
            </Button>
            <Button variant="primary" onClick={() => void handleSave()} disabled={saving || uploading}>
              {saving || uploading ? <Spinner size={16} /> : null}
              {editing ? 'Сохранить изменения' : 'Создать проект'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Удалить проект?">
        <p className="text-sm leading-relaxed text-white/55">
          Проект «{deleteTarget?.title}» будет удалён из всех портфолио. Это действие нельзя отменить.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="subtle" onClick={() => setDeleteTarget(null)} disabled={saving}>
            Отмена
          </Button>
          <Button
            variant="primary"
            className="!bg-rose-500 hover:!bg-rose-400"
            onClick={() => void handleDelete()}
            disabled={saving}
          >
            {saving ? <Spinner size={16} /> : <Trash2 size={16} />}
            Удалить
          </Button>
        </div>
      </Modal>
    </div>
  );
}
