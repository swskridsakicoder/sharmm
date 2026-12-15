import { NextResponse } from "next/server";
import { parseJson } from "@/lib/api";
import { forgotSchema } from "@/lib/validation";
import { query } from "@/lib/db";
import { hashToken, newToken } from "@/lib/auth/password";
import { sendPasswordReset } from "@/lib/mail";

export async function POST(request: Request) {
  const parsed = await parseJson(request, forgotSchema);
  if (!parsed.ok) return parsed.response;
  const rows = await query<{ id: string }>("select id from lookup_user_by_email($1::text)", [parsed.data.email]);
  if (rows[0]) {
    const token = newToken();
    const expires = new Date(Date.now() + 60 * 60 * 1000);
    await query("select create_reset_token($1::uuid,$2::text,$3::timestamptz)",
      [rows[0].id, hashToken(token), expires.toISOString()]);
    await sendPasswordReset(parsed.data.email, token);
  }
  return NextResponse.json({ ok: true });
}
