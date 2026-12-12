import { z } from "zod";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { parseJson, jsonError, requireAuth } from "@/lib/api";
import { projectSchema } from "@/lib/validation";
import { getCurrentUser } from "@/lib/auth/session";
import { query } from "@/lib/db";
import { createProject, updateProject, deleteProject } from "@/lib/data/projects";
import type { ProjectInputData } from "@/lib/data/projects";

const createSchema = projectSchema.extend({ profileId: z.string().uuid() });
const updateSchema = createSchema.extend({ id: z.string().uuid() });

function toInput(data: z.infer<typeof projectSchema>): ProjectInputData {
  return {
    title: data.title,
    description: data.description,
    kind: data.kind,
    categoryId: data.categoryId ?? null,
    body: data.body,
    result: data.result,
    coverAssetId: data.coverAssetId ?? null,
    externalLinks: data.externalLinks,
    metadata: data.metadata,
    visibility: data.visibility,
    mediaIds: data.mediaIds,
  };
}

async function canEdit(profileId: string, userId: string, role: string) {
  const rows = await query<{ owner_id: string }>("select owner_id from public_profiles where id = $1::uuid",
    [profileId], { userId, role });
  return Boolean(rows[0] && (rows[0].owner_id === userId || role === "admin"));
}

export async function POST(request: Request) {
  const check = requireAuth(await getCurrentUser());
  if (!check.ok) return check.response;
  const parsed = await parseJson(request, createSchema);
  if (!parsed.ok) return parsed.response;
  if (!(await canEdit(parsed.data.profileId, check.user.id, check.user.role))) return jsonError("Нет прав", 403);
  try {
    const id = await createProject(parsed.data.profileId, check.user.id, check.user.role, toInput(parsed.data));
    revalidatePath("/");
    revalidatePath("/catalog");
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Не удалось сохранить проект", 400);
  }
}

export async function PATCH(request: Request) {
  const check = requireAuth(await getCurrentUser());
  if (!check.ok) return check.response;
  const parsed = await parseJson(request, updateSchema);
  if (!parsed.ok) return parsed.response;
  const current = await query<{ profile_id: string }>("select profile_id from projects where id = $1::uuid",
    [parsed.data.id], { userId: check.user.id, role: check.user.role });
  if (!current[0] || !(await canEdit(current[0].profile_id, check.user.id, check.user.role))) return jsonError("Нет прав", 403);
  try {
    await updateProject(parsed.data.id, check.user.id, check.user.role, toInput(parsed.data));
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Не удалось сохранить проект", 400);
  }
}

export async function DELETE(request: Request) {
  const check = requireAuth(await getCurrentUser());
  if (!check.ok) return check.response;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return jsonError("Не указан проект");
  try {
    await deleteProject(id, check.user.id, check.user.role);
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Не удалось удалить проект", 400);
  }
}
