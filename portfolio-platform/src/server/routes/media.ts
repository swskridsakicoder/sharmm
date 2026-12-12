import { randomUUID } from 'node:crypto';
import { createReadStream, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Router } from 'express';
import { currentUser, requireAuth } from '../auth';
import { assetFromRow, db, nowIso } from '../db';
import { assert, fail } from '../lib/errors';
import { mediaUploadSchema } from '@/shared/validation';

export const mediaRouter = Router();

const uploadDir = resolve(process.env.DATA_DIR ?? '.data', 'uploads');
mkdirSync(uploadDir, { recursive: true });

const ALLOWED: Record<string, { ext: string; max: number }> = {
  'image/jpeg': { ext: 'jpg', max: 15 * 1024 * 1024 },
  'image/png': { ext: 'png', max: 15 * 1024 * 1024 },
  'image/webp': { ext: 'webp', max: 15 * 1024 * 1024 },
  'image/avif': { ext: 'avif', max: 15 * 1024 * 1024 },
  'image/gif': { ext: 'gif', max: 20 * 1024 * 1024 },
  'audio/mpeg': { ext: 'mp3', max: 60 * 1024 * 1024 },
  'audio/mp4': { ext: 'm4a', max: 60 * 1024 * 1024 },
  'audio/x-m4a': { ext: 'm4a', max: 60 * 1024 * 1024 },
  'audio/wav': { ext: 'wav', max: 60 * 1024 * 1024 },
  'audio/ogg': { ext: 'ogg', max: 60 * 1024 * 1024 },
  'audio/webm': { ext: 'webm', max: 60 * 1024 * 1024 },
  'audio/flac': { ext: 'flac', max: 60 * 1024 * 1024 },
  'video/mp4': { ext: 'mp4', max: 120 * 1024 * 1024 },
  'video/webm': { ext: 'webm', max: 120 * 1024 * 1024 },
};

function normalizeMime(mime: string): string {
  const normalized = mime.toLowerCase().split(';')[0].trim();
  if (normalized === 'audio/x-m4a' || normalized === 'audio/m4a') return 'audio/mp4';
  return normalized;
}

mediaRouter.post('/upload', requireAuth, (req, res) => {
  const user = currentUser(req);
  const input = mediaUploadSchema.parse(req.body);
  const mime = normalizeMime(input.mime);
  const rule = ALLOWED[mime];
  if (!rule) fail(415, 'Неподдерживаемый тип файла');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(input.data.replace(/\s/g, ''))) fail(400, 'Некорректные данные файла');
  const buffer = Buffer.from(input.data.replace(/\s/g, ''), 'base64');
  if (!buffer.length) fail(400, 'Пустой файл');
  if (buffer.length > rule.max) fail(413, 'Файл слишком большой');

  const id = randomUUID();
  const filename = `${id}.${rule.ext}`;
  const path = resolve(uploadDir, filename);
  writeFileSync(path, buffer);
  db.prepare(
    'INSERT INTO assets (id, user_id, filename, mime, size, path, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(id, user.id, filename, mime, buffer.length, path, nowIso());

  res.status(201).json({
    asset: assetFromRow(db.prepare('SELECT * FROM assets WHERE id = ?').get(id) as Record<string, unknown>),
    url: `/api/media/${id}`,
  });
});

mediaRouter.get('/:id', (req, res) => {
  const id = String(req.params.id);
  if (!/^[a-f0-9-]{36}$/i.test(id)) fail(400, 'Некорректный идентификатор файла');
  const row = db.prepare('SELECT * FROM assets WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  assert(row, 404, 'Файл не найден');

  const path = String(row.path);
  const size = statSync(path).size;
  const mime = String(row.mime);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('Content-Type', mime);
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const range = req.headers.range;
  const match = range ? /bytes=(\d*)-(\d*)/.exec(range) : null;
  if (match) {
    const start = match[1] ? Number(match[1]) : 0;
    const end = match[2] ? Number(match[2]) : size - 1;
    if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || end < start || start >= size) {
      res.setHeader('Content-Range', `bytes */${size}`);
      res.status(416).end();
      return;
    }
    const safeEnd = Math.min(end, size - 1);
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${safeEnd}/${size}`);
    res.setHeader('Content-Length', safeEnd - start + 1);
    createReadStream(path, { start, end: safeEnd }).pipe(res);
    return;
  }

  res.setHeader('Content-Length', size);
  createReadStream(path).pipe(res);
});

mediaRouter.delete('/:id', requireAuth, (req, res) => {
  const user = currentUser(req);
  const id = String(req.params.id);
  const row = db.prepare('SELECT * FROM assets WHERE id = ? AND user_id = ?').get(id, user.id);
  assert(row, 404, 'Файл не найден');
  db.prepare('DELETE FROM assets WHERE id = ?').run(id);
  res.json({ ok: true });
});
