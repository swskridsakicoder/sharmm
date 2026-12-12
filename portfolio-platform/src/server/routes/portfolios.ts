import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { currentUser, requireAuth } from '../auth';
import { db, nowIso, pageFromRow, portfolioFromRow, projectFromRow, templateFromRow } from '../db';
import { assert, fail } from '../lib/errors';
import { slugify, uniqueSlug } from '../lib/slug';
import { blankPages, duplicateDocument, getTemplate, pagesFromTemplate } from '@/shared/templates';
import { createSection, DEFAULT_THEME } from '@/shared/registry';
import type { PageRecord, PortfolioRecord, Theme } from '@/shared/types';
import {
  pageCreateSchema,
  pageUpdateSchema,
  portfolioCreateSchema,
  portfolioUpdateSchema,
  themeSchema,
} from '@/shared/validation';

export const portfoliosRouter = Router();
portfoliosRouter.use(requireAuth);

export function pagesFor(portfolioId: string): PageRecord[] {
  const rows = db
    .prepare('SELECT * FROM pages WHERE portfolio_id = ? ORDER BY position ASC, created_at ASC')
    .all(portfolioId) as Record<string, unknown>[];
  return rows.map(pageFromRow);
}

function ownedPortfolio(id: string, userId: string): Record<string, unknown> {
  const row = db.prepare('SELECT * FROM portfolios WHERE id = ? AND user_id = ?').get(id, userId) as
    | Record<string, unknown>
    | undefined;
  assert(row, 404, 'Портфолио не найдено');
  return row;
}

function ownedPage(pageId: string, userId: string): { page: Record<string, unknown>; portfolio: Record<string, unknown> } {
  const row = db
    .prepare(
      `SELECT p.*, pf.user_id AS owner_id FROM pages p
       JOIN portfolios pf ON pf.id = p.portfolio_id
       WHERE p.id = ?`,
    )
    .get(pageId) as Record<string, unknown> | undefined;
  assert(row && row.owner_id === userId, 404, 'Страница не найдена');
  return { page: row, portfolio: db.prepare('SELECT * FROM portfolios WHERE id = ?').get(row.portfolio_id) as Record<string, unknown> };
}

function touchPortfolio(id: string): void {
  db.prepare('UPDATE portfolios SET updated_at = ? WHERE id = ?').run(nowIso(), id);
}

portfoliosRouter.get('/', (req, res) => {
  const user = currentUser(req);
  const rows = db
    .prepare('SELECT * FROM portfolios WHERE user_id = ? ORDER BY updated_at DESC')
    .all(user.id) as Record<string, unknown>[];
  const items: PortfolioRecord[] = rows.map((row) => portfolioFromRow(row, pagesFor(String(row.id))));
  res.json({ portfolios: items });
});

