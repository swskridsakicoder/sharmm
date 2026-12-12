import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { currentUser, requireAuth } from '../auth';
import { db, nowIso, templateFromRow } from '../db';
import { assert } from '../lib/errors';
import { slugify, uniqueSlug } from '../lib/slug';
import { templateSaveSchema } from '@/shared/validation';

export const templatesRouter = Router();

templatesRouter.get('/', (req, res) => {
  const userId = req.user?.id ?? '';
  const rows = db
    .prepare(
      `SELECT * FROM templates
       WHERE is_public = 1 OR user_id = ?
       ORDER BY (user_id IS NOT NULL) DESC, created_at ASC`,
    )
    .all(userId) as Record<string, unknown>[];
  res.json({ templates: rows.map(templateFromRow) });
});

templatesRouter.get('/:slug', (req, res) => {
  const row = db.prepare('SELECT * FROM templates WHERE slug = ?').get(req.params.slug) as Record<string, unknown> | undefined;
  assert(row && (Number(row.is_public) === 1 || row.user_id === req.user?.id), 404, 'Шаблон не найден');
  res.json({ template: templateFromRow(row) });
});

templatesRouter.post('/', requireAuth, (req, res) => {
  const user = currentUser(req);
  const input = templateSaveSchema.parse(req.body);
  const id = randomUUID();
  const timestamp = nowIso();
  const slug = uniqueSlug(`${slugify(input.name, 'template')}-${Math.random().toString(36).slice(2, 6)}`, (value) =>
    Boolean(db.prepare('SELECT id FROM templates WHERE slug = ?').get(value)),
  );
  db.prepare(
    `INSERT INTO templates (id, user_id, slug, name, category, description, preview, theme, document, is_public, created_at)
     VALUES (?, ?, ?, ?, ?, ?, '', ?, ?, 0, ?)`,
  ).run(id, user.id, slug, input.name, input.category, input.description, JSON.stringify(input.theme), JSON.stringify(input.document), timestamp);
  res.status(201).json({ template: templateFromRow(db.prepare('SELECT * FROM templates WHERE id = ?').get(id) as Record<string, unknown>) });
});

templatesRouter.delete('/:id', requireAuth, (req, res) => {
  const user = currentUser(req);
  const id = String(req.params.id);
  const row = db.prepare('SELECT * FROM templates WHERE id = ? AND user_id = ?').get(id, user.id);
  assert(row, 404, 'Шаблон не найден');
  db.prepare('DELETE FROM templates WHERE id = ?').run(id);
  res.json({ ok: true });
});
