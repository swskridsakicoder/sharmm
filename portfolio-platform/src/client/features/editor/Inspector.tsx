import { useRef, useState } from 'react';
import { ImagePlus, Plus, Trash2, UploadCloud } from 'lucide-react';
import { Button, Field, Input, Select, Switch, Textarea, cn } from '@/client/components/ui';
import { SECTION_DEFINITIONS, type InspectorField } from '@/shared/registry';
import type { Device, PageRecord, Section, SectionStyle, Theme } from '@/shared/types';
import { api } from '@/client/lib/api';

interface InspectorProps {
  section: Section | undefined;
  page: PageRecord | undefined;
  theme: Theme;
  device: Device;
  onProps: (patch: Record<string, unknown>) => void;
  onStyle: (patch: Partial<SectionStyle>) => void;
  onTheme: (patch: Partial<Theme>) => void;
  onPage: (patch: Partial<PageRecord>) => void;
  onUpload: (file: File) => Promise<string>;
}

const COLOR_PRESETS = ['#ffffff', '#0b0b0e', '#7c5cff', '#9df5c4', '#ff8a7a', '#f6c86a', '#4cc9f0'];

function currentStyleValue(section: Section, device: Device, key: keyof SectionStyle): unknown {
  if (device !== 'desktop') {
    const override = section.responsive[device];
    if (override && key in override) return override[key];
  }
  return section.style[key];
}

function ColorControl({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const simple = /^#[0-9a-f]{6}$/i.test(value);
  return (
    <div>
      <div className="flex gap-2">
        <input
          type="color"
          value={simple ? value : '#7c5cff'}
          onChange={(event) => onChange(event.target.value)}
          className="h-9 w-10 shrink-0 cursor-pointer rounded-lg border border-white/10 bg-transparent p-0"
          aria-label="Выбор цвета"
        />
        <Input value={value} placeholder="#7c5cff или linear-gradient(...)" onChange={(event) => onChange(event.target.value)} />
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {COLOR_PRESETS.map((color) => (
          <button
            key={color}
            type="button"
            aria-label={color}
            onClick={() => onChange(color)}
            className="h-5 w-5 rounded-full border border-white/20 transition-transform hover:scale-110"
            style={{ background: color }}
          />
        ))}
      </div>
    </div>
  );
}

function TagsEditor({ value, onChange }: { value: string[]; onChange: (value: string[]) => void }) {
  const [draft, setDraft] = useState(value.join(', '));
  return (
    <div>
      <Textarea
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => onChange(draft.split(',').map((item) => item.trim()).filter(Boolean))}
        placeholder="Дизайн, React, Motion"
      />
      <p className="mt-1 text-[11px] text-white/35">Через запятую. Сохраняется при потере фокуса.</p>
    </div>
  );
}

interface LinkItem { label: string; url: string }

function LinksEditor({ value, onChange }: { value: LinkItem[]; onChange: (value: LinkItem[]) => void }) {
  const items = Array.isArray(value) ? value : [];
  return (
    <div className="space-y-2">
      {items.map((item, index) => (
        <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-2">
          <Input value={item.label ?? ''} placeholder="Название" onChange={(event) => {
            const next = [...items];
            next[index] = { ...item, label: event.target.value };
            onChange(next);
          }} />
          <Input value={item.url ?? ''} placeholder="https://" onChange={(event) => {
            const next = [...items];
            next[index] = { ...item, url: event.target.value };
            onChange(next);
          }} />
          <Button variant="subtle" className="!px-2" onClick={() => onChange(items.filter((_, i) => i !== index))} aria-label="Удалить">
            <Trash2 size={14} />
          </Button>
        </div>
      ))}
      <Button variant="ghost" className="w-full" onClick={() => onChange([...items, { label: '', url: '' }])}>
        <Plus size={14} /> Добавить ссылку
      </Button>
    </div>
  );
}

