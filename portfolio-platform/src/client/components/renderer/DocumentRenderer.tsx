import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowUpRight, ArrowRight, Mail, Music2, Phone, Play } from 'lucide-react';
import { columnsFor, propArray, propBool, propNumber, propString, resolveStyle, safeHref, themeVars } from '@/shared/style';
import type { Device, PageDocument, ProjectRecord, Section, Theme } from '@/shared/types';

interface RendererProps {
  document: PageDocument;
  theme: Theme;
  device?: Device;
  projects?: ProjectRecord[];
  interactive?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}

const palette = [
  ['#7c5cff', '#2dd4bf'],
  ['#f97316', '#facc15'],
  ['#ec4899', '#8b5cf6'],
  ['#22d3ee', '#3b82f6'],
  ['#a3e635', '#14b8a6'],
];

function gradientFor(value: string): string {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) | 0;
  const [a, b] = palette[Math.abs(hash) % palette.length];
  return `linear-gradient(135deg, ${a}, ${b})`;
}

function mediaUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (/^(https?:\/\/|\/api\/media\/|data:image\/)/i.test(trimmed)) return trimmed;
  return '';
}

function SmartImage({ src, alt, style, className }: { src: string; alt: string; style?: CSSProperties; className?: string }) {
  const [failed, setFailed] = useState(false);
  const url = mediaUrl(src);
  if (!url || failed) {
    return (
      <div
        className={className}
        style={{ ...style, background: gradientFor(alt || src || 'portfolio'), display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        aria-label={alt}
      >
        <span style={{ fontSize: 42, fontWeight: 800, opacity: 0.35, letterSpacing: '-0.04em' }}>
          {(alt || 'П').slice(0, 2).toUpperCase()}
        </span>
      </div>
    );
  }
  return <img src={url} alt={alt} className={className} style={style} loading="lazy" onError={() => setFailed(true)} />;
}

function Anchor({ href, children, interactive = true, style, className }: { href: unknown; children: ReactNode; interactive?: boolean; style?: CSSProperties; className?: string }) {
  const url = safeHref(href);
  if (!interactive) return <span className={className} style={style}>{children}</span>;
  return <a href={url} className={className} style={style}>{children}</a>;
}

function sectionHeading(title: string, subtitle?: string, center = false): ReactNode {
  if (!title && !subtitle) return null;
  return (
    <div style={{ textAlign: center ? 'center' : 'left', marginBottom: 36 }}>
      {title ? <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 34, fontWeight: 750, letterSpacing: '-0.035em', margin: 0 }}>{title}</h2> : null}
      {subtitle ? <p style={{ marginTop: 10, opacity: 0.62, fontSize: 15 }}>{subtitle}</p> : null}
    </div>
  );
}

function Hero({ section, theme, device, interactive }: { section: Section; theme: Theme; device: Device; interactive: boolean }) {
  const image = propString(section, 'image');
  const stacked = device === 'mobile' || !image;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: stacked ? '1fr' : '1.05fr 0.95fr', gap: stacked ? 36 : 56, alignItems: 'center', maxWidth: '100%', margin: '0 auto' }}>
      <div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '7px 13px', borderRadius: 999, border: '1px solid rgba(255,255,255,.16)', fontSize: 11, letterSpacing: '.12em', textTransform: 'uppercase', opacity: 0.72 }}>
          <span style={{ width: 6, height: 6, borderRadius: 999, background: theme.accent }} />
          {propString(section, 'eyebrow')}
        </div>
        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: device === 'mobile' ? 40 : device === 'tablet' ? 54 : 72, lineHeight: 1.04, letterSpacing: '-0.05em', fontWeight: 800, margin: '26px 0 20px' }}>
          {propString(section, 'title')}
        </h1>
        <p style={{ fontSize: device === 'mobile' ? 16 : 18, lineHeight: 1.65, opacity: 0.68, maxWidth: 580, margin: 0 }}>
          {propString(section, 'subtitle')}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 34 }}>
          {propString(section, 'primaryLabel') ? (
            <Anchor href={propString(section, 'primaryHref')} interactive={interactive} style={{ padding: '14px 22px', borderRadius: 12, background: theme.primary, color: '#fff', fontWeight: 700, fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {propString(section, 'primaryLabel')} <ArrowRight size={16} />
            </Anchor>
          ) : null}
          {propString(section, 'secondaryLabel') ? (
            <Anchor href={propString(section, 'secondaryHref')} interactive={interactive} style={{ padding: '14px 22px', borderRadius: 12, border: '1px solid rgba(255,255,255,.18)', fontWeight: 600, fontSize: 14 }}>
              {propString(section, 'secondaryLabel')}
            </Anchor>
          ) : null}
        </div>
      </div>
      {image ? (
        <div style={{ position: 'relative' }}>
          <div style={{ position: 'absolute', inset: -16, background: theme.primary, opacity: 0.16, filter: 'blur(48px)', borderRadius: 40 }} />
          <SmartImage src={image} alt={propString(section, 'title', ' Hero')} className="pf-anim-float" style={{ width: '100%', aspectRatio: '4 / 5', objectFit: 'cover', borderRadius: 28, border: '1px solid rgba(255,255,255,.12)', position: 'relative' }} />
        </div>
      ) : null}
    </div>
  );
}

