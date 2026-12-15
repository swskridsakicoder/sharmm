import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { PutObjectCommand, GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { query } from "@/lib/db";
import type { MediaAsset } from "@/types";

export type MediaKind = "image" | "audio" | "video" | "model" | "file";

const limits: Record<MediaKind, { mime: string[]; ext: string }> = {
  image: { mime: ["image/png", "image/jpeg", "image/webp", "image/gif"], ext: "img" },
  audio: { mime: ["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/ogg", "audio/mp4", "audio/flac"], ext: "audio" },
  video: { mime: ["video/mp4", "video/webm", "video/quicktime"], ext: "video" },
  model: { mime: ["model/gltf-binary", "application/octet-stream"], ext: "glb" },
  file: { mime: ["application/pdf", "application/zip", "text/plain", "application/json"], ext: "file" },
};

const maxUploadMb = () => Math.max(1, Number(process.env.MAX_UPLOAD_MB || (process.env.VERCEL ? 4 : 80)));
const maxBytes = () => maxUploadMb() * 1024 * 1024;

function assertRemoteStorage() {
  if (process.env.VERCEL && process.env.STORAGE_DRIVER !== "S3") {
    throw new Error("STORAGE_DRIVER=S3 обязателен на Vercel: локальный диск не сохраняет файлы между запросами.");
  }
}

function matchesSignature(kind: MediaKind, mime: string, bytes: Buffer): boolean {
  const hex = bytes.subarray(0, 12).toString("hex");
  const text = bytes.subarray(0, 12).toString("latin1");
  switch (mime) {
    case "image/png": return hex.startsWith("89504e470d0a1a0a");
    case "image/jpeg": return hex.startsWith("ffd8ff");
    case "image/webp": return text.startsWith("RIFF") && text.slice(8, 12) === "WEBP";
    case "image/gif": return text.startsWith("GIF8");
    case "audio/mpeg":
    case "audio/mp3": return text.startsWith("ID3") || hex.startsWith("fffb") || hex.startsWith("fff3");
    case "audio/wav":
    case "audio/x-wav": return text.startsWith("RIFF") && text.slice(8, 12) === "WAVE";
    case "audio/ogg": return text.startsWith("OggS");
    case "audio/mp4":
    case "video/mp4":
    case "video/quicktime": return text.slice(4, 8) === "ftyp";
    case "audio/flac": return text.startsWith("fLaC");
    case "video/webm": return hex.startsWith("1a45dfa3");
    case "model/gltf-binary": return text.startsWith("glTF");
    case "application/pdf": return text.startsWith("%PDF");
    case "application/zip": return text.startsWith("PK");
    case "text/plain":
    case "application/json":
    case "application/octet-stream": return true;
    default: return false;
  }
}

function imageDimensions(bytes: Buffer, mime: string): { width: number | null; height: number | null } {
  if (mime === "image/png" && bytes.length > 24) {
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (mime === "image/jpeg") {
    let offset = 2;
    while (offset < bytes.length - 9) {
      if (bytes[offset] !== 0xff) { offset += 1; continue; }
      const marker = bytes[offset + 1];
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
        return { width: bytes.readUInt16BE(offset + 7), height: bytes.readUInt16BE(offset + 5) };
      }
      if (marker === 0xd8 || marker === 0xd9) { offset += 2; continue; }
      offset += 2 + bytes.readUInt16BE(offset + 2);
    }
  }
  if (mime === "image/webp" && textStarts(bytes, "VP8X")) {
    return { width: 1 + bytes.readUIntLE(24, 3), height: 1 + bytes.readUIntLE(27, 3) };
  }
  if (mime === "image/gif" && bytes.length >= 10) {
    return { width: bytes.readUInt16LE(6), height: bytes.readUInt16LE(8) };
  }
  return { width: null, height: null };
}

function textStarts(bytes: Buffer, value: string) {
  return bytes.subarray(0, 40).toString("latin1").includes(value);
}

let s3: S3Client | null = null;
function s3Config() {
  return {
    endpoint: process.env.S3_ENDPOINT || process.env.AWS_ENDPOINT_URL_S3 || process.env.AWS_ENDPOINT_URL || undefined,
    region: process.env.S3_REGION || process.env.AWS_REGION || "us-east-1",
    bucket: process.env.S3_BUCKET || process.env.AWS_BUCKET_NAME,
    accessKeyId: process.env.S3_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY,
  };
}
function getS3() {
  if (!s3) {
    const config = s3Config();
    s3 = new S3Client({
      endpoint: config.endpoint,
      region: config.region,
      forcePathStyle: Boolean(config.endpoint),
      credentials: config.accessKeyId
        ? { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey || "" }
        : undefined,
    });
  }
  return s3;
}

function localPath(key: string) {
  const root = path.resolve(process.cwd(), process.env.STORAGE_DIR || ".data/uploads");
  return path.join(root, key);
}

export async function storeBytes(key: string, bytes: Buffer): Promise<void> {
  assertRemoteStorage();
  if (process.env.STORAGE_DRIVER === "S3") {
    const bucket = s3Config().bucket;
    if (!bucket) throw new Error("S3_BUCKET не задан");
    await getS3().send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: bytes }));
    return;
  }
  const target = localPath(key);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes, { flag: "wx" });
}

export async function readBytes(key: string): Promise<Buffer> {
  assertRemoteStorage();
  if (process.env.STORAGE_DRIVER === "S3") {
    const bucket = s3Config().bucket;
    if (!bucket) throw new Error("S3_BUCKET не задан");
    const result = await getS3().send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    const chunks: Buffer[] = [];
    for await (const chunk of result.Body as AsyncIterable<Uint8Array>) chunks.push(Buffer.from(chunk));
    return Buffer.concat(chunks);
  }
  return readFile(localPath(key));
}

export async function saveUpload(file: File, requestedKind: MediaKind, ownerId: string): Promise<MediaAsset> {
  if (file.size > maxBytes()) throw new Error(`Файл больше лимита ${maxUploadMb()} МБ`);
  const mime = file.type.toLowerCase();
  const config = limits[requestedKind];
  if (!config.mime.includes(mime)) throw new Error("Неподдерживаемый тип файла");
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!matchesSignature(requestedKind, mime, bytes)) throw new Error("Содержимое файла не соответствует типу");
  const extension = mime.split("/")[1]?.replace("x-wav", "wav").replace("mpeg", "mp3") || config.ext;
  const key = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${extension}`;
  await storeBytes(key, bytes);
  const dimensions = requestedKind === "image" ? imageDimensions(bytes, mime) : { width: null, height: null };
  const rows = await query<MediaAsset>(
    `insert into media_assets(owner_id, kind, storage_key, original_name, mime, size, width, height, checksum)
     values ($1::uuid, $2, $3, $4, $5, $6, $7, $8, $9) returning *`,
    [ownerId, requestedKind, key, file.name.slice(0, 200), mime, bytes.length, dimensions.width, dimensions.height,
      createHash("sha256").update(bytes).digest("hex")],
    { userId: ownerId, role: "user" },
  );
  return rows[0];
}

export async function deleteAsset(asset: MediaAsset, ownerId: string): Promise<void> {
  assertRemoteStorage();
  await query("delete from media_assets where id = $1::uuid", [asset.id], { userId: ownerId, role: "user" });
  if (process.env.STORAGE_DRIVER === "S3") {
    const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");
    await getS3().send(new DeleteObjectCommand({ Bucket: s3Config().bucket, Key: asset.storage_key }));
  } else {
    const { unlink } = await import("node:fs/promises");
    await unlink(localPath(asset.storage_key)).catch(() => {});
  }
}
