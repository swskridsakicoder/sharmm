import { query } from "@/lib/db";
import type { MediaAsset, Notification, ProfileMember, Report } from "@/types";

export async function updateAccount(userId: string, input: {
  displayName: string;
  bio: string;
  avatarAssetId: string | null;
}) {
  await query(
    `update users set display_name = $2, bio = $3, avatar_asset_id = $4::uuid, updated_at = now()
     where id = $1::uuid`,
    [userId, input.displayName, input.bio, input.avatarAssetId],
    { userId, role: "user" },
  );
}

export async function getMediaAssets(userId: string): Promise<MediaAsset[]> {
  return query<MediaAsset>(
    "select * from media_assets where owner_id = $1::uuid order by created_at desc limit 300",
    [userId], { userId, role: "user" });
}

export async function getProfileMembers(profileId: string, userId: string, role: string): Promise<ProfileMember[]> {
  return query<ProfileMember>(
    "select * from profile_members where profile_id = $1::uuid order by sort_order, id",
    [profileId], { userId, role });
}

export async function addProfileMember(input: {
  profileId: string;
  actorId: string;
  actorRole: string;
  memberUserId: string | null;
  displayName: string;
  position: string;
  role: "owner" | "editor";
}) {
  await query(
    `insert into profile_members(profile_id, user_id, role, display_name, position)
     values ($1::uuid,$2::uuid,$3,$4,$5)`,
    [input.profileId, input.memberUserId, input.role, input.displayName, input.position],
    { userId: input.actorId, role: input.actorRole },
  );
}

export async function removeProfileMember(memberId: string, profileId: string, userId: string, role: string) {
  await query("delete from profile_members where id = $1::uuid and profile_id = $2::uuid",
    [memberId, profileId], { userId, role });
}

export async function getModerationComments(adminId: string) {
  return query<{
    id: string; body: string; status: string; created_at: string; author_name: string;
    profile_name: string; profile_slug: string; type_slug: string;
  }>(
    `select c.id, c.body, c.status, c.created_at, u.display_name as author_name,
      p.name as profile_name, p.slug as profile_slug, t.slug as type_slug
     from comments c join users u on u.id = c.user_id
     join public_profiles p on p.id = c.profile_id
     join profile_types t on t.id = p.type_id
     order by c.created_at desc limit 200`, [], { userId: adminId, role: "admin" });
}

export async function getNotifications(userId: string) {
  return query<Notification>(
    "select * from notifications where user_id = $1::uuid order by created_at desc limit 100",
    [userId], { userId, role: "user" });
}

export async function markNotificationRead(id: string, userId: string) {
  await query("update notifications set read_at = now() where id = $1::uuid and user_id = $2::uuid",
    [id, userId], { userId, role: "user" });
}

export async function markAllNotificationsRead(userId: string) {
  await query("update notifications set read_at = now() where user_id = $1::uuid and read_at is null",
    [userId], { userId, role: "user" });
}

export async function getFavoriteProfiles(userId: string) {
  return query<{
    id: string; name: string; slug: string; type_slug: string; description: string;
    avatar_asset_id: string | null; cover_asset_id: string | null; created_at: string;
  }>(
    `select p.id, p.name, p.slug, t.slug as type_slug, p.tagline as description,
      p.avatar_asset_id, p.cover_asset_id, f.created_at
     from favorites f join public_profiles p on p.id = f.profile_id
     join profile_types t on t.id = p.type_id
     where f.user_id = $1::uuid order by f.created_at desc`, [userId], { userId, role: "user" });
}

export async function getFavoriteIds(userId: string): Promise<string[]> {
  const rows = await query<{ profile_id: string }>("select profile_id from favorites where user_id = $1::uuid",
    [userId], { userId, role: "user" });
  return rows.map((row) => row.profile_id);
}

export async function toggleFavorite(profileId: string, userId: string) {
  const existing = await query("select 1 from favorites where user_id = $1::uuid and profile_id = $2::uuid",
    [userId, profileId], { userId, role: "user" });
  if (existing.length) {
    await query("delete from favorites where user_id = $1::uuid and profile_id = $2::uuid",
      [userId, profileId], { userId, role: "user" });
    return false;
  }
  await query("insert into favorites(user_id, profile_id) values ($1::uuid,$2::uuid)",
    [userId, profileId], { userId, role: "user" });
  return true;
}

export async function getReports(adminId: string) {
  return query<Report & { reporter_name: string; comment_body: string; profile_name: string }>(
    `select r.*, u.display_name as reporter_name, c.body as comment_body, p.name as profile_name
     from reports r join users u on u.id = r.reporter_id
     left join comments c on c.id = r.comment_id
     left join public_profiles p on p.id = r.profile_id
     order by r.created_at desc limit 200`, [], { userId: adminId, role: "admin" });
}

export async function resolveReport(id: string, status: "resolved" | "dismissed", adminId: string) {
  await query("update reports set status = $2, resolved_at = now(), resolved_by = $3::uuid where id = $1::uuid",
    [id, status, adminId], { userId: adminId, role: "admin" });
}
