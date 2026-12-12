import { z } from "zod";
import { NextResponse } from "next/server";
import { jsonError, parseJson } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { resolveReport } from "@/lib/data/account";

const schema = z.object({ status: z.enum(["resolved", "dismissed"]) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return jsonError("Только администратор", 403);
  const parsed = await parseJson(request, schema);
  if (!parsed.ok) return parsed.response;
  await resolveReport(id, parsed.data.status, user.id);
  return NextResponse.json({ ok: true });
}