function ProjectCard({ project, interactive, compact = false }: { project: ProjectRecord; interactive: boolean; compact?: boolean }) {
  const link = project.links[0]?.url ?? '';
  return (
    <Anchor href={link || '#'} interactive={interactive} className="group" style={{ display: 'block', borderRadius: 18, overflow: 'hidden', border: '1px solid rgba(255,255,255,.1)', background: 'rgba(255,255,255,.035)', transition: 'transform .25s ease, border-color .25s ease' }}>
      <SmartImage src={project.cover} alt={project.title} style={{ width: '100%', height: compact ? 140 : 190, objectFit: 'cover', display: 'block' }} />
      <div style={{ padding: compact ? 14 : 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
          <span style={{ fontSize: 10, letterSpacing: '.1em', textTransform: 'uppercase', opacity: 0.55 }}>{project.category}</span>
          {link ? <ArrowUpRight size={15} style={{ opacity: 0.5 }} /> : null}
        </div>
        <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: compact ? 16 : 19, fontWeight: 700, margin: 0, letterSpacing: '-0.02em' }}>{project.title}</h3>
        {!compact ? <p style={{ fontSize: 13, lineHeight: 1.6, opacity: 0.6, margin: '10px 0 0', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{project.description}</p> : null}
        {project.tools.length ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
            {project.tools.slice(0, 3).map((tool) => (
              <span key={tool} style={{ fontSize: 10, padding: '4px 8px', borderRadius: 999, background: 'rgba(255,255,255,.07)', opacity: 0.75 }}>{tool}</span>
            ))}
          </div>
        ) : null}
      </div>
    </Anchor>
  );
}

function ProjectGrid({ section, theme, projects, device, interactive }: { section: Section; theme: Theme; projects: ProjectRecord[]; device: Device; interactive: boolean }) {
  const source = propString(section, 'source', 'pinned');
  const category = propString(section, 'category');
  const limit = propNumber(section, 'limit', 6);
  const [filter, setFilter] = useState('');
  const filtered = useMemo(() => {
    let items = projects.filter((project) => !project.hidden);
    if (source === 'pinned') items = items.filter((project) => project.pinned);
    if (source === 'category' && category) items = items.filter((project) => project.category === category);
    if (filter) items = items.filter((project) => project.category === filter);
    return items.slice(0, limit);
  }, [projects, source, category, filter, limit]);
  const categories = Array.from(new Set(filtered.map((project) => project.category)));
  const columns = columnsFor(section, device);

  return (
    <div>
      {sectionHeading(propString(section, 'title'), propString(section, 'subtitle'))}
      {propBool(section, 'showFilters') && categories.length > 1 ? (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
          {['', ...categories].map((item) => (
            <button
              key={item || 'all'}
              type="button"
              onClick={() => setFilter(item)}
              style={{ padding: '7px 13px', borderRadius: 999, fontSize: 12, border: `1px solid ${filter === item ? theme.primary : 'rgba(255,255,255,.12)'}`, background: filter === item ? theme.primary : 'transparent', color: filter === item ? '#fff' : 'inherit' }}
            >
              {item || 'Все'}
            </button>
          ))}
        </div>
      ) : null}
      {filtered.length ? (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: 24 }}>
          {filtered.map((project) => <ProjectCard key={project.id} project={project} interactive={interactive} />)}
        </div>
      ) : (
        <div style={{ padding: 48, borderRadius: 20, border: '1px dashed rgba(255,255,255,.14)', textAlign: 'center', opacity: 0.6 }}>
          Добавьте проекты в кабинете — они появятся здесь автоматически.
        </div>
      )}
    </div>
  );
}

