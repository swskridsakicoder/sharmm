import { z } from "zod";
import { NextResponse } from "next/server";
import { parseJson, jsonError } from "@/lib/api";
import { forgotPasswordSchema } from "@/lib/validation";
import { query } from "@/lib/db";
import { randomToken, sha256 } from "@/lib/auth/session";
import { absoluteUrl } from "@/lib/utils";
import nodemailer from "nodemailer";

export async function POST(request: Request) {
  const parsed = await parseJson(request, forgotPasswordSchema);
  if (!parsed.ok) return parsed.response;
  const user = (await query<{ id: string; email: string }>("select id, email from users where lower(email) = lower($1) limit 1", [parsed.data.email]))[0];
  if (user) {
    const token = randomToken(24);
    await query(
      `insert into password_reset_tokens(user_id, token_hash, expires_at) values ($1::uuid,$2, now() + interval '1 hour')`,
      [user.id, sha256(token)]);
    const link = absoluteUrl(`/reset-password?token=${encodeURIComponent(token)}`);
    const host = process.env.SMTP_HOST;
    if (host) {
      const port = Number(process.env.SMTP_PORT || 587);
      const authUser = process.env.SMTP_USER;
      const pass = process.env.SMTP_PASS;
      const transport = nodemailer.createTransport({ host, port, secure: port === 465, auth: authUser && pass ? { user: authUser, pass } : undefined });
      await transport.sendMail({ from: process.env.MAIL_FROM || "no-reply@portfolio.local", to: parsed.data.email, subject: "Восстановление пароля — {sharm}", text: `Ссылка для сброса (действует 1 час):\n${link}` }).catch(() => null);
    } else {
      console.info(`[mail] Password reset for ${parsed.data.email}: ${link}`);
    }
  }
  return NextResponse.json({ ok: true, message: "Если аккаунт с этим email существует, ссылка для сброса отправлена." });
}