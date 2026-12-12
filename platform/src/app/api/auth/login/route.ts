import { NextResponse } from "next/server";
import { parseJson, jsonError } from "@/lib/api";
import { loginSchema } from "@/lib/validation";
import { query } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";

export async function POST(request: Request) {
  const parsed = await parseJson(request, loginSchema);
  if (!parsed.ok) return parsed.response;
  const rows = await query<{ id: string; password_hash: string }>("select * from lookup_user_by_email($1::text)", [parsed.data.email]);
  const user = rows[0];
  if (!user || !(await verifyPassword(parsed.data.password, user.password_hash))) {
    return jsonError("Неверный email или пароль", 401);
  }
  await createSession(user.id);
  return NextResponse.json({ ok: true });
}
