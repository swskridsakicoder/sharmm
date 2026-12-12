import { z } from "zod";
import { NextResponse } from "next/server";
import { errorResponse, jsonError, parseJson, requireAuth, revalidatePaths } from "@/lib/api";
import { profileSchema } from "@/lib/validation";
import { getCurrentUser } from "@/lib/auth/session";
import { canEditProfile, createProfile, updateProfile, deleteProfile } from "@/lib/data/profiles";
import type { ProfileInputData } from "@/lib/data/profiles";

function toInput(data: ReturnType<typeof profileSchema.parse>): ProfileInputData {
  return {
    typeId: data.typeId,
    categoryId: data.categoryId ?? null,
    slug: data.slug,
    name: data.name,
    tagline: data.tagline,
    description: data.description,
    details: data.details,
    avatarAssetId: data.avatarAssetId ?? null,
    coverAssetId: data.coverAssetId ?? null,
    contacts: data.contacts,
    socials: data.socials,
    links: data.links,
    status: data.status,
  };
}

export async function POST(request: Request) {
  const auth = requireAuth(await getCurrentUser());
  if (!auth.ok) return auth.response;
  const parsed = await parseJson(request, profileSchema);
  if (!parsed.ok) return parsed.response;
  try {
    const id = await createProfile(auth.user.id, toInput(parsed.data));
    revalidatePaths("/", "/catalog", "/dashboard");
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    return errorResponse(error, "Не удалось создать профиль");
  }
}

export async function PATCH(request: Request) {
  const auth = requireAuth(await getCurrentUser());
  if (!auth.ok) return auth.response;
  const parsed = await parseJson(request, profileSchema.extend({ id: z.string().uuid() }));
  if (!parsed.ok) return parsed.response;
  const { id, ...rest } = parsed.data;
  if (!(await canEditProfile(id, auth.user.id, auth.user.role))) {
    return jsonError("Нет прав на этот профиль", 403);
  }
  try {
    await updateProfile(id, auth.user.id, auth.user.role, toInput(profileSchema.parse(rest)));
    revalidatePaths("/", "/catalog");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error, "Не удалось сохранить");
  }
}

export async function DELETE(request: Request) {
  const auth = requireAuth(await getCurrentUser());
  if (!auth.ok) return auth.response;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return jsonError("Не указан профиль");
  try {
    await deleteProfile(id, auth.user.id, auth.user.role);
    revalidatePaths("/", "/catalog");
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Не удалось удалить профиль");
  }
}
