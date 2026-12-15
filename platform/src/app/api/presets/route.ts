import { NextResponse } from "next/server";
import { presets } from "@/lib/presets";

export async function GET(request: Request) {
  const kind = new URL(request.url).searchParams.get("kind");
  return NextResponse.json({
    presets: presets
      .filter((preset) => !kind || preset.kind === kind)
      .map((preset) => ({ ...preset, url: `/presets/${preset.path}` })),
  });
}
