import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { jsonError } from "@/lib/api";
import { saveUpload, type MediaKind } from "@/lib/storage";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Нужно войти в аккаунт", 401);
  const form = await request.formData();
  const file = form.get("file");
  const kind = String(form.get("kind") || "image") as MediaKind;
  if (!(file instanceof File)) return jsonError("Файл не выбран");
  if (!["image", "audio", "video", "model", "file"].includes(kind)) return jsonError("Неверный тип материала");
  try {
    const asset = await saveUpload(file, kind, user.id);
    return NextResponse.json({ asset });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Ошибка загрузки", 400);
  }
}
