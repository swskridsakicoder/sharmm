import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { NextResponse } from "next/server";
import { parseJson, jsonError, requireAuth } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { query } from "@/lib/db";
import { findPreset } from "@/lib/presets";
import { storeBytes } from "@/lib/storage";
import type { MediaAsset } from "@/types";

const schema = z.object({ presetId: z.string().min(1).max(60) });

export async function POST(request: Request) {
  const check = requireAuth(await getCurrentUser());
  if (!check.ok) return check.response;
  const parsed = await parseJson(request, schema);
  if (!parsed.ok) return parsed.response;
  const preset = findPreset(parsed.data.presetId);
  if (!preset) return jsonError("Шаблон не найден", 404);

  const bytes = await readFile(path.join(process.cwd(), "public", "presets", preset.path));
  const key = `presets/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.svg`;
  await storeBytes(key, bytes);
  const rows = await query<MediaAsset>(
    `insert into media_assets(owner_id, kind, storage_key, original_name, mime, size, width, height, checksum)
     values ($1::uuid,'image',$2,$3,'image/svg+xml',$4,$5,$6,$7) returning *`,
    [check.user.id, key, preset.path, bytes.length, preset.width, preset.height,
      createHash("sha256").update(bytes).digest("hex")],
    { userId: check.user.id, role: "user" },
  );
  return NextResponse.json({ asset: rows[0] });
}
