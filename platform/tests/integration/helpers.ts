import { copyFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { hashPassword, hashToken } from "@/lib/auth/password";
import { applyMigrations, getDb, query } from "@/lib/db";
import { addComment, moderateComment, reactToComment, reportContent } from "@/lib/data/comments";
import { toggleFavorite } from "@/lib/data/account";
import { createProfile } from "@/lib/data/profiles";
import { createProject } from "@/lib/data/projects";

export type TestContext = {
  tempDir: string;
  originalCwd: string;
  originalDatabaseUrl: string | undefined;
  adminId: string;
  ownerId: string;
  readerId: string;
  typeId: string;
  secondTypeId: string;
  categoryId: string;
  secondCategoryId: string;
  profileId: string;
  secondProfileId: string;
  hiddenProfileId: string;
  projectId: string;
  commentId: string;
  replyId: string;
  sessionToken: string;
};

export async function setupTestDb(): Promise<TestContext> {
  const originalCwd = process.cwd();
  const originalDatabaseUrl = process.env.DATABASE_URL;
  const tempDir = await mkdtemp(path.join(tmpdir(), "portfolio-vitest-"));
  await mkdir(path.join(tempDir, "db"), { recursive: true });
  await copyFile(path.join(originalCwd, "db", "001_schema.sql"), path.join(tempDir, "db", "001_schema.sql"));
  process.env.DATABASE_URL = "";
  process.env.STORAGE_DRIVER = "LOCAL";
  process.env.STORAGE_DIR = path.join(tempDir, "uploads");
  process.chdir(tempDir);
  await applyMigrations();

  const passwordHash = await hashPassword("password12345");
  async function user(email: string, username: string, name: string) {
    const rows = await query<{ id: string }>(
      "select create_account($1,$2,$3,$4) as id", [email, username, name, passwordHash]);
    return rows[0].id;
  }

  const adminId = await user("admin@test.local", "test-admin", "Тест-администратор");
  const adminAuth = { userId: adminId, role: "admin" };
  await query("update users set role = 'admin' where id = $1::uuid", [adminId], adminAuth);
  const ownerId = await user("owner@test.local", "test-owner", "Тест-владелец");
  const readerId = await user("reader@test.local", "test-reader", "Тест-читатель");

  const typeRows = await query<{ id: string }>(
    `insert into profile_types(slug, name, layout_key, sort_order) values
      ('test-company','Тест-компании','company',1),
      ('test-musician','Тест-музыканты','musician',2)
     returning id`, [], adminAuth);
  const categoryRows = await query<{ id: string }>(
    `insert into profile_categories(type_id, slug, name, sort_order) values
      ($1::uuid,'test-brand','Тест-брендинг',1),
      ($2::uuid,'test-sound','Тест-звук',1)
     returning id`, [typeRows[0].id, typeRows[1].id], adminAuth);

  const base = {
    avatarAssetId: null,
    coverAssetId: null,
    contacts: { email: "hello@test.local", city: "Москва" },
    socials: [],
    links: [],
    details: { specialization: "Тестовая специализация" },
  };

  const profileId = await createProfile(ownerId, {
    ...base, typeId: typeRows[0].id, categoryId: categoryRows[0].id, slug: "alfa-studio", name: "Альфа студия",
    tagline: "Тестовый профиль", description: "Поиск по названию Альфа", status: "public",
    details: { specialization: "Бренд-дизайн", tools: ["Figma", "Illustrator"], services: ["Айдентика"] },
  });
  const secondProfileId = await createProfile(ownerId, {
    ...base, typeId: typeRows[1].id, categoryId: categoryRows[1].id, slug: "beta-sound", name: "Бета саунд",
    tagline: "Музыка", description: "Другой профиль", status: "public",
    details: { genre: "Эмбиент", tools: ["Ableton Live"] },
  });
  const hiddenProfileId = await createProfile(ownerId, {
    ...base, typeId: typeRows[0].id, categoryId: categoryRows[0].id, slug: "gamma-draft", name: "Гамма черновик",
    tagline: "Скрытый", description: "Не должен быть в каталоге", status: "hidden",
  });
  const projectId = await createProject(profileId, ownerId, "user", {
    title: "Тестовый проект", description: "Описание", kind: "case", body: "Текст кейса", result: "Результат",
    externalLinks: [], metadata: {}, visibility: "public", mediaIds: [],
  });
  const commentId = await addComment(profileId, readerId, "Первый тестовый комментарий", null);
  const replyId = await addComment(profileId, ownerId, "Ответ владельца", commentId);
  await reactToComment(commentId, readerId, 1);
  await toggleFavorite(profileId, readerId);
  await reportContent({
    reporterId: readerId, profileId, commentId, reason: "spam", details: "Тестовая жалоба",
  });

  const sessionToken = "vitest-session-token-0123456789";
  await query("select create_session($1::uuid,$2,$3::timestamptz)",
    [ownerId, hashToken(sessionToken), new Date(Date.now() + 60 * 60 * 1000).toISOString()]);

  return {
    tempDir, originalCwd, originalDatabaseUrl, adminId, ownerId, readerId,
    typeId: typeRows[0].id, secondTypeId: typeRows[1].id, categoryId: categoryRows[0].id,
    secondCategoryId: categoryRows[1].id,
    profileId, secondProfileId, hiddenProfileId, projectId, commentId, replyId, sessionToken,
  };
}

export async function teardownTestDb(ctx: TestContext) {
  await (await getDb()).close();
  process.chdir(ctx.originalCwd);
  if (ctx.originalDatabaseUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = ctx.originalDatabaseUrl;
  await rm(ctx.tempDir, { recursive: true, force: true });
}

export { moderateComment };
