import nodemailer from "nodemailer";
import { absoluteUrl } from "@/lib/utils";

export async function sendPasswordReset(email: string, token: string) {
  const link = absoluteUrl(`/reset-password?token=${encodeURIComponent(token)}`);
  if (!process.env.SMTP_HOST) {
    if (process.env.NODE_ENV !== "production") console.log(`[password-reset] ${email}: ${link}`);
    return;
  }
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT || 587) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
  });
  await transport.sendMail({
    from: process.env.SMTP_FROM || "no-reply@example.com",
    to: email,
    subject: "Восстановление пароля — {sharm}",
    text: `Чтобы установить новый пароль, откройте ссылку: ${link}\nСсылка действует 60 минут.`,
  });
}
