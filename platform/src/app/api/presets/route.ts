import { NextResponse } from "next/server";
import { presets, presetBytes } from "@/lib/presets";

export async function GET(request: Request) {
  const kind = new URL(request.url).searchParams.get("kind");
  const list = presets
    .filter((preset) => (kind === "avatar" || kind === "cover" ? preset.kind === kind : true))
    .map((preset) => ({ ...preset, url: presetBytes(preset.id)?.toString("utf8") ? `data:image/svg+xml;utf8,${encodeURIComponent(presetBytes(preset.id)!.toString("utf8"))}` : "" }));
  return NextResponse.json({ presets: list });
}