import { NextResponse } from "next/server";
import { parseJson, jsonError } from "@/lib/api";
import { registerSchema } from "@/lib/validation";
import { query } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";

export async function POST(request: Request) {
  const parsed = await parseJson(request, registerSchema);
  if (!parsed.ok) return parsed.response;
  const { email, username, displayName, password } = parsed.data;

  const existing = await query("select 1 from users where email = $1 or username = $2", [email, username],
    { userId: "00000000-0000-0000-0000-000000000001", role: "admin" });
  if (existing.length) return jsonError("Email или имя пользователя уже заняты", 409);

  try {
    const rows = await query<{ id: string }>("select create_account($1::text,$2::text,$3::text,$4::text) as id",
      [email, username, displayName, await hashPassword(password)],
      { userId: "00000000-0000-0000-0000-000000000001", role: "admin" });
    await createSession(rows[0].id);
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Не удалось создать аккаунт", 409);
  }
}
