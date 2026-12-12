import express, { type NextFunction, type Request, type Response } from 'express';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { ZodError } from 'zod';
import { attachUser } from './auth';
import { db, initDb } from './db';
import { seedDatabase } from './db/seed';
import { HttpError } from './lib/errors';
import { authRouter } from './routes/auth';
import { portfoliosRouter } from './routes/portfolios';
import { projectsRouter } from './routes/projects';
import { templatesRouter } from './routes/templates';
import { mediaRouter } from './routes/media';
import { publicRouter } from './routes/public';
import { loadIndexHtml, renderHead } from './seo';

initDb();
seedDatabase();

const app = express();
const port = Number(process.env.PORT ?? 8787);
const publicUrl = process.env.PUBLIC_URL ?? 'http://localhost:5173';
const webDist = resolve(process.env.WEB_DIST ?? 'dist');

app.disable('x-powered-by');
app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 0));

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && /^http:\/\/localhost:\d+$/.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.status(204).end();
    return;
  }
  next();
});

app.use(express.json({ limit: '160mb' }));
app.use(attachUser);

app.get('/healthz', (_req, res) => res.json({ ok: true }));
app.get('/readyz', (_req, res) => {
  try {
    db.prepare('SELECT 1').get();
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false });
  }
});

app.use('/api/auth', authRouter);
app.use('/api/portfolios', portfoliosRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/templates', templatesRouter);
app.use('/api/media', mediaRouter);
app.use('/api/public', publicRouter);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

app.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /editor\nDisallow: /dashboard\nDisallow: /preview\nDisallow: /api\nSitemap: ${publicUrl}/sitemap.xml\n`);
});

app.get('/sitemap.xml', (_req, res) => {
  const rows = db.prepare("SELECT slug, updated_at FROM portfolios WHERE status = 'published'").all() as { slug: string; updated_at: string }[];
  const urls = [
    '',
    '/templates',
    ...rows.map((row) => `/p/${row.slug}`),
  ]
    .map((path) => `  <url><loc>${publicUrl}${path}</loc>${path ? `<lastmod>${rowFor(path, rows)}</lastmod>` : ''}</url>`)
    .join('\n');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
});

function rowFor(path: string, rows: { slug: string; updated_at: string }[]): string {
  return rows.find((row) => path === `/p/${row.slug}`)?.updated_at ?? new Date().toISOString();
}

if (existsSync(webDist)) {
  app.use(express.static(webDist, { index: false, maxAge: '1y' }));
}

app.use((req, res) => {
  if (!existsSync(resolve(webDist, 'index.html'))) {
    res.status(200).type('html').send('<h1>Portfolio Studio API</h1><p>Запустите Vite: pnpm dev</p>');
    return;
  }
  const html = loadIndexHtml();
  res.status(200).type('html').send(renderHead(html, req.path, publicUrl));
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  if (error instanceof ZodError) {
    res.status(400).json({ error: 'Некорректные данные', details: error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })) });
    return;
  }
  console.error(error);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

app.listen(port, () => {
  console.log(`Portfolio Studio API: http://localhost:${port}`);
});
