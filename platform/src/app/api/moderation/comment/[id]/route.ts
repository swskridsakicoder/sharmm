import { z } from "zod";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { jsonError, parseJson } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { moderateComment } from "@/lib/data/comments";

const schema = z.object({ status: z.enum(["visible", "hidden"]) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return jsonError("Только администратор", 403);
  const parsed = await parseJson(request, schema);
  if (!parsed.ok) return parsed.response;
  await moderateComment(id, parsed.data.status, user.id);
  revalidatePath("/");
  return NextResponse.json({ ok: true });
}
