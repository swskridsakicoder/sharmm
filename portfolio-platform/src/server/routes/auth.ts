import { Router } from 'express';
import { createSession, currentUser, destroySession, hashPassword, requireAuth, verifyPassword } from '../auth';
import { db, nowIso, userFromRow } from '../db';
import { fail } from '../lib/errors';
import { loginSchema, profileSchema, registerSchema } from '@/shared/validation';
import { randomUUID } from 'node:crypto';

export const authRouter = Router();
const attempts = new Map<string, { count: number; until: number }>();

authRouter.post('/register', (req, res) => {
  const input = registerSchema.parse(req.body);
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(input.email);
  if (exists) fail(409, 'Такой email уже зарегистрирован');

  const id = randomUUID();
  db.prepare(
    `INSERT INTO users (id, email, display_name, password_hash, bio, avatar, created_at)
     VALUES (?, ?, ?, ?, '', '', ?)`,
  ).run(id, input.email, input.displayName, hashPassword(input.password), nowIso());

  createSession(id, res);
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json({ user: userFromRow(row) });
});

authRouter.post('/login', (req, res) => {
  const input = loginSchema.parse(req.body);
  const key = `${req.ip}:${input.email}`;
  const state = attempts.get(key);
  if (state && state.until > Date.now() && state.count >= 8) {
    fail(429, 'Слишком много попыток. Попробуйте позже');
  }

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(input.email) as Record<string, unknown> | undefined;
  if (!row || !verifyPassword(input.password, String(row.password_hash))) {
    const next = state && state.until > Date.now() ? state.count + 1 : 1;
    attempts.set(key, { count: next, until: Date.now() + 10 * 60 * 1000 });
    fail(401, 'Неверный email или пароль');
  }

  attempts.delete(key);
  createSession(String(row.id), res);
  res.json({ user: userFromRow(row) });
});

authRouter.post('/logout', (req, res) => {
  destroySession(req, res);
  res.json({ ok: true });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

authRouter.patch('/profile', requireAuth, (req, res) => {
  const input = profileSchema.parse(req.body);
  const user = currentUser(req);
  db.prepare('UPDATE users SET display_name = ?, bio = ?, avatar = ? WHERE id = ?').run(
    input.displayName,
    input.bio,
    input.avatar,
    user.id,
  );
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as Record<string, unknown>;
  res.json({ user: userFromRow(row) });
});
