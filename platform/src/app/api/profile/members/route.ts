import { z } from "zod";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { parseJson, jsonError, requireAuth } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { query } from "@/lib/db";
import { addProfileMember, getProfileMembers, removeProfileMember } from "@/lib/data/account";

const addSchema = z.object({
  profileId: z.string().uuid(),
  displayName: z.string().trim().min(1).max(80),
  position: z.string().trim().max(100).default(""),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_-]{3,30}$/).optional(),
});
const removeSchema = z.object({ profileId: z.string().uuid(), memberId: z.string().uuid() });

async function ownsProfile(profileId: string, userId: string, role: string) {
  const rows = await query<{ owner_id: string }>("select owner_id from public_profiles where id = $1::uuid",
    [profileId], { userId, role });
  return Boolean(rows[0] && (rows[0].owner_id === userId || role === "admin"));
}

export async function GET(request: Request) {
  const check = requireAuth(await getCurrentUser());
  if (!check.ok) return check.response;
  const profileId = new URL(request.url).searchParams.get("profileId");
  if (!profileId) return jsonError("Не указан профиль");
  if (!(await ownsProfile(profileId, check.user.id, check.user.role))) return jsonError("Нет прав", 403);
  return NextResponse.json({ members: await getProfileMembers(profileId, check.user.id, check.user.role) });
}

export async function POST(request: Request) {
  const check = requireAuth(await getCurrentUser());
  if (!check.ok) return check.response;
  const parsed = await parseJson(request, addSchema);
  if (!parsed.ok) return parsed.response;
  if (!(await ownsProfile(parsed.data.profileId, check.user.id, check.user.role))) return jsonError("Нет прав", 403);

  let memberUserId: string | undefined;
  if (parsed.data.username) {
    const users = await query<{ id: string }>("select id from users where username = $1", [parsed.data.username],
      { userId: check.user.id, role: check.user.role });
    if (!users[0]) return jsonError("Пользователь с таким именем не найден", 404);
    memberUserId = users[0].id;
  }

  try {
    await addProfileMember({
      profileId: parsed.data.profileId,
      actorId: check.user.id,
      actorRole: check.user.role,
      memberUserId: memberUserId ?? null,
      displayName: parsed.data.displayName,
      position: parsed.data.position,
      role: "editor",
    });
  } catch {
    return jsonError("Не удалось добавить участника", 400);
  }
  revalidatePath("/dashboard");
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const check = requireAuth(await getCurrentUser());
  if (!check.ok) return check.response;
  const parsed = await parseJson(request, removeSchema);
  if (!parsed.ok) return parsed.response;
  if (!(await ownsProfile(parsed.data.profileId, check.user.id, check.user.role))) return jsonError("Нет прав", 403);
  await removeProfileMember(parsed.data.memberId, parsed.data.profileId, check.user.id, check.user.role);
  revalidatePath("/dashboard");
  return NextResponse.json({ ok: true });
}
