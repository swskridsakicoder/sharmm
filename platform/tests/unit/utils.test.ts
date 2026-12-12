import { describe, expect, it } from "vitest";
import { formatBytes, formatCount, formatDate, safeNext, slugify } from "@/lib/utils";

describe("utils", () => {
  it("slugifies Cyrillic names", () => {
    expect(slugify("Северная Мастерская")).toBe("severnaya-masterskaya");
    expect(slugify("3D / Арт & Дизайн")).toBe("3d-art-dizayn");
  });

  it("formats counts and bytes", () => {
    expect(formatCount(999)).toBe("999");
    expect(formatCount(1500)).toBe("1.5 тыс.");
    expect(formatBytes(512)).toBe("512 Б");
    expect(formatBytes(2 * 1024 * 1024)).toBe("2 МБ");
  });

  it("formats dates in Russian", () => {
    expect(formatDate("2026-01-05T12:00:00Z")).toContain("2026");
  });

  it("rejects unsafe redirects", () => {
    expect(safeNext("/dashboard/favorites")).toBe("/dashboard/favorites");
    expect(safeNext("//evil.example")).toBe("/dashboard");
    expect(safeNext("https://evil.example")).toBe("/dashboard");
  });
});
