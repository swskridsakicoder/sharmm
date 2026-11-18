import { db, mediaUploadsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { Router, type IRouter, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";

import { appConfig } from "../env";
import { createUploadToken, verifyUploadToken } from "../lib/auth";
import { requireUser } from "../lib/http";
import { clientKey } from "../lib/rateLimit";
import {
  createObjectPath,
  isAllowedContentType,
  normalizeContentType,
  saveUpload,
  streamObject,
} from "../lib/storage";

const router: IRouter = Router();

// Disk space is the scarcest resource here, so cap uploads per account.
const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id ?? clientKey(req),
  message: { error: "Слишком много загрузок. Попробуйте позже." },
});

const requestUpload = z.object({
  name: z.string().min(1).max(255),
  size: z.number().int().positive().max(appConfig.maxUploadBytes),
  contentType: z
    .string()
    .min(3)
    .max(100)
    .refine(
      (value) => isAllowedContentType(value.split(";")[0] ?? value),
      "Only audio and image files are supported",
    ),
});

router.post(
  "/storage/uploads/request-url",
  uploadLimiter,
  async (req: Request, res: Response) => {
    const userId = requireUser(req, res);
    if (!userId) return;

    const parsed = requestUpload.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error:
          parsed.error.issues[0]?.message ??
          `Файл слишком большой или неподдерживаемого типа (максимум ${Math.round(appConfig.maxUploadBytes / 1024 / 1024)} МБ)`,
      });
      return;
    }

    const contentType = normalizeContentType(parsed.data.contentType);
    const objectPath = createObjectPath(contentType, parsed.data.name);

    await db.insert(mediaUploadsTable).values({
      objectPath,
      ownerId: userId,
      fileName: parsed.data.name,
      contentType,
      size: parsed.data.size,
    });

    const token = createUploadToken(objectPath, userId);
    res.json({
      objectPath,
      uploadURL: `/api/storage/upload?token=${encodeURIComponent(token)}`,
      expiresInSeconds: 900,
    });
  },
);

router.put("/storage/upload", uploadLimiter, async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;

  const token = typeof req.query.token === "string" ? req.query.token : "";
  const payload = verifyUploadToken(token);
  if (!payload || payload.ownerId !== userId) {
    res.status(403).json({ error: "Ссылка для загрузки недействительна" });
    return;
  }

  const [upload] = await db
    .select()
    .from(mediaUploadsTable)
    .where(
      and(
        eq(mediaUploadsTable.objectPath, payload.objectPath),
        eq(mediaUploadsTable.ownerId, userId),
      ),
    )
    .limit(1);
  if (!upload) {
    res.status(404).json({ error: "Загрузка не найдена" });
    return;
  }

  const contentType = normalizeContentType(
    String(req.headers["content-type"] ?? ""),
  );
  if (contentType && contentType !== upload.contentType) {
    res.status(400).json({ error: "Тип файла не совпадает с заявленным" });
    return;
  }

  try {
    // A client may declare a smaller size than the global maximum; never let
    // the actual body exceed what was declared and validated.
    const size = await saveUpload(
      payload.objectPath,
      req,
      Math.min(upload.size, appConfig.maxUploadBytes),
    );
    await db
      .update(mediaUploadsTable)
      .set({ size })
      .where(eq(mediaUploadsTable.objectPath, payload.objectPath));
    res.sendStatus(204);
  } catch (error) {
    if ((error as Error).message === "UPLOAD_TOO_LARGE") {
      res.status(413).json({ error: "Файл слишком большой" });
      return;
    }
    req.log.error({ err: error }, "Upload failed");
    res.status(500).json({ error: "Не удалось сохранить файл" });
  }
});

// HTTP Range streaming for audio and images.
router.use("/storage/objects", async (req: Request, res: Response) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.sendStatus(405);
    return;
  }
  const objectPath = `/objects${req.path}`;
  await streamObject(req, res, objectPath);
});

export default router;
