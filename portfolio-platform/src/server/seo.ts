import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { db } from './db';

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return map[char];
  });
}

function meta(name: string, value: string): string {
  return `<meta name="${name}" content="${escapeHtml(value)}" />`;
}

function property(name: string, value: string): string {
  return `<meta property="${name}" content="${escapeHtml(value)}" />`;
}

export function renderHead(original: string, urlPath: string, publicUrl: string): string {
  const base = publicUrl.replace(/\/$/, '');
  let title = 'Portfolio Studio — конструктор портфолио';
  let description = 'Создайте портфолио любой сложности: визуальный редактор, шаблоны, проекты, публикация.';
  let image = `${base}/og-default.svg`;
  let type = 'website';
  let noindex = false;

  const portfolioMatch = /^\/p\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?\/?$/.exec(urlPath);
  if (portfolioMatch) {
    const row = db.prepare("SELECT * FROM portfolios WHERE slug = ? AND status = 'published'").get(portfolioMatch[1]) as
      | Record<string, unknown>
      | undefined;
    if (row) {
      const pages = db.prepare('SELECT * FROM pages WHERE portfolio_id = ? ORDER BY position ASC').all(row.id) as Record<string, unknown>[];
      const page = portfolioMatch[2] ? pages.find((item) => item.slug === portfolioMatch[2]) : pages.find((item) => Number(item.is_home) === 1);
      const seo = page ? (JSON.parse(String(page.seo || '{}')) as { title?: string; description?: string; ogImage?: string }) : {};
      title = seo.title || (page ? String(page.title) : String(row.title));
      description = seo.description || String(row.description ?? '') || title;
      image = seo.ogImage || String(row.cover ?? '') || image;
      if (image.startsWith('/')) image = `${base}${image}`;
      type = 'article';
    } else {
      noindex = true;
      title = 'Страница не найдена — Portfolio Studio';
    }
  }

  if (/^\/(editor|dashboard|login|register|preview)\b/.test(urlPath)) noindex = true;

  const canonical = `${base}${urlPath}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': type === 'article' ? 'CreativeWork' : 'WebSite',
    name: escapeHtml(title),
    description: escapeHtml(description),
    url: canonical,
    ...(image ? { image } : {}),
  };

  const head = [
    `<title>${escapeHtml(title)}</title>`,
    meta('description', description),
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    noindex ? meta('robots', 'noindex, nofollow') : meta('robots', 'index, follow'),
    property('og:type', type),
    property('og:title', title),
    property('og:description', description),
    property('og:url', canonical),
    property('og:image', image),
    property('twitter:card', 'summary_large_image'),
    property('twitter:title', title),
    property('twitter:description', description),
    `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`,
  ].join('\n    ');

  return original.replace(/<!--app-head-start-->[\s\S]*?<!--app-head-end-->/, `<!--app-head-start-->\n    ${head}\n    <!--app-head-end-->`);
}

export function loadIndexHtml(): string {
  return readFileSync(resolve(process.env.WEB_DIST ?? 'dist', 'index.html'), 'utf8');
}