function ImageField({ value, onChange, onUpload }: { value: string; onChange: (value: string) => void; onUpload: (file: File) => Promise<string> }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div>
      {value ? (
        <div className="mb-2 overflow-hidden rounded-xl border border-white/10" style={{ maxHeight: 140 }}>
          <img src={value.startsWith('/') ? value : value} alt="Предпросмотр" className="w-full object-cover" />
        </div>
      ) : null}
      <div className="flex gap-2">
        <Input value={value} placeholder="/api/media/… или https://" onChange={(event) => onChange(event.target.value)} />
        <Button variant="ghost" className="!px-3" onClick={() => inputRef.current?.click()} disabled={busy} aria-label="Загрузить изображение">
          {busy ? <UploadCloud size={16} className="animate-pulse" /> : <ImagePlus size={16} />}
        </Button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        className="hidden"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          setBusy(true);
          try {
            onChange(await onUpload(file));
          } finally {
            setBusy(false);
            event.target.value = '';
          }
        }}
      />
    </div>
  );
}

function GalleryEditor({ value, onChange, onUpload }: { value: string[]; onChange: (value: string[]) => void; onUpload: (file: File) => Promise<string> }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const items = Array.isArray(value) ? value : [];
  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {items.map((item, index) => (
          <div key={`${item}-${index}`} className="group relative overflow-hidden rounded-lg border border-white/10">
            <img src={item} alt="" className="h-20 w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(items.filter((_, i) => i !== index))}
              className="absolute right-1 top-1 rounded-md bg-black/70 p-1 opacity-0 transition-opacity group-hover:opacity-100"
              aria-label="Удалить изображение"
            >
              <Trash2 size={12} />
            </button>
          </div>
        ))}
      </div>
      <Button
        variant="ghost"
        className="mt-2 w-full"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
      >
        <UploadCloud size={14} /> {busy ? 'Загрузка…' : 'Добавить изображения'}
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        multiple
        className="hidden"
        onChange={async (event) => {
          const files = Array.from(event.target.files ?? []);
          if (!files.length) return;
          setBusy(true);
          try {
            const urls = await Promise.all(files.map(onUpload));
            onChange([...items, ...urls]);
          } finally {
            setBusy(false);
            event.target.value = '';
          }
        }}
      />
    </div>
  );
}

