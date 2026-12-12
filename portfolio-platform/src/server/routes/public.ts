import { Router } from 'express';
import { db, portfolioFromRow, projectFromRow } from '../db';
import { fail } from '../lib/errors';
import { pagesFor } from './portfolios';

export const publicRouter = Router();

publicRouter.get('/slug-check', (req, res) => {
  const slug = typeof req.query.slug === 'string' ? req.query.slug : '';
  const exists = Boolean(db.prepare('SELECT id FROM portfolios WHERE slug = ?').get(slug));
  res.json({ available: !exists });
});

publicRouter.get('/:slug', (req, res) => {
  const row = db
    .prepare("SELECT * FROM portfolios WHERE slug = ? AND status = 'published'")
    .get(req.params.slug) as Record<string, unknown> | undefined;
  if (!row) fail(404, 'Портфолио не найдено или не опубликовано');

  const pages = pagesFor(String(row.id));
  const projects = (
    db
      .prepare('SELECT * FROM projects WHERE user_id = ? AND hidden = 0 ORDER BY pinned DESC, updated_at DESC')
      .all(row.user_id) as Record<string, unknown>[]
  ).map(projectFromRow);

  res.json({
    portfolio: portfolioFromRow(row, pages),
    pages,
    projects,
  });
});
