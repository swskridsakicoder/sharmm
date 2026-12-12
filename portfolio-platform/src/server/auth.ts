import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { parse as parseCookie, serialize as serializeCookie } from 'cookie';
import type { NextFunction, Request, Response } from 'express';
import { db, nowIso, userFromRow } from './db';
import { fail } from './lib/errors';
import type { UserRecord } from '@/shared/types';

declare global {
  namespace Express {
    interface Request {
      user?: UserRecord;
    }
  }
}

const SESSION_COOKIE = 'psid';
const SESSION_DAYS = 30;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = scryptSync(password, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function createSession(userId: string, res: Response): string {
  const token = randomBytes(32).toString('hex');
  const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  db.prepare('INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
    token,
    userId,
    expiresAt,
    nowIso(),
  );
  res.setHeader(
    'Set-Cookie',
    serializeCookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production' && process.env.PUBLIC_URL?.startsWith('https://'),
      path: '/',
      maxAge: SESSION_DAYS * 24 * 60 * 60,
    }),
  );
  return token;
}

export function destroySession(req: Request, res: Response): void {
  const token = readToken(req);
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  res.setHeader('Set-Cookie', serializeCookie(SESSION_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 }));
}

function readToken(req: Request): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  return parseCookie(header)[SESSION_COOKIE] ?? null;
}

export function attachUser(req: Request, _res: Response, next: NextFunction): void {
  const token = readToken(req);
  if (!token) {
    next();
    return;
  }
  const row = db
    .prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.expires_at > ?`,
    )
    .get(token, Date.now()) as Record<string, unknown> | undefined;
  if (row) req.user = userFromRow(row);
  else db.prepare('DELETE FROM sessions WHERE token = ? OR expires_at <= ?').run(token, Date.now());
  next();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(fail(401, 'Нужно войти в аккаунт'));
    return;
  }
  next();
}

export function currentUser(req: Request): UserRecord {
  if (!req.user) fail(401, 'Нужно войти в аккаунт');
  return req.user;
}
