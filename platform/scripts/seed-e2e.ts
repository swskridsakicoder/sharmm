import { createHash } from "node:crypto";
import { applyMigrations, query, getDb } from "../src/lib/db";
import { hashPassword } from "../src/lib/auth/password";

const adminAuth = { userId: "00000000-0000-0000-0000-000000000001", role: "admin" };

const adminEmail = process.env.E2E_ADMIN_EMAIL || "e2e-admin@portfolio.local";
const adminPassword = process.env.E2E_ADMIN_PASSWORD || "e2e-admin12345";
const fixturePassword = process.env.E2E_FIXTURE_PASSWORD || "fixture12345";

async function ensureUser(email: string, username: string, name: string, password: string, role: "user" | "admin" = "user") {
  const existing = await query<{ id: string }>("select id from users where email = $1", [email], adminAuth);
  if (!existing.length) {
    await query("select create_account($1::text,$2::text,$3::text,$4::text)", [email, username, name, await hashPassword(password)], adminAuth);
  }
  await query("update users set role = $2, display_name = $3 where email = $1", [email, role, name], adminAuth);
  const row = await query<{ id: string }>("select id from users where email = $1", [email], adminAuth);
  return row[0].id;
}

async function ensureAsset(ownerId: string, kind: string, name: string, bytes: Buffer, mime: string) {
  const checksum = createHash("sha256").update(bytes).digest("hex");
  const existing = await query<{ id: string }>("select id from media_assets where checksum = $1 and owner_id = $2::uuid", [checksum, ownerId], adminAuth);
  if (existing[0]) return existing[0].id;
  const storageKey = `e2e/${checksum.slice(0, 16)}-${name}`;
  const { storeBytes } = await import("../src/lib/storage");
  await storeBytes(storageKey, bytes).catch(() => {});
  const row = await query<{ id: string }>(
    `insert into media_assets(owner_id, kind, storage_key, original_name, mime, size, checksum)
     values ($1::uuid,$2,$3,$4,$5,$6,$7) returning id`,
    [ownerId, kind, storageKey, name, mime, bytes.length, checksum],
    adminAuth,
  );
  return row[0].id;
}

function svg(title: string, bg: string, accent: string) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="750" viewBox="0 0 1200 750">
  <rect width="1200" height="750" fill="${bg}"/>
  <rect x="56" y="56" width="1088" height="638" fill="none" stroke="${accent}" stroke-opacity="0.35"/>
  <text x="72" y="120" fill="${accent}" font-family="Arial, sans-serif" font-size="24" letter-spacing="6">E2E FIXTURE</text>
  <text x="72" y="360" fill="#f3f0e8" font-family="Arial, sans-serif" font-size="72" font-weight="700">${title}</text>
</svg>`);
}

function avatarSvg(title: string, bg: string, accent: string) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${bg}"/>
  <circle cx="256" cy="256" r="150" fill="none" stroke="${accent}" stroke-width="18"/>
  <text x="256" y="276" fill="#f3f0e8" text-anchor="middle" font-family="Arial, sans-serif" font-size="92" font-weight="700">${title.slice(0, 2).toUpperCase()}</text>
</svg>`);
}

