import { randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

import { db, mediaUploadsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { Request, Response } from "express";

import { appConfig } from "../env";

const OBJECT_PREFIX = "/objects/uploads/";
const SAFE_OBJECT = /^\/objects\/uploads\/[A-Za-z0-9._-]+$/;

const EXTENSION_BY_TYPE: Record<string, string> = {
  "audio/mpeg": ".mp3",
  "audio/wav": ".wav",
  "audio/ogg": ".ogg",
  "audio/webm": ".webm",
  "audio/mp4": ".m4a",
  "audio/aac": ".aac",
  "audio/flac": ".flac",
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
  "image/gif": ".gif",
};

/**
 * Browsers and operating systems disagree on MIME types for the same container
 * (an .m4a file is reported as audio/mp4, audio/x-m4a, audio/m4a or even with an
 * empty type). Map every known alias to the canonical type we store and serve.
 */
const CONTENT_TYPE_ALIASES: Record<string, string> = {
  "audio/mp3": "audio/mpeg",
  "audio/x-mp3": "audio/mpeg",
  "audio/mpeg3": "audio/mpeg",
  "audio/x-m4a": "audio/mp4",
  "audio/m4a": "audio/mp4",
  "audio/x-mp4": "audio/mp4",
  "audio/wave": "audio/wav",
  "audio/x-wav": "audio/wav",
  "audio/vnd.wave": "audio/wav",
  "audio/x-flac": "audio/flac",
  "audio/x-aac": "audio/aac",
  "image/jpg": "image/jpeg",
  "image/pjpeg": "image/jpeg",
};

export function normalizeContentType(contentType: string): string {
  const base = contentType.split(";")[0]?.trim().toLowerCase() ?? "";
  return CONTENT_TYPE_ALIASES[base] ?? base;
}

const TYPE_BY_EXTENSION: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".webm": "audio/webm",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".flac": "audio/flac",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
};

export function extensionFor(contentType: string, fileName: string): string {
  const byType = EXTENSION_BY_TYPE[normalizeContentType(contentType)];
  if (byType) return byType;
  const byName = path.extname(fileName).toLowerCase();
  if (byName && /^\.[a-z0-9]{1,8}$/.test(byName)) return byName;
  return contentType.startsWith("image/") ? ".img" : ".bin";
}

/** Allowlist of MIME types that are safe to store and serve back to browsers. */
export function isAllowedContentType(contentType: string): boolean {
  return Boolean(EXTENSION_BY_TYPE[normalizeContentType(contentType)]);
}

export function createObjectPath(contentType: string, fileName: string): string {
  return `${OBJECT_PREFIX}${randomUUID()}${extensionFor(contentType, fileName)}`;
}

function resolveObjectPath(objectPath: string): string {
  if (!SAFE_OBJECT.test(objectPath)) {
    throw new Error("Invalid object path");
  }
  const root = path.resolve(appConfig.storageDir);
  const file = path.resolve(
    path.join(root, objectPath.slice(OBJECT_PREFIX.length)),
  );
  const relative = path.relative(root, file);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error("Object path escapes storage root");
  }
  return file;
}

export async function saveUpload(
  objectPath: string,
  req: Request,
  maxBytes = appConfig.maxUploadBytes,
): Promise<number> {
  const file = resolveObjectPath(objectPath);
  await mkdir(path.dirname(file), { recursive: true });

  let bytes = 0;
  const limiter = new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      bytes += chunk.length;
      if (bytes > maxBytes) {
        callback(new Error("UPLOAD_TOO_LARGE"));
        return;
      }
      callback(null, chunk);
    },
  });

  try {
    await pipeline(req, limiter, createWriteStream(file, { flags: "w" }));
    return bytes;
  } catch (error) {
    await rm(file, { force: true }).catch(() => undefined);
    throw error;
  }
}

export async function deleteObject(objectPath: string): Promise<void> {
  try {
    await rm(resolveObjectPath(objectPath), { force: true });
  } catch {
    // Ignore invalid / already removed objects.
  }
}

function parseRange(
  range: string | undefined,
  size: number,
): { start: number; end: number } | "invalid" | null {
  if (!range) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!match) return "invalid";

  const [, rawStart, rawEnd] = match;
  let start: number;
  let end: number;

  if (!rawStart && !rawEnd) return "invalid";
  if (!rawStart) {
    const suffix = Number(rawEnd);
    if (!Number.isFinite(suffix) || suffix <= 0) return "invalid";
    start = Math.max(size - suffix, 0);
    end = size - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd ? Number(rawEnd) : size - 1;
  }

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    end < start ||
    start >= size
  ) {
    return "invalid";
  }

  return { start, end: Math.min(end, size - 1) };
}

export async function streamObject(
  req: Request,
  res: Response,
  objectPath: string,
): Promise<void> {
  let file: string;
  try {
    file = resolveObjectPath(objectPath);
  } catch {
    res.status(400).json({ error: "Invalid object path" });
    return;
  }

  let info;
  try {
    info = await stat(file);
  } catch {
    res.status(404).json({ error: "Not found" });
    return;
  }
  if (!info.isFile()) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const [upload] = await db
    .select({
      contentType: mediaUploadsTable.contentType,
      ownerId: mediaUploadsTable.ownerId,
      publishedAt: mediaUploadsTable.publishedAt,
    })
    .from(mediaUploadsTable)
    .where(eq(mediaUploadsTable.objectPath, objectPath))
    .limit(1);

  const isPrivate = Boolean(upload && !upload.publishedAt);
  const isOwner = Boolean(upload && req.user?.id === upload.ownerId);

  // Uploaded-but-unpublished media is a draft: the UUID URL is unguessable,
  // but it must still only be readable by its owner.
  if (isPrivate && !isOwner) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  // Never trust a stored type that is outside the allowlist.
  const storedType = upload?.contentType
    ? normalizeContentType(upload.contentType)
    : "";
  const contentType =
    (storedType && isAllowedContentType(storedType) ? storedType : undefined) ??
    TYPE_BY_EXTENSION[path.extname(file).toLowerCase()] ??
    "application/octet-stream";

  const downloadName = path
    .basename(file)
    .replace(/[^A-Za-z0-9._-]/g, "_");

  res.setHeader("Content-Type", contentType);
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader(
    "Cache-Control",
    isPrivate ? "private, no-store" : "public, max-age=31536000, immutable",
  );
  res.setHeader("Content-Disposition", `inline; filename="${downloadName}"`);
  res.setHeader("Last-Modified", info.mtime.toUTCString());
  res.setHeader("X-Content-Type-Options", "nosniff");
  // Even if a media file were misinterpreted as a document, it cannot run.
  res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");

  const range = parseRange(req.headers.range, info.size);

  if (range === "invalid") {
    res.status(416);
    res.setHeader("Content-Range", `bytes */${info.size}`);
    res.end();
    return;
  }

  if (range) {
    const { start, end } = range;
    res.status(206);
    res.setHeader("Content-Range", `bytes ${start}-${end}/${info.size}`);
    res.setHeader("Content-Length", String(end - start + 1));
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    await pipeFile(req, res, createReadStream(file, { start, end }));
    return;
  }

  res.status(200);
  res.setHeader("Content-Length", String(info.size));
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  await pipeFile(req, res, createReadStream(file));
}

async function pipeFile(
  req: Request,
  res: Response,
  stream: NodeJS.ReadableStream,
): Promise<void> {
  try {
    await pipeline(stream, res);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "ERR_STREAM_PREMATURE_CLOSE") {
      req.log?.error({ err: error }, "Failed to stream object");
    }
    if (!res.writableEnded) res.destroy();
  }
}
