import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { readBytes } from "@/lib/storage";
import { getAuthContext } from "@/lib/auth/session";
import type { MediaAsset } from "@/types";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await getAuthContext();
  const rows = await query<MediaAsset>("select * from media_assets where id = $1::uuid", [id], auth);
  const asset = rows[0];
  if (!asset) return new NextResponse("Not found", { status: 404 });
  try {
    const bytes = await readBytes(asset.storage_key);
    const range = _request.headers.get("range");
    const headers: Record<string, string> = {
      "Content-Type": asset.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `inline; filename="${asset.original_name.replace(/["\r\n]/g, "")}"`,
    };
    if (asset.mime === "image/svg+xml") headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'";
    if (range) {
      const match = /bytes=(\d+)-(\d*)/.exec(range);
      if (match) {
        const start = Number(match[1]);
        const end = match[2] ? Math.min(Number(match[2]), bytes.length - 1) : bytes.length - 1;
        if (start < bytes.length && end >= start) {
          headers["Content-Range"] = `bytes ${start}-${end}/${bytes.length}`;
          headers["Accept-Ranges"] = "bytes";
          headers["Content-Length"] = String(end - start + 1);
          return new NextResponse(bytes.subarray(start, end + 1) as unknown as BodyInit, { status: 206, headers });
        }
      }
    }
    headers["Content-Length"] = String(bytes.length);
    return new NextResponse(bytes as unknown as BodyInit, { headers });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
