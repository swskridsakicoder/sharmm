import type { Request, Response } from "express";

export function requireUser(req: Request, res: Response): string | null {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Требуется вход" });
    return null;
  }
  return req.user.id;
}

export function badRequest(res: Response, message: string): void {
  res.status(400).json({ error: message });
}

/**
 * Express 5 types route params as `string | string[]`. App routes only ever
 * produce single string params, so normalise here instead of non-null
 * assertions everywhere.
 */
export function routeParam(req: Request, name: string): string {
  const value = req.params[name];
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}
