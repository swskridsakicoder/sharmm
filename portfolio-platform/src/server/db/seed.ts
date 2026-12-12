import { randomUUID } from 'node:crypto';
import { db, nowIso } from './index';
import { hashPassword } from '../auth';
import { getTemplate, pagesFromTemplate, TEMPLATES } from '@/shared/templates';
import type { ProjectKind } from '@/shared/types';

interface SeedProject {
  title: string;
  kind: ProjectKind;
  category: string;
  description: string;
  tools: string[];
  links: { label: string; url: string }[];
  meta: Record<string, unknown>;
  pinned?: boolean;
  portfolioIndex?: number;
}

const SEED_PROJECTS: SeedProject[] = [
  {
    title: 'Рейбрендинг студии «Форма»',
    kind: 'visual',
    category: 'Дизайн',
    description: 'Полная смена визуального языка: логотип, типографика, носители и гайдлайн на 64 страницы.',
    tools: ['Figma', 'Illustrator', 'Branding'],
    links: [{ label: 'Кейс', url: 'https://example.com/forma' }],
    meta: { role: 'Арт-директор', year: '2025' },
    pinned: true,
    portfolioIndex: 0,
  },
  {
    title: 'Платформа для аренды Raum',
    kind: 'web',
    category: 'Веб-приложения',
    description: 'Сервис аренды пространств с картой, календарём и онлайн-оплатой. Проектирование и разработка за 14 недель.',
    tools: ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
    links: [{ label: 'Сайт', url: 'https://example.com/raum' }],
    meta: { role: 'Lead developer', stack: 'React, Node.js, PostgreSQL', year: '2025' },
    pinned: true,
    portfolioIndex: 0,
  },
  {
    title: 'Кампания «Город в движении»',
    kind: 'visual',
    category: 'Видео',
    description: 'Серия роликов и цифровая кампания для городского фестиваля. Более 2 млн просмотров.',
    tools: ['After Effects', 'Premiere Pro', 'Cinema 4D'],
    links: [{ label: 'Видео', url: 'https://example.com/city' }],
    meta: { role: 'Режиссёр монтажа', year: '2024' },
    pinned: true,
    portfolioIndex: 0,
  },
  {
    title: 'Интернет-магазин Kasa',
    kind: 'web',
    category: 'Интернет-магазины',
    description: 'Магазин мебели с 3D-конфигуратором и быстрым каталогом. Конверсия выросла на 38%.',
    tools: ['Next.js', 'Stripe', 'Sanity'],
    links: [{ label: 'Магазин', url: 'https://example.com/kasa' }],
    meta: { role: 'Дизайн и разработка', stack: 'Next.js, Stripe, Sanity', year: '2024' },
    portfolioIndex: 0,
  },
  {
    title: 'Ночной город',
    kind: 'music',
    category: 'Композиции',
    description: 'Электронная композиция о движении и тишине. Полевые записи METRO и аналоговый синтезатор.',
    tools: ['Ableton Live', 'Field recording', 'Minimoog'],
    links: [
      { label: 'Bandcamp', url: 'https://bandcamp.com' },
      { label: 'SoundCloud', url: 'https://soundcloud.com' },
    ],
    meta: { track: 'Ночной город', artist: 'Северный шум', duration: '4:12', year: '2026' },
    pinned: true,
    portfolioIndex: 1,
  },
  {
    title: 'Тихий океан',
    kind: 'music',
    category: 'Альбомы',
    description: 'Альбом из семи эмбиент-композиций, записанных на побережье.',
    tools: ['Ableton Live', 'Reaper'],
    links: [{ label: 'Apple Music', url: 'https://music.apple.com' }],
    meta: { track: 'Тихий океан', artist: 'Северный шум', duration: '38:40', year: '2025' },
    pinned: true,
    portfolioIndex: 1,
  },
  {
    title: 'Подкаст «Сигнал»',
    kind: 'music',
    category: 'Подкасты',
    description: 'Разговоры о звуке, технологиях и городах. 42 выпуска.',
    tools: ['Reaper', 'Zoom'],
    links: [{ label: 'Подкаст', url: 'https://example.com/signal' }],
    meta: { track: 'Сигнал', artist: 'Северный шум', year: '2025' },
    portfolioIndex: 1,
  },
  {
    title: 'Мобильное приложение Fokus',
    kind: 'web',
    category: 'Интерфейсы',
    description: 'Дизайн-система и интерфейс приложения для фокуса и управления вниманием.',
    tools: ['Figma', 'React Native', 'Framer Motion'],
    links: [{ label: 'Дриббл', url: 'https://dribbble.com' }],
    meta: { role: 'Product designer', stack: 'Figma, React Native', year: '2025' },
    pinned: true,
    portfolioIndex: 2,
  },
];

