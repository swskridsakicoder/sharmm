import { cookies } from "next/headers";
import { query } from "@/lib/db";
import { hashToken, newToken } from "@/lib/auth/password";
import type { Role, User } from "@/types";

export const SESSION_COOKIE = "pp_session";
const SESSION_DAYS = 30;

export type AuthUser = User & { sessionToken: string };

export async function createSession(userId: string): Promise<string> {
  const token = newToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await query("select create_session($1::uuid, $2::text, $3::timestamptz)", [userId, hashToken(token), expires.toISOString()]);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
  return token;
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await query("select delete_session($1::text)", [hashToken(token)]);
  store.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const tokenHash = hashToken(token);
  const sessions = await query<{ user_id: string }>("select * from lookup_session($1::text)", [tokenHash]);
  const session = sessions[0];
  if (!session) return null;
  const auth = { userId: session.user_id, role: "user" };
  const users = await query<User>(
    "select id, email, username, display_name, bio, avatar_asset_id, role, created_at from users where id = $1::uuid",
    [session.user_id],
    auth,
  );
  const user = users[0];
  if (!user) return null;
  return { ...user, sessionToken: token };
}

export async function getAuthContext() {
  const user = await getCurrentUser();
  return user ? { userId: user.id, role: user.role as Role } : null;
}

export function isAdmin(user: AuthUser | null): boolean {
  return user?.role === "admin";
}
