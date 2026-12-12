import { z } from "zod";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { parseJson, requireAuth } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { updateAccount } from "@/lib/data/account";

const schema = z.object({
  displayName: z.string().trim().min(1).max(80),
  bio: z.string().trim().max(2000).default(""),
  avatarAssetId: z.string().uuid().nullable().optional(),
});

export async function PATCH(request: Request) {
  const check = requireAuth(await getCurrentUser());
  if (!check.ok) return check.response;
  const parsed = await parseJson(request, schema);
  if (!parsed.ok) return parsed.response;
  await updateAccount(check.user.id, {
    displayName: parsed.data.displayName,
    bio: parsed.data.bio,
    avatarAssetId: parsed.data.avatarAssetId ?? null,
  });
  revalidatePath("/dashboard");
  return NextResponse.json({ ok: true });
}