function AudioPlayer({ section, theme, interactive }: { section: Section; theme: Theme; interactive: boolean }) {
  const src = mediaUrl(propString(section, 'src'));
  const links = propArray<{ label: string; url: string }>(section, 'links');
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: 32, alignItems: 'center' }}>
      <SmartImage src={propString(section, 'cover')} alt={propString(section, 'title', 'Обложка')} style={{ width: 180, height: 180, borderRadius: 18, objectFit: 'cover' }} />
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, letterSpacing: '.12em', textTransform: 'uppercase', opacity: 0.6 }}>
          <Music2 size={14} /> {propString(section, 'artist')}
        </div>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 30, margin: '10px 0', letterSpacing: '-0.03em' }}>{propString(section, 'title')}</h2>
        <p style={{ fontSize: 14, opacity: 0.65, lineHeight: 1.6, margin: '0 0 18px' }}>{propString(section, 'description')}</p>
        {src && interactive ? (
          <audio controls src={src} style={{ width: '100%', height: 42 }} />
        ) : (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '10px 16px', borderRadius: 12, background: theme.primary, color: '#fff', fontWeight: 600, fontSize: 13 }}>
            <Play size={15} /> Слушать
          </div>
        )}
        {links.length ? (
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 16 }}>
            {links.map((link) => (
              <Anchor key={link.url} href={link.url} interactive={interactive} style={{ fontSize: 12, opacity: 0.7, textDecoration: 'underline' }}>{link.label}</Anchor>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ItemsBlock({ section, theme, kind }: { section: Section; theme: Theme; kind: 'services' | 'testimonials' }) {
  const items = propArray<{ label: string; url: string }>(section, 'items');
  return (
    <div>
      {sectionHeading(propString(section, 'title'))}
      {kind === 'testimonials' && propString(section, 'body') ? (
        <blockquote style={{ fontSize: 20, lineHeight: 1.6, maxWidth: 760, margin: '0 0 28px', fontFamily: 'var(--font-heading)' }}>“{propString(section, 'body')}”</blockquote>
      ) : null}
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(columnsFor(section, 'desktop'), 3)}, minmax(0,1fr))`, gap: 20 }}>
        {items.map((item, index) => (
          <div key={`${item.label}-${index}`} style={{ padding: 24, borderRadius: 18, background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.09)' }}>
            <div style={{ width: 28, height: 3, borderRadius: 99, background: theme.primary, marginBottom: 18 }} />
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{item.label}</h3>
            <p style={{ margin: '8px 0 0', fontSize: 13, lineHeight: 1.6, opacity: 0.62 }}>{item.url}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function SectionBody({ section, theme, device, projects, interactive }: { section: Section; theme: Theme; device: Device; projects: ProjectRecord[]; interactive: boolean }) {
  switch (section.type) {
    case 'hero':
      return <Hero section={section} theme={theme} device={device} interactive={interactive} />;
    case 'richText':
      return (
        <div style={{ maxWidth: propNumber(section, 'maxWidth', 860), margin: '0 auto' }}>
          {propString(section, 'eyebrow') ? <div style={{ fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', opacity: 0.55, marginBottom: 16 }}>{propString(section, 'eyebrow')}</div> : null}
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: device === 'mobile' ? 30 : 42, lineHeight: 1.15, letterSpacing: '-0.04em', margin: '0 0 20px' }}>{propString(section, 'title')}</h2>
          <p style={{ fontSize: 16, lineHeight: 1.8, opacity: 0.7, whiteSpace: 'pre-line', margin: 0 }}>{propString(section, 'body')}</p>
        </div>
      );
    case 'image':
      return (
        <figure style={{ margin: 0 }}>
          <SmartImage src={propString(section, 'src')} alt={propString(section, 'alt', 'Изображение')} style={{ width: '100%', maxHeight: 620, objectFit: propString(section, 'fit', 'cover') as 'cover', borderRadius: 'inherit' }} />
          {propString(section, 'caption') ? <figcaption style={{ marginTop: 12, fontSize: 12, opacity: 0.5 }}>{propString(section, 'caption')}</figcaption> : null}
        </figure>
      );
    case 'projectGrid':
      return <ProjectGrid section={section} theme={theme} projects={projects} device={device} interactive={interactive} />;
    case 'projectShowcase': {
      const id = propString(section, 'projectId');
      const project = projects.find((item) => item.id === id) ?? projects.find((item) => item.pinned) ?? projects[0];
      const image = propString(section, 'image') || project?.cover || '';
      const title = propString(section, 'title') || project?.title || '';
      const description = propString(section, 'description') || project?.description || '';
      const href = propString(section, 'href') || project?.links[0]?.url || '';
      return (
        <div style={{ display: 'grid', gridTemplateColumns: device === 'mobile' ? '1fr' : '1fr 1fr', gap: 40, alignItems: 'center' }}>
          <SmartImage src={image} alt={title} style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', borderRadius: 22 }} />
          <div>
            <span style={{ fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', opacity: 0.55 }}>{propString(section, 'metaLabel')}</span>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: device === 'mobile' ? 30 : 44, letterSpacing: '-0.04em', lineHeight: 1.1, margin: '14px 0 18px' }}>{title}</h2>
            <p style={{ fontSize: 15, lineHeight: 1.7, opacity: 0.7 }}>{description}</p>
            {href ? <Anchor href={href} interactive={interactive} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 24, padding: '12px 18px', borderRadius: 12, background: theme.primary, color: '#fff', fontWeight: 700, fontSize: 13 }}>Открыть проект <ArrowUpRight size={15} /></Anchor> : null}
          </div>
        </div>
      );
    }
    case 'audioPlayer':
      return <AudioPlayer section={section} theme={theme} interactive={interactive} />;
    case 'gallery': {
      const images = propArray<string>(section, 'images');
      const [active, setActive] = useState<string | null>(null);
      return (
        <div>
          {sectionHeading(propString(section, 'title'))}
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${columnsFor(section, device)}, minmax(0,1fr))`, gap: propNumber(section, 'gap', 16) }}>
            {images.map((image, index) => (
              <button key={`${image}-${index}`} type="button" onClick={() => setActive(image)} style={{ padding: 0, border: 0, background: 'none', borderRadius: 16, overflow: 'hidden' }}>
                <SmartImage src={image} alt={`Изображение ${index + 1}`} style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', display: 'block', transition: 'transform .3s ease' }} />
              </button>
            ))}
          </div>
          {active && interactive ? (
            <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/90 p-6" onClick={() => setActive(null)}>
              <button className="absolute right-6 top-6 text-white/70" onClick={() => setActive(null)} aria-label="Закрыть">✕</button>
              <img src={mediaUrl(active)} alt="Просмотр" className="max-h-full max-w-full rounded-xl object-contain" />
            </div>
          ) : null}
          {!images.length ? <div style={{ opacity: 0.5, fontSize: 13 }}>Добавьте изображения в настройках галереи.</div> : null}
        </div>
      );
    }
    case 'skills':
      return (
        <div>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, margin: '0 0 24px', letterSpacing: '-0.03em' }}>{propString(section, 'title')}</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: propNumber(section, 'gap', 12) }}>
            {propArray<string>(section, 'items').map((item) => (
              <span key={item} style={{ padding: '10px 16px', borderRadius: 999, border: '1px solid rgba(255,255,255,.12)', background: 'rgba(255,255,255,.04)', fontSize: 13 }}>
                {item}
              </span>
            ))}
          </div>
        </div>
      );
    case 'stats': {
      const items = propArray<{ label: string; url: string; value?: string }>(section, 'items');
      return (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${columnsFor(section, device)}, minmax(0,1fr))`, gap: propNumber(section, 'gap', 20) }}>
          {items.map((item, index) => (
            <div key={index} style={{ padding: 24, borderRadius: 18, background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.08)' }}>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: device === 'mobile' ? 34 : 48, fontWeight: 800, letterSpacing: '-0.05em', color: theme.accent }}>{item.value ?? item.url}</div>
              <div style={{ marginTop: 8, fontSize: 12, opacity: 0.6, textTransform: 'uppercase', letterSpacing: '.08em' }}>{item.label}</div>
            </div>
          ))}
        </div>
      );
    }
    case 'services':
      return <ItemsBlock section={section} theme={theme} kind="services" />;
    case 'testimonials':
      return <ItemsBlock section={section} theme={theme} kind="testimonials" />;
    case 'contact': {
      const links = propArray<{ label: string; url: string }>(section, 'links');
      return (
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: device === 'mobile' ? 32 : 46, letterSpacing: '-0.04em', margin: '0 0 16px' }}>{propString(section, 'title')}</h2>
          <p style={{ opacity: 0.68, lineHeight: 1.7, margin: '0 0 28px' }}>{propString(section, 'body')}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
            {propString(section, 'email') ? <Anchor href={`mailto:${propString(section, 'email')}`} interactive={interactive} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 18px', borderRadius: 12, background: theme.primary, color: '#fff', fontWeight: 600, fontSize: 14 }}><Mail size={16} /> {propString(section, 'email')}</Anchor> : null}
            {propString(section, 'phone') ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 18px', borderRadius: 12, border: '1px solid rgba(255,255,255,.16)', fontSize: 14 }}><Phone size={16} /> {propString(section, 'phone')}</span> : null}
            {links.map((link) => <Anchor key={link.url} href={link.url} interactive={interactive} style={{ padding: '12px 18px', borderRadius: 12, border: '1px solid rgba(255,255,255,.16)', fontSize: 14 }}>{link.label}</Anchor>)}
          </div>
        </div>
      );
    }
    case 'cta':
      return (
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: device === 'mobile' ? 32 : 48, lineHeight: 1.1, letterSpacing: '-0.045em', margin: '0 0 14px' }}>{propString(section, 'title')}</h2>
          <p style={{ opacity: 0.72, margin: '0 0 28px' }}>{propString(section, 'subtitle')}</p>
          <Anchor href={propString(section, 'href')} interactive={interactive} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '14px 24px', borderRadius: 12, background: theme.primary, color: '#fff', fontWeight: 700, fontSize: 14 }}>
            {propString(section, 'label')} <ArrowRight size={16} />
          </Anchor>
        </div>
      );
    case 'spacer':
      return null;
    case 'divider':
      return <div style={{ height: 1, width: '100%', background: 'rgba(255,255,255,.16)' }} />;
    default:
      return null;
  }
}

export function SectionRenderer({ section, theme, device = 'desktop', projects = [], interactive = true, selectedId, onSelect }: Omit<RendererProps, 'document'> & { section: Section }) {
  const style = resolveStyle(section, device, theme);
  const animationClass = style.animation === 'float' ? 'pf-anim-float' : style.animation === 'rise' ? 'pf-anim-rise' : style.animation === 'fade' ? 'pf-anim-fade' : '';
  const selected = selectedId === section.id;
  return (
    <section
      id={section.id}
      data-section-id={section.id}
      onClick={(event) => {
        if (onSelect) {
          event.stopPropagation();
          onSelect(section.id);
        }
      }}
      className={`pf-render-section ${animationClass} ${selected ? 'pf-section-selected' : ''}`}
      style={{ ...style, width: '100%', display: section.type === 'spacer' ? 'block' : 'flex', alignItems: 'center', justifyContent: 'center', cursor: onSelect ? 'pointer' : undefined }}
    >
      <div style={{ width: '100%' }}>
        <SectionBody section={section} theme={theme} device={device} projects={projects} interactive={interactive} />
      </div>
    </section>
  );
}

export function DocumentRenderer({ document, theme, device = 'desktop', projects = [], interactive = true, selectedId, onSelect }: RendererProps) {
  return (
    <div style={themeVars(theme)} className={interactive ? '' : 'pf-render-a'}>
      {document.sections.filter((section) => !section.hidden).map((section) => (
        <SectionRenderer
          key={section.id}
          section={section}
          theme={theme}
          device={device}
          projects={projects}
          interactive={interactive}
          selectedId={selectedId}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
