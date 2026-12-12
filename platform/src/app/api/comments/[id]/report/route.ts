import { z } from "zod";
import { NextResponse } from "next/server";
import { parseJson, requireAuth } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { reportContent } from "@/lib/data/comments";

const schema = z.object({
  reason: z.enum(["spam", "abuse", "offtopic", "other"]),
  details: z.string().trim().max(2000).default(""),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const check = requireAuth(await getCurrentUser());
  if (!check.ok) return check.response;
  const parsed = await parseJson(request, schema);
  if (!parsed.ok) return parsed.response;
  await reportContent({
    reporterId: check.user.id,
    profileId: null,
    commentId: id,
    reason: parsed.data.reason,
    details: parsed.data.details,
  });
  return NextResponse.json({ ok: true });
}
