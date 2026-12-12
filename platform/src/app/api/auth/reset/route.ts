import { NextResponse } from "next/server";
import { parseJson, jsonError } from "@/lib/api";
import { resetSchema } from "@/lib/validation";
import { query } from "@/lib/db";
import { hashPassword, hashToken } from "@/lib/auth/password";

export async function POST(request: Request) {
  const parsed = await parseJson(request, resetSchema);
  if (!parsed.ok) return parsed.response;
  const rows = await query<{ ok: boolean }>("select reset_password($1::text,$2::text) as ok",
    [hashToken(parsed.data.token), await hashPassword(parsed.data.password)]);
  if (!rows[0]?.ok) return jsonError("Ссылка недействительна или истекла", 400);
  return NextResponse.json({ ok: true });
}
