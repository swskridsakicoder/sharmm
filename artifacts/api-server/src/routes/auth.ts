import crypto from "node:crypto";

import { db, mediaUploadsTable, sessionsTable, usersTable } from "@workspace/db";
import {
  trackCommentsTable,
  trackFavoritesTable,
  tracksTable,
} from "@workspace/db";
import { and, eq, inArray, isNull, like, sql } from "drizzle-orm";
import { Router, type IRouter, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";

import { appConfig, devAuthEnabled } from "../env";
import {
  clearSessionCookie,
  createSession,
  deleteSession,
  SESSION_COOKIE,
  setSessionCookie,
  toAuthUser,
} from "../lib/auth";
import {
  hashPassword,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  verifyPassword,
} from "../lib/password";
import { clientKey } from "../lib/rateLimit";
import { deleteObject } from "../lib/storage";

const router: IRouter = Router();

const DEV_EMAIL_DOMAIN = "@tishe.local";
const authEnabled = appConfig.authMode !== "off";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(254)
  .email("Введите корректный email");

const passwordSchema = z
  .string()
  .min(
    MIN_PASSWORD_LENGTH,
    `Пароль должен содержать минимум ${MIN_PASSWORD_LENGTH} символов`,
  )
  .max(
    MAX_PASSWORD_LENGTH,
    `Пароль не должен быть длиннее ${MAX_PASSWORD_LENGTH} символов`,
  );

const registerBody = z.object({
  email: emailSchema,
  password: passwordSchema,
  firstName: z
    .string()
    .trim()
    .max(60, "Имя не должно быть длиннее 60 символов")
    .optional(),
  lastName: z
    .string()
    .trim()
    .max(60, "Фамилия не должна быть длиннее 60 символов")
    .optional(),
});

const loginBody = z.object({
  email: emailSchema,
  password: z.string().min(1, "Введите пароль").max(MAX_PASSWORD_LENGTH),
});

const devLoginBody = z.object({
  email: z.string().email().optional(),
});

const changePasswordBody = z.object({
  currentPassword: z.string().min(1).max(MAX_PASSWORD_LENGTH),
  newPassword: passwordSchema,
});

const deleteAccountBody = z.object({
  password: z.string().min(1).max(MAX_PASSWORD_LENGTH),
});

/**
 * Brute-force protection. Successful logins are not counted, so a normal
 * session never burns through the quota, while guessing is capped per IP.
 */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: clientKey,
  message: { error: "Слишком много попыток входа. Попробуйте через 15 минут." },
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: clientKey,
  message: { error: "Слишком много регистраций с этого адреса. Попробуйте позже." },
});

// Password changes and account deletion get their own buckets so a failed
// login attempt cannot burn the quota needed to secure an account.
const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: clientKey,
  message: { error: "Слишком много попыток смены пароля. Попробуйте позже." },
});

const deleteAccountLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: clientKey,
  message: { error: "Слишком много попыток удаления аккаунта. Попробуйте позже." },
});

const devLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: clientKey,
  message: { error: "Слишком много демо-входов. Попробуйте позже." },
});

// Equalise response time between "user not found" and "wrong password".
let dummyHash: Promise<string> | null = null;
function getDummyHash(): Promise<string> {
  dummyHash ??= hashPassword(crypto.randomBytes(16).toString("hex"));
  return dummyHash;
}

async function startSession(
  req: Request,
  res: Response,
  userId: string,
): Promise<void> {
  const previous = req.cookies?.[SESSION_COOKIE] as string | undefined;
  if (previous) await deleteSession(previous).catch(() => undefined);
  const sid = await createSession(userId);
  setSessionCookie(res, sid);
}

function disabled(res: Response): boolean {
  if (authEnabled) return false;
  res.status(404).json({ error: "Вход отключён" });
  return true;
}

router.get("/auth/user", (req: Request, res: Response) => {
  res.json({ user: req.user ?? null });
});

router.get("/auth/methods", (_req: Request, res: Response) => {
  res.json({ password: authEnabled, demo: devAuthEnabled });
});

