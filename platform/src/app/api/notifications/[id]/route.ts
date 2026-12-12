import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { markNotificationRead } from "@/lib/data/account";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return jsonError("Нужно войти в аккаунт", 401);
  await markNotificationRead(id, user.id);
  return NextResponse.json({ ok: true });
}
