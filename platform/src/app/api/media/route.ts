import { NextResponse } from "next/server";
import { jsonError, requireAuth } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { query } from "@/lib/db";
import { getMediaAssets } from "@/lib/data/account";
import { deleteAsset } from "@/lib/storage";
import type { MediaAsset } from "@/types";

export async function GET() {
  const check = requireAuth(await getCurrentUser());
  if (!check.ok) return check.response;
  return NextResponse.json({ assets: await getMediaAssets(check.user.id) });
}

export async function DELETE(request: Request) {
  const check = requireAuth(await getCurrentUser());
  if (!check.ok) return check.response;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return jsonError("Не указан файл");
  const rows = await query<MediaAsset>("select * from media_assets where id = $1::uuid", [id],
    { userId: check.user.id, role: check.user.role });
  const asset = rows[0];
  if (!asset || (asset.owner_id !== check.user.id && check.user.role !== "admin")) return jsonError("Файл не найден", 404);
  await deleteAsset(asset, check.user.id);
  return NextResponse.json({ ok: true });
}