router.get("/auth/accounts", async (req: Request, res: Response) => {
  if (!devAuthEnabled) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const rows = await db
    .select({
      email: usersTable.email,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
    })
    .from(usersTable)
    .where(
      and(like(usersTable.email, `%${DEV_EMAIL_DOMAIN}`), isNull(usersTable.passwordHash)),
    );

  res.json({
    accounts: rows.map((row) => ({
      email: row.email,
      name:
        [row.firstName, row.lastName].filter(Boolean).join(" ") || row.email,
    })),
  });
});

router.post(
  "/auth/register",
  registerLimiter,
  async (req: Request, res: Response) => {
    if (disabled(res)) return;

    const parsed = registerBody.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Проверьте данные формы",
      });
      return;
    }

    const { email, password, firstName, lastName } = parsed.data;

    // Hash before the duplicate check so a response time cannot reveal
    // whether the email is already registered.
    const passwordHash = await hashPassword(password);

    const [existing] = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);
    if (existing) {
      res.status(409).json({
        error:
          "Этот email уже используется. Войдите, если аккаунт принадлежит вам.",
      });
      return;
    }

    let user;
    try {
      [user] = await db
        .insert(usersTable)
        .values({
          email,
          passwordHash,
          firstName: firstName || null,
          lastName: lastName || null,
        })
        .returning();
    } catch (error) {
      // Only a unique-violation race means "email taken". Anything else is a
      // real failure and must not be disguised as a duplicate account.
      const code =
        (error as { code?: string; cause?: { code?: string } })?.code ??
        (error as { cause?: { code?: string } })?.cause?.code;
      if (code === "23505") {
        res.status(409).json({
          error:
            "Этот email уже используется. Войдите, если аккаунт принадлежит вам.",
        });
        return;
      }
      req.log?.error({ err: error }, "Registration insert failed");
      res.status(500).json({ error: "Не удалось создать аккаунт. Попробуйте позже." });
      return;
    }

    if (!user) {
      res.status(500).json({ error: "Не удалось создать аккаунт" });
      return;
    }

    await startSession(req, res, user.id);
    res.status(201).json({ user: toAuthUser(user) });
  },
);

router.post("/auth/login", loginLimiter, async (req: Request, res: Response) => {
  if (disabled(res)) return;

  const parsed = loginBody.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Проверьте email и пароль",
    });
    return;
  }

  const { email, password } = parsed.data;
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  const ok = user
    ? await verifyPassword(password, user.passwordHash)
    : await verifyPassword(password, await getDummyHash());

  if (!user || !ok) {
    res.status(401).json({ error: "Неверный email или пароль" });
    return;
  }

  await startSession(req, res, user.id);
  res.json({ user: toAuthUser(user) });
});

router.post(
  "/auth/password",
  passwordLimiter,
  async (req: Request, res: Response) => {
    if (disabled(res)) return;

    if (!req.isAuthenticated()) {
      res.status(401).json({ error: "Требуется вход" });
      return;
    }

    const parsed = changePasswordBody.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Проверьте пароль",
      });
      return;
    }

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.user.id))
      .limit(1);
    if (!user?.passwordHash) {
      res.status(400).json({
        error: "У этого аккаунта нет пароля — используйте демо-вход",
      });
      return;
    }

    if (
      !(await verifyPassword(parsed.data.currentPassword, user.passwordHash))
    ) {
      res.status(403).json({ error: "Текущий пароль неверен" });
      return;
    }

    const passwordHash = await hashPassword(parsed.data.newPassword);
    await db
      .update(usersTable)
      .set({ passwordHash })
      .where(eq(usersTable.id, user.id));

    // Invalidate every other session after a password change.
    await db.delete(sessionsTable).where(eq(sessionsTable.userId, user.id));
    const sid = await createSession(user.id);
    setSessionCookie(res, sid);

    res.json({ ok: true });
  },
);