export function seedDatabase(): void {
  const existingTemplates = db.prepare('SELECT COUNT(*) AS count FROM templates').get() as { count: number };
  if (existingTemplates.count === 0) {
    const timestamp = nowIso();
    const insert = db.prepare(
      `INSERT INTO templates (id, user_id, slug, name, category, description, preview, theme, document, is_public, created_at)
       VALUES (?, NULL, ?, ?, ?, ?, '', ?, ?, 1, ?)`,
    );
    for (const template of TEMPLATES) {
      insert.run(
        randomUUID(),
        template.slug,
        template.name,
        template.category,
        template.description,
        JSON.stringify(template.theme),
        JSON.stringify(template.document),
        timestamp,
      );
    }
  }

  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get('demo@portfolio.studio') as { id: string } | undefined;
  if (existingUser) return;

  const timestamp = nowIso();
  const userId = randomUUID();
  db.prepare(
    `INSERT INTO users (id, email, display_name, password_hash, bio, avatar, created_at)
     VALUES (?, ?, ?, ?, ?, '', ?)`,
  ).run(
    userId,
    'demo@portfolio.studio',
    'Алексей Северов',
    hashPassword('demo1234'),
    'Арт-директор и разработчик. Создаю цифровые продукты с характером.',
    timestamp,
  );

  const portfolioSpecs = [
    { template: 'atlas-studio', title: 'Северов — проекты', slug: 'severov-studio', status: 'published', description: 'Брендинг, цифровые продукты и кампании для компаний, которым есть что сказать.' },
    { template: 'sonar-audio', title: 'Северный шум', slug: 'severny-shum', status: 'published', description: 'Электроника, полевые записи и звук больших городов.' },
    { template: 'mira-design', title: 'Продуктовый дизайн', slug: 'fokus-design', status: 'draft', description: 'Интерфейсы и дизайн-системы для цифровых продуктов.' },
  ];

  const portfolioIds: string[] = [];
  portfolioSpecs.forEach((spec, index) => {
    const template = getTemplate(spec.template);
    if (!template) return;
    const id = randomUUID();
    portfolioIds[index] = id;
    db.prepare(
      `INSERT INTO portfolios (id, user_id, title, slug, description, cover, theme, status, custom_domain, published_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, '', ?, ?, NULL, ?, ?, ?)`,
    ).run(
      id,
      userId,
      spec.title,
      spec.slug,
      spec.description,
      JSON.stringify(template.theme),
      spec.status,
      spec.status === 'published' ? timestamp : null,
      timestamp,
      timestamp,
    );

    pagesFromTemplate(template).forEach((page, position) => {
      const seo = page.isHome ? { ...(page.seo ?? {}), title: spec.title, description: spec.description } : page.seo ?? {};
      db.prepare(
        `INSERT INTO pages (id, portfolio_id, title, slug, is_home, show_in_nav, seo, document, position, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        randomUUID(),
        id,
        page.title,
        page.slug,
        page.isHome ? 1 : 0,
        page.showInNav ? 1 : 0,
        JSON.stringify(seo),
        JSON.stringify(page.document),
        position,
        timestamp,
        timestamp,
      );
    });
  });

  for (const project of SEED_PROJECTS) {
    const id = randomUUID();
    const portfolioId = project.portfolioIndex !== undefined ? portfolioIds[project.portfolioIndex] ?? null : null;
    const slug = project.title
      .toLowerCase()
      .replace(/[^a-z0-9а-яё]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50);
    db.prepare(
      `INSERT INTO projects (id, user_id, portfolio_id, title, slug, kind, category, description, cover, gallery, tools, links, meta, pinned, hidden, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', '[]', ?, ?, ?, ?, 0, ?, ?)`,
    ).run(
      id,
      userId,
      portfolioId,
      project.title,
      slug || randomUUID().slice(0, 8),
      project.kind,
      project.category,
      project.description,
      JSON.stringify(project.tools),
      JSON.stringify(project.links),
      JSON.stringify(project.meta),
      project.pinned ? 1 : 0,
      timestamp,
      timestamp,
    );
  }
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('src/server/db/seed.ts')) {
  seedDatabase();
  console.log('Seed complete');
}
