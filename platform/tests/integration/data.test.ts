import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const cookieMock = vi.hoisted(() => {
  const store = new Map<string, string>();
  return {
    set: (name: string, value: string) => { store.set(name, value); },
    get: (name: string) => {
      const value = store.get(name);
      return value === undefined ? undefined : { name, value };
    },
    delete: (name: string) => { store.delete(name); },
    clear: () => { store.clear(); },
  };
});

vi.mock("next/headers", () => ({ cookies: async () => cookieMock }));

import { SESSION_COOKIE } from "@/lib/auth/session";
import { getFavoriteIds, getNotifications, getReports } from "@/lib/data/account";
import { getComments, moderateComment } from "@/lib/data/comments";
import { searchProfiles } from "@/lib/data/catalog";
import { getProfileBySlug, updateProfile } from "@/lib/data/profiles";
import { saveUpload } from "@/lib/storage";
import { setupTestDb, teardownTestDb, type TestContext } from "./helpers";

describe("data layer integration", () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await setupTestDb();
  });

  afterAll(async () => {
    if (ctx) await teardownTestDb(ctx);
  });

  it("filters, sorts and paginates public profiles", async () => {
    cookieMock.set(SESSION_COOKIE, ctx.sessionToken);
    const byName = await searchProfiles({ q: "Альфа", type: "", category: "", sort: "relevant", page: 1, favorite: false });
    expect(byName.total).toBe(1);
    expect(byName.items[0].slug).toBe("alfa-studio");

    const byType = await searchProfiles({ q: "", type: "test-musician", category: "", sort: "new", page: 1, favorite: false });
    expect(byType.items.map((item) => item.slug)).toEqual(["beta-sound"]);

    const all = await searchProfiles({ q: "", type: "", category: "", sort: "new", page: 1, favorite: false });
    expect(all.total).toBe(2);
    expect(all.items.some((item) => item.slug === "gamma-draft")).toBe(false);
  });

  it("respects favorites and profile visibility", async () => {
    cookieMock.set(SESSION_COOKIE, ctx.sessionToken);
    await import("@/lib/data/account").then(({ toggleFavorite }) => toggleFavorite(ctx.profileId, ctx.ownerId));
    const favorites = await searchProfiles({ q: "", type: "", category: "", sort: "relevant", page: 1, favorite: true });
    expect(favorites.items.map((item) => item.slug)).toContain("alfa-studio");

    const ownHidden = await getProfileBySlug("test-company", "gamma-draft");
    expect(ownHidden?.profile.id).toBe(ctx.hiddenProfileId);
    cookieMock.clear();
    expect(await getProfileBySlug("test-company", "gamma-draft")).toBeNull();
  });

  it("builds comment trees, reactions and moderation state", async () => {
    const guestComments = await getComments(ctx.profileId);
    expect(guestComments).toHaveLength(1);
    expect(guestComments[0].replies).toHaveLength(1);
    expect(guestComments[0].likes).toBe(1);

    await moderateComment(ctx.commentId, "hidden", ctx.adminId);
    expect(await getComments(ctx.profileId)).toHaveLength(0);
    const readerComments = await getComments(ctx.profileId, ctx.readerId, "user");
    expect(readerComments.map((comment) => comment.id)).toContain(ctx.commentId);
    expect(readerComments.find((comment) => comment.id === ctx.commentId)?.status).toBe("hidden");

    await moderateComment(ctx.commentId, "visible", ctx.adminId);
    expect(await getComments(ctx.profileId, ctx.readerId, "user")).toHaveLength(1);
  });

  it("creates notifications and exposes reports to admins", async () => {
    const notifications = await getNotifications(ctx.ownerId);
    expect(notifications.some((item) => item.type === "profile_comment")).toBe(true);
    const reports = await getReports(ctx.adminId);
    expect(reports.some((item) => item.comment_id === ctx.commentId && item.status === "open")).toBe(true);
    expect(await getFavoriteIds(ctx.readerId)).toContain(ctx.profileId);
  });

  it("keeps the profile address fixed and checks category ownership", async () => {
    cookieMock.set(SESSION_COOKIE, ctx.sessionToken);
    const found = await getProfileBySlug("test-company", "alfa-studio");
    expect(found).not.toBeNull();
    const profile = found!.profile;

    const input = {
      typeId: profile.type_id,
      categoryId: profile.category_id,
      slug: "changed-address",
      name: profile.name,
      tagline: profile.tagline,
      description: profile.description,
      details: profile.details,
      avatarAssetId: profile.avatar_asset_id,
      coverAssetId: profile.cover_asset_id,
      contacts: profile.contacts,
      socials: profile.socials,
      links: profile.links,
      status: profile.status,
    };

    await updateProfile(ctx.profileId, ctx.ownerId, "user", input);
    const after = await getProfileBySlug("test-company", "alfa-studio");
    expect(after?.profile.slug).toBe("alfa-studio");
    expect(after?.profile.id).toBe(ctx.profileId);

    await expect(updateProfile(ctx.profileId, ctx.ownerId, "user", {
      ...input,
      typeId: ctx.typeId,
      categoryId: ctx.secondCategoryId,
    })).rejects.toThrow(/Категория не относится к выбранному типу/i);
  });

  it("finds profiles by specialization, tools, type and project text", async () => {
    cookieMock.clear();
    const query = (q: string) => searchProfiles({ q, type: "", category: "", sort: "relevant", page: 1, favorite: false });

    expect((await query("Бренд-дизайн")).items.map((item) => item.slug)).toEqual(["alfa-studio"]);
    expect((await query("Ableton Live")).items.map((item) => item.slug)).toEqual(["beta-sound"]);
    expect((await query("тест-музыканты")).items.map((item) => item.slug)).toEqual(["beta-sound"]);
    expect((await query("Тест-владелец")).total).toBe(2);
    expect((await query("эмбиент саунд")).items.map((item) => item.slug)).toEqual(["beta-sound"]);
    expect((await query("Текст кейса")).items.map((item) => item.slug)).toContain("alfa-studio");
  });

  it("rejects uploaded files with a fake MIME signature", async () => {
    const file = new File([Buffer.from("this is not a png")], "fake.png", { type: "image/png" });
    await expect(saveUpload(file, "image", ctx.ownerId)).rejects.toThrow(/Содержимое файла не соответствует типу/i);
  });
});