function wav(): Buffer {
  const sampleRate = 22050;
  const duration = 1;
  const samples = sampleRate * duration;
  const data = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i += 1) {
    const t = i / sampleRate;
    const value = Math.sin(2 * Math.PI * 220 * t) * 0.2;
    data.writeInt16LE(Math.round(value * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

async function ensureProfile(ownerId: string, input: {
  type: string; category: string; slug: string; name: string; tagline: string; description: string;
  featured?: boolean; cover: Buffer; avatar: Buffer;
}) {
  const existing = await query<{ id: string }>("select id from public_profiles where slug = $1 and type_id = (select id from profile_types where slug = $2)", [input.slug, input.type], adminAuth);
  const coverId = await ensureAsset(ownerId, "image", `${input.slug}-cover.svg`, input.cover, "image/svg+xml");
  const avatarId = await ensureAsset(ownerId, "image", `${input.slug}-avatar.svg`, input.avatar, "image/svg+xml");
  if (existing[0]) return existing[0].id;
  const type = await query<{ id: string }>("select id from profile_types where slug = $1", [input.type], adminAuth);
  const category = await query<{ id: string }>("select id from profile_categories where slug = $1 and type_id = $2::uuid", [input.category, type[0].id], adminAuth);
  const row = await query<{ id: string }>(
    `insert into public_profiles(owner_id,type_id,category_id,slug,name,tagline,description,avatar_asset_id,cover_asset_id,status,featured,published_at)
     values ($1::uuid,$2::uuid,$3::uuid,$4,$5,$6,$7,$8::uuid,$9::uuid,'public',$10,now()) returning id`,
    [ownerId, type[0].id, category[0]?.id ?? null, input.slug, input.name, input.tagline, input.description, avatarId, coverId, input.featured ?? false],
    adminAuth,
  );
  const id = row[0].id;
  await query(`insert into profile_members(profile_id,user_id,role,display_name,position) values ($1::uuid,$2::uuid,'owner',$3,'Владелец') on conflict do nothing`,
    [id, ownerId, input.name], adminAuth);
  return id;
}

async function main() {
  await applyMigrations();

  await ensureUser(adminEmail, "e2e-admin", "Тестовый администратор", adminPassword, "admin");
  const ownerId = await ensureUser("e2e-owner@portfolio.local", "e2e-owner", "E2E Владелец", fixturePassword);
  const readerId = await ensureUser("e2e-reader@portfolio.local", "e2e-reader", "E2E Читатель", fixturePassword);
  await ensureUser("e2e-author@portfolio.local", "e2e-author", "E2E Автор", fixturePassword);

  const companyId = await ensureProfile(ownerId, {
    type: "company", category: "agency", slug: "severnaya-masterskaya", name: "Северная мастерская",
    tagline: "Предметный дизайн и архитектурные объекты", description: "Тестовый публичный профиль компании для E2E.",
    featured: true, cover: svg("Северная мастерская", "#11131a", "#e8c547"), avatar: avatarSvg("СМ", "#2947e3", "#e8c547"),
  });

  const musicianId = await ensureProfile(ownerId, {
    type: "musician", category: "electronic", slug: "tikhiy-signal", name: "Тихий сигнал",
    tagline: "Электронная музыка и звук", description: "Тестовый музыкальный профиль для E2E.",
    cover: svg("Тихий сигнал", "#171923", "#2947e3"), avatar: avatarSvg("ТС", "#11131a", "#2947e3"),
  });

  const projectCount = await query<{ count: string }>("select count(*)::text as count from projects where profile_id = $1::uuid", [companyId], adminAuth);
  if (Number(projectCount[0].count) === 0) {
    for (let i = 0; i < 2; i += 1) {
      const coverId = await ensureAsset(ownerId, "image", `company-project-${i}.svg`, svg(`Проект ${i + 1}`, "#1b2230", "#e8c547"), "image/svg+xml");
      const p = await query<{ id: string }>(
        `insert into projects(profile_id,title,slug,description,kind,body,cover_asset_id,visibility,published_at)
         values ($1::uuid,$2,$3,$4,'case',$5,$6::uuid,'public',now()) returning id`,
        [companyId, `Проект компании ${i + 1}`, `company-project-${i + 1}`, "Описание проекта", "Содержание проекта", coverId],
        adminAuth,
      );
      await query("insert into project_media(project_id,asset_id,kind,position) values ($1::uuid,$2::uuid,'image',0)", [p[0].id, coverId], adminAuth);
    }
  }

  const audioCount = await query<{ count: string }>("select count(*)::text as count from projects where profile_id = $1::uuid", [musicianId], adminAuth);
  if (Number(audioCount[0].count) === 0) {
    const coverId = await ensureAsset(ownerId, "image", `music-project-cover.svg`, svg("Релиз", "#171923", "#2947e3"), "image/svg+xml");
    const audioId = await ensureAsset(ownerId, "audio", `track.wav`, wav(), "audio/wav");
    const p = await query<{ id: string }>(
      `insert into projects(profile_id,title,slug,description,kind,body,cover_asset_id,visibility,published_at)
       values ($1::uuid,$2,$3,$4,'audio',$5,$6::uuid,'public',now()) returning id`,
      [musicianId, "Ночной релиз", "night-release", "Аудио-релиз", "Треклист", coverId],
      adminAuth,
    );
    await query("insert into project_media(project_id,asset_id,kind,position) values ($1::uuid,$2::uuid,'image',0)", [p[0].id, coverId], adminAuth);
    await query("insert into project_media(project_id,asset_id,kind,position) values ($1::uuid,$2::uuid,'audio',1)", [p[0].id, audioId], adminAuth);
  }

  const commentCount = await query<{ count: string }>("select count(*)::text as count from comments where profile_id = $1::uuid", [companyId], adminAuth);
  if (Number(commentCount[0].count) === 0) {
    await query("insert into comments(profile_id,user_id,body) values ($1::uuid,$2::uuid,$3)", [companyId, readerId, "Тестовый комментарий для публичного профиля."], adminAuth);
  }

  console.log(`E2E фикстуры готовы. admin=${adminEmail} owner=e2e-owner@portfolio.local reader=e2e-reader@portfolio.local`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await (await getDb()).close().catch(() => {});
  });