router.delete(
  "/auth/me",
  deleteAccountLimiter,
  async (req: Request, res: Response) => {
    if (disabled(res)) return;

    if (!req.isAuthenticated()) {
      res.status(401).json({ error: "Требуется вход" });
      return;
    }

    const parsed = deleteAccountBody.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: "Введите пароль для подтверждения" });
      return;
    }

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.user.id))
      .limit(1);
    if (!user) {
      res.status(404).json({ error: "Аккаунт не найден" });
      return;
    }

    if (
      user.passwordHash &&
      !(await verifyPassword(parsed.data.password, user.passwordHash))
    ) {
      res.status(403).json({ error: "Неверный пароль" });
      return;
    }
    if (!user.passwordHash) {
      res.status(400).json({
        error: "Демо-аккаунт нельзя удалить. Войдите в собственный аккаунт.",
      });
      return;
    }

    // Collect file paths before the cascade removes the upload rows.
    const uploads = await db
      .select({ objectPath: mediaUploadsTable.objectPath })
      .from(mediaUploadsTable)
      .where(eq(mediaUploadsTable.ownerId, user.id));

    // Deleting the user cascades to favourites/comments, but the denormalised
    // counters on tracks are not touched by the database. Remember which
    // tracks were affected and recompute their counters afterwards.
    const [likedTracks, commentedTracks] = await Promise.all([
      db
        .select({ trackId: trackFavoritesTable.trackId })
        .from(trackFavoritesTable)
        .where(eq(trackFavoritesTable.userId, user.id)),
      db
        .select({ trackId: trackCommentsTable.trackId })
        .from(trackCommentsTable)
        .where(eq(trackCommentsTable.userId, user.id)),
    ]);
    const affectedTrackIds = [
      ...new Set(
        [...likedTracks, ...commentedTracks].map((row) => row.trackId),
      ),
    ];

    await db.transaction(async (tx) => {
      await tx.delete(sessionsTable).where(eq(sessionsTable.userId, user.id));
      await tx.delete(usersTable).where(eq(usersTable.id, user.id));
      if (affectedTrackIds.length > 0) {
        await tx
          .update(tracksTable)
          .set({
            likeCount: sql<number>`(select count(*) from ${trackFavoritesTable} where ${trackFavoritesTable.trackId} = ${tracksTable.id})`,
            commentCount: sql<number>`(select count(*) from ${trackCommentsTable} where ${trackCommentsTable.trackId} = ${tracksTable.id})`,
          })
          .where(inArray(tracksTable.id, affectedTrackIds));
      }
    });

    // A DB cascade drops metadata only; remove the actual files as well.
    await Promise.allSettled(
      uploads.map((upload) => deleteObject(upload.objectPath)),
    );

    clearSessionCookie(res);
    res.sendStatus(204);
  },
);

router.post(
  "/auth/dev-login",
  devLoginLimiter,
  async (req: Request, res: Response) => {
    if (!devAuthEnabled) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    const parsed = devLoginBody.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: "Некорректный email" });
      return;
    }

    const email = (
      parsed.data.email ?? `listener${DEV_EMAIL_DOMAIN}`
    ).toLowerCase();
    if (!email.endsWith(DEV_EMAIL_DOMAIN)) {
      res.status(400).json({
        error: `Демо-вход доступен только для адресов ${DEV_EMAIL_DOMAIN}`,
      });
      return;
    }

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);

    if (!user) {
      res.status(404).json({
        error: `Демо-аккаунт ${email} не найден. Выполните «pnpm db:seed».`,
      });
      return;
    }

    // Demo login must never become a password bypass for a real account that
    // happens to use the @tishe.local domain.
    if (user.passwordHash) {
      res.status(403).json({
        error: "Этот аккаунт защищён паролем — войдите с email и паролем.",
      });
      return;
    }

    await startSession(req, res, user.id);
    res.json({ user: toAuthUser(user) });
  },
);

router.post("/auth/logout", async (req: Request, res: Response) => {
  const sid = req.cookies?.[SESSION_COOKIE] as string | undefined;
  if (sid) await deleteSession(sid);
  clearSessionCookie(res);
  res.sendStatus(204);
});

export default router;
