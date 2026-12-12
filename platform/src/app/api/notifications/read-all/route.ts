import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { markAllNotificationsRead } from "@/lib/data/account";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Нужно войти в аккаунт", 401);
  await markAllNotificationsRead(user.id);
  return NextResponse.json({ ok: true });
}
