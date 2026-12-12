import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import type { z } from "zod";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Сбрасывает кэш всех страниц, которых касается изменение. */
export function revalidatePaths(...paths: string[]) {
  for (const path of paths) revalidatePath(path);
}

/** Превращает исключение в ответ 400 с понятным текстом. */
export function errorResponse(error: unknown, fallback: string) {
  return jsonError(error instanceof Error ? error.message : fallback, 400);
}

export async function parseJson<T extends z.ZodTypeAny>(request: Request, schema: T): Promise<
  { ok: true; data: z.infer<T> } | { ok: false; response: NextResponse }
> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, response: jsonError("Некорректный JSON") };
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    return { ok: false, response: jsonError(result.error.issues[0]?.message ?? "Проверьте данные") };
  }
  return { ok: true, data: result.data };
}

export function requireAuth<T>(user: T | null): { ok: true; user: T } | { ok: false; response: NextResponse } {
  if (!user) return { ok: false, response: jsonError("Нужно войти в аккаунт", 401) };
  return { ok: true, user };
}
