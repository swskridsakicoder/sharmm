import { query, transaction, type QueryClient } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/session";
import { slugify } from "@/lib/utils";
import type { ProfileCard, ProfileCategory, ProfileMember, ProfileType, Project } from "@/types";
import type { AuthContext } from "@/lib/db";

const profileColumnNames = [
  "id", "owner_id", "type_id", "category_id", "slug", "name", "tagline", "description", "details",
  "avatar_asset_id", "cover_asset_id", "contacts", "socials", "links", "status", "featured",
  "published_at", "created_at", "updated_at", "type_slug", "type_name", "layout_key",
  "category_slug", "category_name", "owner_username", "owner_name", "project_count", "comment_count",
  "favorite_count",
];

/** Колонки profile_card_view с необязательным префиксом таблицы. Один список на весь проект. */
export function profileColumns(alias = ""): string {
  const prefix = alias ? `${alias}.` : "";
  return profileColumnNames.map((name) => `${prefix}${name}`).join(", ");
}

const profileFields = profileColumns();

/** Приводит строку из БД к полному ProfileCard: jsonb-пустоты и счётчики. */
export function normalizeProfile(row: Record<string, unknown>): ProfileCard {
  return {
    ...(row as unknown as ProfileCard),
    details: (row.details as ProfileCard["details"]) ?? {},
    contacts: (row.contacts as Record<string, string>) ?? {},
    socials: (row.socials as ProfileCard["socials"]) ?? [],
    links: (row.links as ProfileCard["links"]) ?? [],
    project_count: Number(row.project_count ?? 0),
    comment_count: Number(row.comment_count ?? 0),
    favorite_count: Number(row.favorite_count ?? 0),
  };
}

/** Проверяет, что пользователь владеет профилем или является администратором. */
export async function canEditProfile(profileId: string, userId: string, role: string): Promise<boolean> {
  const rows = await query<{ owner_id: string }>(
    "select owner_id from public_profiles where id = $1::uuid",
    [profileId],
    { userId, role },
  );
  return Boolean(rows[0] && (rows[0].owner_id === userId || role === "admin"));
}

export async function getProfileTypes(): Promise<ProfileType[]> {
  return query<ProfileType>("select * from profile_types order by sort_order, name");
}

export async function getProfileCategories(): Promise<ProfileCategory[]> {
  return query<ProfileCategory>("select * from profile_categories order by sort_order, name");
}

export async function getProjectCategories(): Promise<{ id: string; name: string; slug: string }[]> {
  return query<{ id: string; name: string; slug: string }>("select id, name, slug from categories order by sort_order, name");
}

export async function getProjectsForProfile(profileId: string, auth: AuthContext): Promise<Project[]> {
  const rows = await query<Project>(
    `select p.*,
      coalesce(json_agg(json_build_object(
        'id', pm.id, 'project_id', pm.project_id, 'asset_id', pm.asset_id, 'kind', pm.kind,
        'position', pm.position, 'metadata', pm.metadata,
        'asset', json_build_object(
          'id', a.id, 'owner_id', a.owner_id, 'kind', a.kind, 'storage_key', a.storage_key,
          'original_name', a.original_name, 'mime', a.mime, 'size', a.size,
          'width', a.width, 'height', a.height, 'duration', a.duration,
          'checksum', a.checksum, 'created_at', a.created_at
        )
      ) order by pm.position) filter (where pm.id is not null), '[]'::json) as media
     from projects p
     left join project_media pm on pm.project_id = p.id
     left join media_assets a on a.id = pm.asset_id
     where p.profile_id = $1::uuid
     group by p.id
     order by p.published_at desc nulls last, p.created_at desc`,
    [profileId],
    auth,
  );
  return rows.map((row) => ({
    ...row,
    media: (row.media as Project["media"]) ?? [],
    external_links: (row.external_links as Project["external_links"]) ?? [],
  }));
}

async function loadProfileProjects(profileId: string, auth: AuthContext) {
  const [projects, members] = await Promise.all([
    getProjectsForProfile(profileId, auth),
    query<ProfileMember>(
      "select * from profile_members where profile_id = $1::uuid order by sort_order, id",
      [profileId],
      auth,
    ),
  ]);
  return { projects, members };
}

export async function getProfileBySlug(kind: string, slug: string) {
  const auth = await getAuthContext();
  const rows = await query<ProfileCard>(
    `select ${profileFields} from profile_card_view where type_slug = $1::text and slug = $2::text`,
    [kind, slug],
    auth,
  );
  const profile = rows[0] ? normalizeProfile(rows[0]) : null;
  if (!profile) return null;
  if (profile.status !== "public") {
    if (!auth || (auth.userId !== profile.owner_id && auth.role !== "admin")) return null;
  }
  return { profile, ...(await loadProfileProjects(profile.id, auth)) };
}

export async function getOwnedProfile(profileId: string) {
  const auth = await getAuthContext();
  if (!auth) return null;
  const rows = await query<ProfileCard>(
    `select ${profileFields} from profile_card_view where id = $1::uuid`, [profileId], auth);
  const profile = rows[0] ? normalizeProfile(rows[0]) : null;
  if (!profile || (profile.owner_id !== auth.userId && auth.role !== "admin")) return null;
  return { profile, ...(await loadProfileProjects(profile.id, auth)) };
}

export async function getUserProfiles(userId: string): Promise<ProfileCard[]> {
  const auth = await getAuthContext();
  const rows = await query<ProfileCard>(
    `select ${profileFields} from profile_card_view where owner_id = $1::uuid order by updated_at desc`,
    [userId],
    auth,
  );
  return rows.map(normalizeProfile);
}

