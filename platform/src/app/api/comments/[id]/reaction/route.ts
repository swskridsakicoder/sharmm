import { z } from "zod";
import { NextResponse } from "next/server";
import { parseJson, requireAuth } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { reactToComment } from "@/lib/data/comments";

const schema = z.object({ value: z.union([z.literal(1), z.literal(-1)]) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const check = requireAuth(await getCurrentUser());
  if (!check.ok) return check.response;
  const parsed = await parseJson(request, schema);
  if (!parsed.ok) return parsed.response;
  const value = await reactToComment(id, check.user.id, parsed.data.value);
  return NextResponse.json({ ok: true, value });
}
