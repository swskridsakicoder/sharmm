import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type {
  AssetRecord,
  PageRecord,
  PortfolioRecord,
  ProjectRecord,
  TemplateRecord,
  UserRecord,
} from '@/shared/types';

const dataDir = resolve(process.env.DATA_DIR ?? '.data');
const dbPath = resolve(dataDir, 'portfolio.db');

mkdirSync(dirname(dbPath), { recursive: true });

export interface LooseStatement {
  run(...params: unknown[]): { changes: number; lastInsertRowid: unknown };
  get(...params: unknown[]): DbRow | undefined;
  all(...params: unknown[]): DbRow[];
}

export interface SqlDb {
  exec(sql: string): void;
  prepare(sql: string): LooseStatement;
}

export const db = new DatabaseSync(dbPath) as unknown as SqlDb;
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

export function initDb(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      bio TEXT NOT NULL DEFAULT '',
      avatar TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS portfolios (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      cover TEXT NOT NULL DEFAULT '',
      theme TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      custom_domain TEXT,
      published_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pages (
      id TEXT PRIMARY KEY,
      portfolio_id TEXT NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      slug TEXT NOT NULL,
      is_home INTEGER NOT NULL DEFAULT 0,
      show_in_nav INTEGER NOT NULL DEFAULT 1,
      seo TEXT NOT NULL DEFAULT '{}',
      document TEXT NOT NULL,
      position INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(portfolio_id, slug)
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      portfolio_id TEXT REFERENCES portfolios(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      slug TEXT NOT NULL,
      kind TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      cover TEXT NOT NULL DEFAULT '',
      gallery TEXT NOT NULL DEFAULT '[]',
      tools TEXT NOT NULL DEFAULT '[]',
      links TEXT NOT NULL DEFAULT '[]',
      meta TEXT NOT NULL DEFAULT '{}',
      pinned INTEGER NOT NULL DEFAULT 0,
      hidden INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      filename TEXT NOT NULL,
      mime TEXT NOT NULL,
      size INTEGER NOT NULL,
      path TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      preview TEXT NOT NULL DEFAULT '',
      theme TEXT NOT NULL,
      document TEXT NOT NULL,
      is_public INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_portfolios_user ON portfolios(user_id);
    CREATE INDEX IF NOT EXISTS idx_pages_portfolio ON pages(portfolio_id);
    CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id);
    CREATE INDEX IF NOT EXISTS idx_projects_portfolio ON projects(portfolio_id);
    CREATE INDEX IF NOT EXISTS idx_assets_user ON assets(user_id);
  `);
}

export type DbRow = Record<string, unknown>;

export function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string') return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function userFromRow(row: DbRow): UserRecord {
  return {
    id: String(row.id),
    email: String(row.email),
    displayName: String(row.display_name),
    bio: String(row.bio ?? ''),
    avatar: String(row.avatar ?? ''),
    createdAt: String(row.created_at),
  };
}

export function portfolioFromRow(row: DbRow, pages?: PageRecord[]): PortfolioRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    title: String(row.title),
    slug: String(row.slug),
    description: String(row.description ?? ''),
    cover: String(row.cover ?? ''),
    theme: parseJson(row.theme, { primary: '#7c5cff' }) as PortfolioRecord['theme'],
    status: row.status === 'published' ? 'published' : 'draft',
    customDomain: row.custom_domain ? String(row.custom_domain) : null,
    publishedAt: row.published_at ? String(row.published_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    ...(pages ? { pages } : {}),
  };
}

export function pageFromRow(row: DbRow): PageRecord {
  return {
    id: String(row.id),
    portfolioId: String(row.portfolio_id),
    title: String(row.title),
    slug: String(row.slug),
    isHome: Number(row.is_home) === 1,
    showInNav: Number(row.show_in_nav) === 1,
    seo: parseJson(row.seo, {}),
    document: parseJson(row.document, { sections: [] }),
    position: Number(row.position ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function projectFromRow(row: DbRow): ProjectRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    portfolioId: row.portfolio_id ? String(row.portfolio_id) : null,
    title: String(row.title),
    slug: String(row.slug),
    kind: String(row.kind) as ProjectRecord['kind'],
    category: String(row.category),
    description: String(row.description ?? ''),
    cover: String(row.cover ?? ''),
    gallery: parseJson<string[]>(row.gallery, []),
    tools: parseJson<string[]>(row.tools, []),
    links: parseJson<{ label: string; url: string }[]>(row.links, []),
    meta: parseJson<Record<string, unknown>>(row.meta, {}),
    pinned: Number(row.pinned) === 1,
    hidden: Number(row.hidden) === 1,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function assetFromRow(row: DbRow): AssetRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    filename: String(row.filename),
    mime: String(row.mime),
    size: Number(row.size),
    path: String(row.path),
    createdAt: String(row.created_at),
  };
}

export function templateFromRow(row: DbRow): TemplateRecord {
  return {
    id: String(row.id),
    userId: row.user_id ? String(row.user_id) : null,
    slug: String(row.slug),
    name: String(row.name),
    category: String(row.category),
    description: String(row.description ?? ''),
    preview: String(row.preview ?? ''),
    theme: parseJson(row.theme, { primary: '#7c5cff' }) as TemplateRecord['theme'],
    document: parseJson(row.document, { sections: [] }),
    isPublic: Number(row.is_public) === 1,
    createdAt: String(row.created_at),
  };
}

export function nowIso(): string {
  return new Date().toISOString();
}
