import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { currentUser, requireAuth } from '../auth';
import { db, nowIso, projectFromRow } from '../db';
import { assert } from '../lib/errors';
import { slugify, uniqueSlug } from '../lib/slug';
import { projectSchema } from '@/shared/validation';

export const projectsRouter = Router();
projectsRouter.use(requireAuth);

function ownedProject(id: string, userId: string): Record<string, unknown> {
  const row = db.prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?').get(id, userId) as Record<string, unknown> | undefined;
  assert(row, 404, 'Проект не найден');
  return row;
}

function validatePortfolio(portfolioId: string | null | undefined, userId: string): void {
  if (!portfolioId) return;
  const row = db.prepare('SELECT id FROM portfolios WHERE id = ? AND user_id = ?').get(portfolioId, userId);
  assert(row, 404, 'Портфолио не найдено');
}

projectsRouter.get('/', (req, res) => {
  const user = currentUser(req);
  const portfolioId = typeof req.query.portfolioId === 'string' ? req.query.portfolioId : '';
  const kind = typeof req.query.kind === 'string' ? req.query.kind : '';
  const clauses = ['user_id = ?'];
  const values: unknown[] = [user.id];
  if (portfolioId) (clauses.push('portfolio_id = ?'), values.push(portfolioId));
  if (kind) (clauses.push('kind = ?'), values.push(kind));
  const rows = db
    .prepare(`SELECT * FROM projects WHERE ${clauses.join(' AND ')} ORDER BY pinned DESC, updated_at DESC`)
    .all(...values) as Record<string, unknown>[];
  res.json({ projects: rows.map(projectFromRow) });
});

projectsRouter.get('/:id', (req, res) => {
  const user = currentUser(req);
  res.json({ project: projectFromRow(ownedProject(req.params.id, user.id)) });
});

projectsRouter.post('/', (req, res) => {
  const user = currentUser(req);
  const input = projectSchema.parse(req.body);
  validatePortfolio(input.portfolioId ?? null, user.id);
  const timestamp = nowIso();
  const id = randomUUID();
  const slug = uniqueSlug(slugify(input.title, 'project'), (value) =>
    Boolean(db.prepare('SELECT id FROM projects WHERE user_id = ? AND slug = ?').get(user.id, value)),
  );
  db.prepare(
    `INSERT INTO projects (id, user_id, portfolio_id, title, slug, kind, category, description, cover, gallery, tools, links, meta, pinned, hidden, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    user.id,
    input.portfolioId ?? null,
    input.title,
    slug,
    input.kind,
    input.category,
    input.description,
    input.cover,
    JSON.stringify(input.gallery),
    JSON.stringify(input.tools),
    JSON.stringify(input.links),
    JSON.stringify(input.meta),
    input.pinned ? 1 : 0,
    input.hidden ? 1 : 0,
    timestamp,
    timestamp,
  );
  res.status(201).json({ project: projectFromRow(ownedProject(id, user.id)) });
});

projectsRouter.patch('/:id', (req, res) => {
  const user = currentUser(req);
  const row = ownedProject(req.params.id, user.id);
  const input = projectSchema.partial().parse(req.body);
  if (input.portfolioId !== undefined) validatePortfolio(input.portfolioId, user.id);

  const sets: string[] = [];
  const values: unknown[] = [];
  const fields: Record<string, string> = {
    title: 'title',
    kind: 'kind',
    category: 'category',
    description: 'description',
    cover: 'cover',
    portfolioId: 'portfolio_id',
  };
  for (const [key, column] of Object.entries(fields)) {
    const value = input[key as keyof typeof input];
    if (value !== undefined) (sets.push(`${column} = ?`), values.push(value));
  }
  for (const key of ['gallery', 'tools', 'links', 'meta'] as const) {
    if (input[key] !== undefined) (sets.push(`${key} = ?`), values.push(JSON.stringify(input[key])));
  }
  if (input.pinned !== undefined) (sets.push('pinned = ?'), values.push(input.pinned ? 1 : 0));
  if (input.hidden !== undefined) (sets.push('hidden = ?'), values.push(input.hidden ? 1 : 0));
  sets.push('updated_at = ?');
  values.push(nowIso(), row.id);
  db.prepare(`UPDATE projects SET ${sets.join(', ')} WHERE id = ?`).run(...values);
  res.json({ project: projectFromRow(ownedProject(String(row.id), user.id)) });
});

projectsRouter.delete('/:id', (req, res) => {
  const user = currentUser(req);
  const row = ownedProject(req.params.id, user.id);
  db.prepare('DELETE FROM projects WHERE id = ?').run(row.id);
  res.json({ ok: true });
});
