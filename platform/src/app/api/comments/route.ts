import { z } from "zod";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { jsonError, parseJson, requireAuth } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { commentSchema } from "@/lib/validation";
import { getComments, addComment, updateComment, removeComment } from "@/lib/data/comments";

const editSchema = z.object({ id: z.string().uuid(), body: z.string().trim().min(1).max(4000) });
const deleteSchema = z.object({ id: z.string().uuid() });

export async function GET(request: Request) {
  const profileId = new URL(request.url).searchParams.get("profileId");
  if (!profileId) return jsonError("Не указан профиль", 400);
  const user = await getCurrentUser();
  const comments = await getComments(profileId, user?.id, user?.role);
  return NextResponse.json({ comments });
}

export async function POST(request: Request) {
  const check = requireAuth(await getCurrentUser());
  if (!check.ok) return check.response;
  const parsed = await parseJson(request, commentSchema);
  if (!parsed.ok) return parsed.response;
  try {
    const id = await addComment(parsed.data.profileId, check.user.id, parsed.data.body, parsed.data.parentId ?? null);
    revalidatePath("/");
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Не удалось отправить комментарий", 400);
  }
}

export async function PATCH(request: Request) {
  const check = requireAuth(await getCurrentUser());
  if (!check.ok) return check.response;
  const parsed = await parseJson(request, editSchema);
  if (!parsed.ok) return parsed.response;
  try {
    await updateComment(parsed.data.id, check.user.id, parsed.data.body);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Не удалось изменить комментарий", 400);
  }
}

export async function DELETE(request: Request) {
  const check = requireAuth(await getCurrentUser());
  if (!check.ok) return check.response;
  const parsed = await parseJson(request, deleteSchema);
  if (!parsed.ok) return parsed.response;
  try {
    await removeComment(parsed.data.id, check.user.id, check.user.role);
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Не удалось удалить комментарий", 400);
  }
}