export type ProfileInputData = {
  typeId: string;
  categoryId?: string | null;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  details: ProfileCard["details"];
  avatarAssetId?: string | null;
  coverAssetId?: string | null;
  contacts: Record<string, string>;
  socials: { label: string; url: string }[];
  links: { label: string; url: string }[];
  status: "draft" | "public" | "hidden";
};

async function assertCategoryMatchesType(typeId: string, categoryId?: string | null) {
  if (!categoryId) return null;
  const rows = await query<{ id: string }>(
    "select id from profile_categories where id = $1::uuid and type_id = $2::uuid",
    [categoryId, typeId],
  );
  if (!rows[0]) throw new Error("Категория не относится к выбранному типу профиля");
  return categoryId;
}

export async function createProfile(userId: string, input: ProfileInputData) {
  const slug = slugify(input.slug);
  const categoryId = await assertCategoryMatchesType(input.typeId, input.categoryId);
  return transaction(async (client: QueryClient) => {
    const rows = await client.query<{ id: string }>(
      `insert into public_profiles(
        owner_id, type_id, category_id, slug, name, tagline, description, details,
        avatar_asset_id, cover_asset_id, contacts, socials, links, status, published_at
      ) values ($1::uuid,$2::uuid,$3::uuid,$4,$5,$6,$7,$8::jsonb,$9::uuid,$10::uuid,$11::jsonb,$12::jsonb,$13::jsonb,$14,
        case when $14 = 'public' then now() else null end)
      returning id`,
      [userId, input.typeId, categoryId, slug, input.name, input.tagline, input.description,
        JSON.stringify(input.details), input.avatarAssetId || null, input.coverAssetId || null,
        JSON.stringify(input.contacts), JSON.stringify(input.socials), JSON.stringify(input.links), input.status],
    );
    const profileId = rows[0].id;
    await client.query(
      `insert into profile_members(profile_id, user_id, role, display_name, position)
       values ($1::uuid, $2::uuid, 'owner', $3, 'Владелец')`,
      [profileId, userId, input.name],
    );
    return profileId;
  }, { userId, role: "user" });
}

export async function updateProfile(profileId: string, userId: string, role: string, input: ProfileInputData) {
  const categoryId = await assertCategoryMatchesType(input.typeId, input.categoryId);
  await query(
    `update public_profiles set
      type_id = $2::uuid, category_id = $3::uuid, name = $4, tagline = $5, description = $6,
      details = $7::jsonb, avatar_asset_id = $8::uuid, cover_asset_id = $9::uuid,
      contacts = $10::jsonb, socials = $11::jsonb, links = $12::jsonb, status = $13,
      published_at = case when $13 = 'public' and published_at is null then now() else published_at end,
      updated_at = now()
     where id = $1::uuid`,
    [profileId, input.typeId, categoryId, input.name, input.tagline,
      input.description, JSON.stringify(input.details), input.avatarAssetId || null, input.coverAssetId || null,
      JSON.stringify(input.contacts), JSON.stringify(input.socials), JSON.stringify(input.links), input.status],
    { userId, role },
  );
}

export async function setProfileStatus(profileId: string, status: "draft" | "public" | "hidden", userId: string, role: string) {
  await query(
    `update public_profiles set status = $2,
      published_at = case when $2 = 'public' and published_at is null then now() else published_at end,
      updated_at = now() where id = $1::uuid`,
    [profileId, status],
    { userId, role },
  );
}

export async function deleteProfile(profileId: string, userId: string, role: string) {
  await query("delete from public_profiles where id = $1::uuid", [profileId], { userId, role });
}

export async function getFeaturedProfiles(limit = 6) {
  const rows = await query<ProfileCard>(
    `select ${profileFields} from profile_card_view
     where status = 'public' and featured order by published_at desc limit $1`, [limit]);
  return rows.map(normalizeProfile);
}

export async function getRecentProfiles(limit = 8) {
  const rows = await query<ProfileCard>(
    `select ${profileFields} from profile_card_view
     where status = 'public' order by published_at desc nulls last, created_at desc limit $1`, [limit]);
  return rows.map(normalizeProfile);
}

export async function getProfilesByType(typeSlug: string, limit = 6) {
  const rows = await query<ProfileCard>(
    `select ${profileFields} from profile_card_view
     where status = 'public' and type_slug = $1 order by published_at desc limit $2`, [typeSlug, limit]);
  return rows.map(normalizeProfile);
}



export async function getPopularProjects(limit = 6) {
  return query<Project & { profile_name: string; profile_slug: string; type_slug: string }>(
    `select p.*, pp.name as profile_name, pp.slug as profile_slug, pt.slug as type_slug
     from projects p
     join public_profiles pp on pp.id = p.profile_id and pp.status = 'public'
     join profile_types pt on pt.id = pp.type_id
     where p.visibility = 'public'
     order by p.published_at desc nulls last, p.created_at desc limit $1`, [limit]);
}

export async function getDiscussedComments(limit = 3) {
  return query<{
    id: string; body: string; created_at: string; author_name: string; profile_id: string;
    profile_name: string; profile_slug: string; type_slug: string; likes: number;
  }>(
    `select c.id, c.body, c.created_at, u.display_name as author_name,
      pp.id as profile_id, pp.name as profile_name, pp.slug as profile_slug, pt.slug as type_slug,
      (select count(*)::int from comment_reactions cr where cr.comment_id = c.id and cr.value = 1) as likes
     from comments c
     join users u on u.id = c.user_id
     join public_profiles pp on pp.id = c.profile_id and pp.status = 'public'
     join profile_types pt on pt.id = pp.type_id
     where c.status = 'visible' and c.parent_id is null
     order by likes desc, c.created_at desc limit $1`, [limit]);
}
