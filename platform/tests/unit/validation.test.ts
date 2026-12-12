import { describe, expect, it } from "vitest";
import {
  catalogSchema, commentSchema, profileSchema, projectSchema, registerSchema, reportSchema,
} from "@/lib/validation";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

const uuid = "11111111-1111-4111-8111-111111111111";

describe("validation", () => {
  it("accepts valid registration data", () => {
    const parsed = registerSchema.parse({
      email: "Artist@Example.COM",
      username: "artist_01",
      displayName: "Художник",
      password: "password123",
    });
    expect(parsed.email).toBe("artist@example.com");
    expect(parsed.username).toBe("artist_01");
  });

  it("rejects unsafe usernames and short passwords", () => {
    expect(registerSchema.safeParse({ email: "a@b.co", username: "bad name", displayName: "A", password: "123" }).success).toBe(false);
  });

  it("applies profile defaults", () => {
    const parsed = profileSchema.parse({ typeId: uuid, slug: "my-profile", name: "Профиль" });
    expect(parsed.status).toBe("draft");
    expect(parsed.details.tools).toEqual([]);
    expect(parsed.socials).toEqual([]);
  });

  it("rejects invalid profile addresses", () => {
    expect(profileSchema.safeParse({ typeId: uuid, slug: "bad slug!", name: "X" }).success).toBe(false);
  });

  it("validates project media and links", () => {
    const parsed = projectSchema.parse({
      title: "Работа",
      mediaIds: [uuid],
      externalLinks: [{ label: "Сайт", url: "https://example.com" }],
    });
    expect(parsed.kind).toBe("image");
    expect(parsed.visibility).toBe("public");
    expect(parsed.externalLinks).toHaveLength(1);
  });

  it("rejects invalid external links", () => {
    expect(projectSchema.safeParse({ title: "X", externalLinks: [{ label: "X", url: "not-a-url" }] }).success).toBe(false);
  });

  it("validates comments, reports and catalog params", () => {
    expect(commentSchema.parse({ profileId: uuid, body: "  текст  " }).body).toBe("текст");
    expect(reportSchema.parse({ commentId: uuid, reason: "spam" }).details).toBe("");
    expect(catalogSchema.parse({ page: "2", sort: "new" })).toMatchObject({ page: 2, sort: "new" });
    expect(catalogSchema.safeParse({ sort: "unknown" }).success).toBe(false);
  });
});

describe("password hashing", () => {
  it("verifies correct password and rejects wrong one", async () => {
    const hash = await hashPassword("correct horse battery staple");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("correct horse battery staple", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);
  });
});
