import { z } from "zod";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { setProfileStatus } from "@/lib/data/profiles";

const schema = z.object({ status: z.enum(["draft", "public", "hidden"]) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return jsonError("Нужно войти в аккаунт", 401);
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError("Неверный статус");
  await setProfileStatus(id, parsed.data.status, user.id, user.role);
  revalidatePath("/");
  revalidatePath("/catalog");
  return NextResponse.json({ ok: true });
}