portfoliosRouter.post('/', (req, res) => {
  const input = portfolioCreateSchema.parse(req.body);
  const user = currentUser(req);

  let theme: Theme = { ...DEFAULT_THEME };
  let generated = input.mode === 'blank' ? blankPages() : null;

  if (input.mode !== 'blank') {
    const builtIn = input.templateId ? getTemplate(input.templateId) : undefined;
    if (builtIn) {
      theme = builtIn.theme;
      generated = pagesFromTemplate(builtIn);
    } else if (input.templateId) {
      const row = db.prepare('SELECT * FROM templates WHERE id = ?').get(input.templateId) as Record<string, unknown> | undefined;
      if (row && (row.user_id === user.id || Number(row.is_public) === 1)) {
        const template = templateFromRow(row);
        theme = template.theme;
        generated = [
          {
            title: 'Главная',
            slug: 'home',
            isHome: true,
            showInNav: true,
            seo: { title: template.name, description: template.description },
            document: template.document,
          },
        ];
      }
    }
  }

  if (!generated) generated = blankPages();

  const baseSlug = slugify(input.title);
  const slug = uniqueSlug(baseSlug, (value) => Boolean(db.prepare('SELECT id FROM portfolios WHERE slug = ?').get(value)));
  const id = randomUUID();
  const timestamp = nowIso();
  db.prepare(
    `INSERT INTO portfolios (id, user_id, title, slug, description, cover, theme, status, custom_domain, published_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, '', ?, 'draft', NULL, NULL, ?, ?)`,
  ).run(id, user.id, input.title, slug, input.description, JSON.stringify(theme), timestamp, timestamp);

  generated.forEach((page, index) => {
    const seo = page.isHome ? { ...(page.seo ?? {}), title: input.title, description: input.description || (page.seo?.description ?? '') } : page.seo ?? {};
    db.prepare(
      `INSERT INTO pages (id, portfolio_id, title, slug, is_home, show_in_nav, seo, document, position, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      randomUUID(),
      id,
      page.title,
      uniqueSlug(page.slug, (value) => Boolean(db.prepare('SELECT id FROM pages WHERE portfolio_id = ? AND slug = ?').get(id, value))),
      page.isHome ? 1 : 0,
      page.showInNav ? 1 : 0,
      JSON.stringify(seo),
      JSON.stringify(page.document),
      index,
      timestamp,
      timestamp,
    );
  });

  const row = db.prepare('SELECT * FROM portfolios WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json({ portfolio: portfolioFromRow(row, pagesFor(id)) });
});

portfoliosRouter.get('/:id', (req, res) => {
  const user = currentUser(req);
  const row = ownedPortfolio(req.params.id, user.id);
  res.json({ portfolio: portfolioFromRow(row, pagesFor(String(row.id))) });
});

portfoliosRouter.patch('/:id', (req, res) => {
  const user = currentUser(req);
  const row = ownedPortfolio(req.params.id, user.id);
  const input = portfolioUpdateSchema.parse(req.body);
  const sets: string[] = [];
  const values: unknown[] = [];

  for (const key of ['title', 'description', 'cover', 'customDomain'] as const) {
    if (input[key] !== undefined) {
      const column = key === 'customDomain' ? 'custom_domain' : key;
      sets.push(`${column} = ?`);
      values.push(input[key]);
    }
  }
  if (input.slug !== undefined) {
    const taken = db.prepare('SELECT id FROM portfolios WHERE slug = ? AND id <> ?').get(input.slug, row.id);
    if (taken) fail(409, 'Этот адрес уже занят');
    sets.push('slug = ?');
    values.push(input.slug);
  }
  if (input.theme !== undefined) {
    sets.push('theme = ?');
    values.push(JSON.stringify(themeSchema.parse(input.theme)));
  }
  if (input.status !== undefined) {
    sets.push('status = ?', 'published_at = ?');
    values.push(input.status, input.status === 'published' ? (row.published_at ?? nowIso()) : null);
  }
  sets.push('updated_at = ?');
  values.push(nowIso(), row.id);
  db.prepare(`UPDATE portfolios SET ${sets.join(', ')} WHERE id = ?`).run(...values);

  const updated = db.prepare('SELECT * FROM portfolios WHERE id = ?').get(row.id) as Record<string, unknown>;
  res.json({ portfolio: portfolioFromRow(updated, pagesFor(String(row.id))) });
});

portfoliosRouter.delete('/:id', (req, res) => {
  const user = currentUser(req);
  const row = ownedPortfolio(req.params.id, user.id);
  db.prepare('DELETE FROM portfolios WHERE id = ?').run(row.id);
  res.json({ ok: true });
});

portfoliosRouter.post('/:id/duplicate', (req, res) => {
  const user = currentUser(req);
  const source = ownedPortfolio(req.params.id, user.id);
  const id = randomUUID();
  const timestamp = nowIso();
  const baseSlug = uniqueSlug(`${String(source.slug)}-copy`, (value) =>
    Boolean(db.prepare('SELECT id FROM portfolios WHERE slug = ?').get(value)),
  );
  db.prepare(
    `INSERT INTO portfolios (id, user_id, title, slug, description, cover, theme, status, custom_domain, published_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', NULL, NULL, ?, ?)`,
  ).run(
    id,
    user.id,
    `${String(source.title)} (копия)`,
    baseSlug,
    String(source.description ?? ''),
    String(source.cover ?? ''),
    String(source.theme),
    timestamp,
    timestamp,
  );

  for (const page of pagesFor(String(source.id))) {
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
      JSON.stringify(page.seo),
      JSON.stringify(duplicateDocument(page.document)),
      page.position,
      timestamp,
      timestamp,
    );
  }

  const sourceProjects = db.prepare('SELECT * FROM projects WHERE portfolio_id = ?').all(source.id) as Record<string, unknown>[];
  for (const project of sourceProjects) {
    const item = projectFromRow(project);
    db.prepare(
      `INSERT INTO projects (id, user_id, portfolio_id, title, slug, kind, category, description, cover, gallery, tools, links, meta, pinned, hidden, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      randomUUID(),
      user.id,
      id,
      item.title,
      uniqueSlug(item.slug, (value) => Boolean(db.prepare('SELECT id FROM projects WHERE user_id = ? AND slug = ?').get(user.id, value))),
      item.kind,
      item.category,
      item.description,
      item.cover,
      JSON.stringify(item.gallery),
      JSON.stringify(item.tools),
      JSON.stringify(item.links),
      JSON.stringify(item.meta),
      item.pinned ? 1 : 0,
      item.hidden ? 1 : 0,
      timestamp,
      timestamp,
    );
  }

  const row = db.prepare('SELECT * FROM portfolios WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json({ portfolio: portfolioFromRow(row, pagesFor(id)) });
});

portfoliosRouter.post('/:id/pages', (req, res) => {
  const user = currentUser(req);
  const portfolio = ownedPortfolio(req.params.id, user.id);
  const input = pageCreateSchema.parse(req.body);
  const existing = pagesFor(String(portfolio.id));
  const slug = uniqueSlug(input.slug, (value) => existing.some((page) => page.slug === value));
  const timestamp = nowIso();
  const id = randomUUID();
  const document = input.withSections
    ? {
        sections: [
          createSection('richText', {
            props: { eyebrow: 'НОВАЯ СТРАНИЦА', title: input.title, body: 'Замените этот текст содержанием страницы.' },
          }),
          createSection('projectGrid', {
            props: { title: 'Проекты', source: 'all', limit: 6 },
            style: { columns: 3 },
          }),
        ],
      }
    : { sections: [] };

  db.prepare(
    `INSERT INTO pages (id, portfolio_id, title, slug, is_home, show_in_nav, seo, document, position, created_at, updated_at)
     VALUES (?, ?, ?, ?, 0, 1, ?, ?, ?, ?, ?)`,
  ).run(id, portfolio.id, input.title, slug, JSON.stringify({}), JSON.stringify(document), existing.length, timestamp, timestamp);
  touchPortfolio(String(portfolio.id));
  res.status(201).json({ page: pageFromRow(db.prepare('SELECT * FROM pages WHERE id = ?').get(id) as Record<string, unknown>) });
});

portfoliosRouter.post('/:id/pages/reorder', (req, res) => {
  const user = currentUser(req);
  const portfolio = ownedPortfolio(req.params.id, user.id);
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter((value: unknown) => typeof value === 'string') : [];
  const existing = pagesFor(String(portfolio.id));
  ids.forEach((id: string, index: number) => {
    if (existing.some((page) => page.id === id)) {
      db.prepare('UPDATE pages SET position = ?, updated_at = ? WHERE id = ?').run(index, nowIso(), id);
    }
  });
  touchPortfolio(String(portfolio.id));
  res.json({ pages: pagesFor(String(portfolio.id)) });
});

portfoliosRouter.patch('/pages/:pageId', (req, res) => {
  const user = currentUser(req);
  const { page, portfolio } = ownedPage(req.params.pageId, user.id);
  const input = pageUpdateSchema.parse(req.body);
  const sets: string[] = [];
  const values: unknown[] = [];

  if (input.title !== undefined) (sets.push('title = ?'), values.push(input.title));
  if (input.slug !== undefined) {
    const taken = db.prepare('SELECT id FROM pages WHERE portfolio_id = ? AND slug = ? AND id <> ?').get(portfolio.id, input.slug, page.id);
    if (taken) fail(409, 'Такой адрес страницы уже есть');
    sets.push('slug = ?');
    values.push(input.slug);
  }
  if (input.showInNav !== undefined) (sets.push('show_in_nav = ?'), values.push(input.showInNav ? 1 : 0));
  if (input.seo !== undefined) (sets.push('seo = ?'), values.push(JSON.stringify(input.seo)));
  if (input.document !== undefined) (sets.push('document = ?'), values.push(JSON.stringify(input.document)));
  if (input.position !== undefined) (sets.push('position = ?'), values.push(input.position));
  if (input.isHome === true) {
    db.prepare('UPDATE pages SET is_home = 0 WHERE portfolio_id = ?').run(portfolio.id);
    sets.push('is_home = ?');
    values.push(1);
  }

  sets.push('updated_at = ?');
  values.push(nowIso(), page.id);
  db.prepare(`UPDATE pages SET ${sets.join(', ')} WHERE id = ?`).run(...values);
  touchPortfolio(String(portfolio.id));
  res.json({ page: pageFromRow(db.prepare('SELECT * FROM pages WHERE id = ?').get(page.id) as Record<string, unknown>) });
});

portfoliosRouter.delete('/pages/:pageId', (req, res) => {
  const user = currentUser(req);
  const { page, portfolio } = ownedPage(req.params.pageId, user.id);
  const existing = pagesFor(String(portfolio.id));
  if (existing.length <= 1) fail(400, 'В портфолио должна остаться хотя бы одна страница');
  db.prepare('DELETE FROM pages WHERE id = ?').run(page.id);
  if (Number(page.is_home) === 1) {
    const next = pagesFor(String(portfolio.id))[0];
    if (next) db.prepare('UPDATE pages SET is_home = 1 WHERE id = ?').run(next.id);
  }
  touchPortfolio(String(portfolio.id));
  res.json({ ok: true });
});
