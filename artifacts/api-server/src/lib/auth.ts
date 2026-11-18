import crypto from "node:crypto";

import { db, sessionsTable, usersTable } from "@workspace/db";
import { and, eq, lt } from "drizzle-orm";
import type { Response } from "express";

import { appConfig, httpsEnabled } from "../env";

export const SESSION_COOKIE = "sid";
export const SESSION_TTL = 30 * 24 * 60 * 60 * 1000;

export interface AuthUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
}

function toAuthUser(user: typeof usersTable.$inferSelect): AuthUser {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    profileImageUrl: user.profileImageUrl,
  };
}

export async function createSession(userId: string): Promise<string> {
  const sid = crypto.randomBytes(32).toString("hex");
  await db.insert(sessionsTable).values({
    sid,
    userId,
    expire: new Date(Date.now() + SESSION_TTL),
    data: {},
  });
  // Opportunistic cleanup keeps the table from growing forever.
  await db.delete(sessionsTable).where(lt(sessionsTable.expire, new Date()));
  return sid;
}

export async function getSessionUser(sid: string): Promise<AuthUser | null> {
  const [row] = await db
    .select({ user: usersTable, expire: sessionsTable.expire })
    .from(sessionsTable)
    .innerJoin(usersTable, eq(sessionsTable.userId, usersTable.id))
    .where(eq(sessionsTable.sid, sid))
    .limit(1);

  if (!row) return null;
  if (row.expire.getTime() <= Date.now()) {
    await deleteSession(sid);
    return null;
  }
  return toAuthUser(row.user);
}

export async function deleteSession(sid: string): Promise<void> {
  await db.delete(sessionsTable).where(eq(sessionsTable.sid, sid));
}

// `Secure` cookies are only sent over HTTPS, so only enable the flag when the
// configured public origin actually uses HTTPS.
const secureCookies = httpsEnabled;

export function setSessionCookie(res: Response, sid: string): void {
  res.cookie(SESSION_COOKIE, sid, {
    httpOnly: true,
    secure: secureCookies,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, {
    path: "/",
    httpOnly: true,
    secure: secureCookies,
    sameSite: "lax",
  });
}

// ---------------------------------------------------------------------------
// Signed upload tokens (no external object storage required)
// ---------------------------------------------------------------------------

interface UploadTokenPayload {
  objectPath: string;
  ownerId: string;
  expiresAt: number;
}

function sign(value: string): string {
  return crypto
    .createHmac("sha256", appConfig.sessionSecret)
    .update(value)
    .digest("base64url");
}

export function createUploadToken(
  objectPath: string,
  ownerId: string,
  ttlMs = 15 * 60 * 1000,
): string {
  const payload: UploadTokenPayload = {
    objectPath,
    ownerId,
    expiresAt: Date.now() + ttlMs,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function verifyUploadToken(
  token: string,
): UploadTokenPayload | null {
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;

  const expected = sign(body);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8"),
    ) as UploadTokenPayload;
    if (
      typeof payload.objectPath !== "string" ||
      typeof payload.ownerId !== "string" ||
      typeof payload.expiresAt !== "number"
    ) {
      return null;
    }
    if (payload.expiresAt < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export { toAuthUser };
