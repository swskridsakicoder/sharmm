import { z } from "zod";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { parseJson, jsonError, requireAuth } from "@/lib/api";
import { profileSchema } from "@/lib/validation";
import { getCurrentUser } from "@/lib/auth/session";
import { query } from "@/lib/db";
import { createProfile, updateProfile, deleteProfile } from "@/lib/data/profiles";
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
  const authUser = await getCurrentUser();
  const auth = requireAuth(authUser);
  if (!auth.ok) return auth.response;
  const parsed = await parseJson(request, profileSchema);
  if (!parsed.ok) return parsed.response;
  try {
    const id = await createProfile(auth.user.id, toInput(parsed.data));
    revalidatePath("/");
    revalidatePath("/catalog");
    revalidatePath("/dashboard");
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Не удалось создать профиль", 400);
  }
}

export async function PATCH(request: Request) {
  const authUser = await getCurrentUser();
  const auth = requireAuth(authUser);
  if (!auth.ok) return auth.response;
  const parsed = await parseJson(request, profileSchema.extend({ id: z.string().uuid() }));
  if (!parsed.ok) return parsed.response;
  const { id, ...rest } = parsed.data;
  const allowed = await query<{ owner_id: string }>(
    "select owner_id from public_profiles where id = $1::uuid", [id], { userId: auth.user.id, role: auth.user.role });
  if (!allowed[0] || (allowed[0].owner_id !== auth.user.id && auth.user.role !== "admin")) {
    return jsonError("Нет прав на этот профиль", 403);
  }
  try {
    await updateProfile(id, auth.user.id, auth.user.role, toInput(profileSchema.parse(rest)));
    revalidatePath("/");
    revalidatePath("/catalog");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Не удалось сохранить", 400);
  }
}

export async function DELETE(request: Request) {
  const authUser = await getCurrentUser();
  const auth = requireAuth(authUser);
  if (!auth.ok) return auth.response;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return jsonError("Не указан профиль");
  try {
    await deleteProfile(id, auth.user.id, auth.user.role);
    revalidatePath("/");
    revalidatePath("/catalog");
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Не удалось удалить профиль", 400);
  }
}
