import { z } from "zod";
import { NextResponse } from "next/server";
import { parseJson, requireAuth } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { toggleFavorite } from "@/lib/data/account";

const schema = z.object({ profileId: z.string().uuid() });

export async function POST(request: Request) {
  const check = requireAuth(await getCurrentUser());
  if (!check.ok) return check.response;
  const parsed = await parseJson(request, schema);
  if (!parsed.ok) return parsed.response;
  const favorite = await toggleFavorite(parsed.data.profileId, check.user.id);
  return NextResponse.json({ ok: true, favorite });
}