function FieldControl({
  field,
  section,
  device,
  onProps,
  onStyle,
  onUpload,
}: {
  field: InspectorField;
  section: Section;
  device: Device;
  onProps: InspectorProps['onProps'];
  onStyle: InspectorProps['onStyle'];
  onUpload: InspectorProps['onUpload'];
}) {
  const styleValue = currentStyleValue(section, device, field.key as keyof SectionStyle);
  const propValue = section.props[field.key];
  const value = field.target === 'style' ? styleValue : propValue;
  const set = (next: unknown) => {
    if (field.target === 'style') onStyle({ [field.key]: next } as Partial<SectionStyle>);
    else onProps({ [field.key]: next });
  };

  if (field.type === 'switch') {
    return <div className="flex items-center justify-between gap-4"><span className="text-sm text-white/70">{field.label}</span><Switch checked={Boolean(value)} onChange={set} label={field.label} /></div>;
  }
  if (field.type === 'select') {
    return (
      <Field label={field.label}>
        <Select value={String(value ?? field.options?.[0]?.value ?? '')} onChange={(event) => set(event.target.value)}>
          {(field.options ?? []).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </Select>
      </Field>
    );
  }
  if (field.type === 'color') {
    return <Field label={field.label}><ColorControl value={String(value ?? '')} onChange={set} /></Field>;
  }
  if (field.type === 'number') {
    return (
      <Field label={field.label}>
        <Input
          type="number"
          value={value === undefined || value === null ? '' : Number(value)}
          min={field.min}
          max={field.max}
          step={field.step ?? 1}
          onChange={(event) => set(event.target.value === '' ? undefined : Number(event.target.value))}
        />
      </Field>
    );
  }
  if (field.type === 'textarea') {
    return <Field label={field.label}><Textarea value={String(value ?? '')} placeholder={field.placeholder} onChange={(event) => set(event.target.value)} rows={4} /></Field>;
  }
  if (field.type === 'tags') {
    return <Field label={field.label} hint={field.hint}><TagsEditor value={Array.isArray(value) ? value as string[] : []} onChange={set} /></Field>;
  }
  if (field.type === 'links') {
    return <Field label={field.label} hint={field.hint}><LinksEditor value={Array.isArray(value) ? value as LinkItem[] : []} onChange={set} /></Field>;
  }
  if (field.type === 'gallery') {
    return <Field label={field.label}><GalleryEditor value={Array.isArray(value) ? value as string[] : []} onChange={set} onUpload={onUpload} /></Field>;
  }
  if (field.type === 'image') {
    return <Field label={field.label}><ImageField value={String(value ?? '')} onChange={set} onUpload={onUpload} /></Field>;
  }
  return <Field label={field.label} hint={field.hint}><Input value={String(value ?? '')} placeholder={field.placeholder} onChange={(event) => set(event.target.value)} /></Field>;
}

export function Inspector({ section, page, theme, device, onProps, onStyle, onTheme, onPage, onUpload }: InspectorProps) {
  const [tab, setTab] = useState<'content' | 'design' | 'responsive' | 'page'>('content');
  const definition = section ? SECTION_DEFINITIONS[section.type] : null;
  const tabs: { id: typeof tab; label: string }[] = [
    { id: 'content', label: 'Контент' },
    { id: 'design', label: 'Дизайн' },
    { id: 'responsive', label: 'Адаптив' },
    { id: 'page', label: 'Страница' },
  ];

  return (
    <aside className="pf-panel pf-scroll flex w-[320px] shrink-0 flex-col overflow-y-auto border-l">
      <div className="sticky top-0 z-10 border-b border-white/8 bg-[#111117]/95 px-4 pb-3 pt-4 backdrop-blur">
        <div className="mb-3 flex items-center gap-2 text-xs text-white/40">
          <span className="rounded-md bg-white/5 px-2 py-1">Настройки</span>
          <span>/</span>
          <span className="truncate text-white/70">{definition?.label ?? (tab === 'page' ? page?.title : 'Тема сайта')}</span>
        </div>
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-black/30 p-1">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn('rounded-lg px-1 py-1.5 text-[11px] font-semibold transition-colors', tab === item.id ? 'bg-violet-500/90 text-white' : 'text-white/45 hover:text-white/80')}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-5 p-4">
        {tab === 'content' ? (
          section && definition ? (
            <>
              <div>
                <h3 className="font-display text-sm font-bold">{definition.label}</h3>
                <p className="mt-1 text-xs leading-relaxed text-white/40">{definition.description}</p>
              </div>
              <div className="pf-divider" />
              {definition.fields.filter((field) => field.target === 'props' && field.group === 'content').map((field) => (
                <FieldControl key={field.key} field={field} section={section} device={device} onProps={onProps} onStyle={onStyle} onUpload={onUpload} />
              ))}
              <div className="rounded-xl border border-white/8 bg-white/[0.03] p-3">
                <p className="text-[11px] leading-relaxed text-white/45">
                  Изменения сохраняются автоматически. Ссылки на проекты можно вставить текстом или загрузить файл через поле изображения.
                </p>
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-white/10 p-5 text-center text-sm text-white/40">
              Выберите секцию на странице, чтобы редактировать её содержимое.
            </div>
          )
        ) : null}

        {tab === 'design' ? (
          section && definition ? (
            <>
              <div className="rounded-xl border border-violet-400/20 bg-violet-400/[0.07] px-3 py-2 text-[11px] text-violet-200/80">
                Правки применяются к режиму «{device === 'desktop' ? 'Desktop' : device === 'tablet' ? 'Tablet' : 'Mobile'}».
              </div>
              {definition.fields.filter((field) => field.target === 'style').map((field) => (
                <FieldControl key={field.key} field={field} section={section} device={device} onProps={onProps} onStyle={onStyle} onUpload={onUpload} />
              ))}
            </>
          ) : <ThemeEditor theme={theme} onTheme={onTheme} />
        ) : null}

        {tab === 'responsive' ? (
          <>
            <div className="rounded-xl border border-white/8 bg-white/[0.03] p-3 text-[11px] leading-relaxed text-white/50">
              Каждое устройство хранит собственные переопределения. Выберите режим в верхней панели и меняйте размеры, отступы, колонки и выравнивание.
            </div>
            {section ? (
              <>
                <div className="pf-divider" />
                {definition?.fields.filter((field) => field.target === 'style' && ['layout', 'typography'].includes(field.group ?? '')).map((field) => (
                  <FieldControl key={`${device}-${field.key}`} field={field} section={section} device={device} onProps={onProps} onStyle={onStyle} onUpload={onUpload} />
                ))}
              </>
            ) : (
              <div className="rounded-xl border border-dashed border-white/10 p-5 text-center text-sm text-white/40">Выберите секцию для адаптивных настроек.</div>
            )}
          </>
        ) : null}

        {tab === 'page' ? (
          page ? (
            <>
              <Field label="Название страницы"><Input value={page.title} onChange={(event) => onPage({ title: event.target.value })} /></Field>
              <Field label="URL страницы"><Input value={page.slug} onChange={(event) => onPage({ slug: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })} /></Field>
              <div className="flex items-center justify-between gap-4"><span className="text-sm text-white/70">Главная страница</span><Switch checked={page.isHome} onChange={(value) => onPage({ isHome: value })} label="Главная страница" /></div>
              <div className="flex items-center justify-between gap-4"><span className="text-sm text-white/70">Показывать в меню</span><Switch checked={page.showInNav} onChange={(value) => onPage({ showInNav: value })} label="Показывать в меню" /></div>
              <div className="pf-divider" />
              <h3 className="font-display text-sm font-bold">SEO</h3>
              <Field label="Title"><Input value={page.seo.title ?? ''} onChange={(event) => onPage({ seo: { ...page.seo, title: event.target.value } })} /></Field>
              <Field label="Description"><Textarea value={page.seo.description ?? ''} onChange={(event) => onPage({ seo: { ...page.seo, description: event.target.value } })} /></Field>
              <Field label="OG-изображение"><ImageField value={page.seo.ogImage ?? ''} onChange={(value) => onPage({ seo: { ...page.seo, ogImage: value } })} onUpload={onUpload} /></Field>
            </>
          ) : null
        ) : null}
      </div>
    </aside>
  );
}

function ThemeEditor({ theme, onTheme }: { theme: Theme; onTheme: (patch: Partial<Theme>) => void }) {
  const colorKeys: (keyof Theme)[] = ['primary', 'accent', 'background', 'surface', 'text', 'muted'];
  return (
    <>
      <div>
        <h3 className="font-display text-sm font-bold">Тема сайта</h3>
        <p className="mt-1 text-xs leading-relaxed text-white/40">Глобальные цвета и типографика всего портфолио.</p>
      </div>
      <div className="pf-divider" />
      {colorKeys.map((key) => (
        <Field key={key} label={key}>
          <ColorControl value={String(theme[key])} onChange={(value) => onTheme({ [key]: value })} />
        </Field>
      ))}
      <Field label="Шрифт заголовков">
        <Select value={theme.fontHeading} onChange={(event) => onTheme({ fontHeading: event.target.value })}>
          <option value="Manrope, Inter, sans-serif">Manrope</option>
          <option value="Inter, system-ui, sans-serif">Inter</option>
          <option value="Playfair Display, Georgia, serif">Playfair Display</option>
          <option value="Georgia, serif">Georgia</option>
        </Select>
      </Field>
      <Field label="Шрифт текста">
        <Select value={theme.fontBody} onChange={(event) => onTheme({ fontBody: event.target.value })}>
          <option value="Inter, system-ui, sans-serif">Inter</option>
          <option value="Manrope, Inter, sans-serif">Manrope</option>
          <option value="ui-monospace, monospace">Моноширинный</option>
        </Select>
      </Field>
      <Field label="Скругление элементов"><Input type="number" min={0} max={48} value={theme.radius} onChange={(event) => onTheme({ radius: Number(event.target.value) })} /></Field>
    </>
  );
}

export async function uploadFile(file: File): Promise<string> {
  const result = await api.media.upload(file);
  return result.url;
}
