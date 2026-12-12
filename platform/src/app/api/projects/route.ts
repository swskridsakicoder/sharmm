import { z } from "zod";
import { NextResponse } from "next/server";
import { errorResponse, jsonError, parseJson, requireAuth, revalidatePaths } from "@/lib/api";
import { projectSchema } from "@/lib/validation";
import { getCurrentUser } from "@/lib/auth/session";
import { query } from "@/lib/db";
import { canEditProfile } from "@/lib/data/profiles";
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

export async function POST(request: Request) {
  const auth = requireAuth(await getCurrentUser());
  if (!auth.ok) return auth.response;
  const parsed = await parseJson(request, createSchema);
  if (!parsed.ok) return parsed.response;
  if (!(await canEditProfile(parsed.data.profileId, auth.user.id, auth.user.role))) return jsonError("Нет прав", 403);
  try {
    const id = await createProject(parsed.data.profileId, auth.user.id, auth.user.role, toInput(parsed.data));
    revalidatePaths("/", "/catalog");
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    return errorResponse(error, "Не удалось сохранить проект");
  }
}

export async function PATCH(request: Request) {
  const auth = requireAuth(await getCurrentUser());
  if (!auth.ok) return auth.response;
  const parsed = await parseJson(request, updateSchema);
  if (!parsed.ok) return parsed.response;
  const current = await query<{ profile_id: string }>("select profile_id from projects where id = $1::uuid",
    [parsed.data.id], { userId: auth.user.id, role: auth.user.role });
  if (!current[0] || !(await canEditProfile(current[0].profile_id, auth.user.id, auth.user.role))) {
    return jsonError("Нет прав", 403);
  }
  try {
    await updateProject(parsed.data.id, auth.user.id, auth.user.role, toInput(parsed.data));
    revalidatePaths("/");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error, "Не удалось сохранить проект");
  }
}

export async function DELETE(request: Request) {
  const auth = requireAuth(await getCurrentUser());
  if (!auth.ok) return auth.response;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return jsonError("Не указан проект");
  try {
    await deleteProject(id, auth.user.id, auth.user.role);
    revalidatePaths("/");
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Не удалось удалить проект");
  }
}
