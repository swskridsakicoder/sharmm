import { query, transaction, type QueryClient } from "@/lib/db";
import { slugify } from "@/lib/utils";
import type { Project } from "@/types";

export type ProjectInputData = {
  title: string;
  description: string;
  kind: Project["kind"];
  categoryId?: string | null;
  body: string;
  result: string;
  coverAssetId?: string | null;
  externalLinks: { label: string; url: string }[];
  metadata: Record<string, unknown>;
  visibility: "public" | "hidden";
  mediaIds: string[];
};

export async function getProject(id: string, userId: string, role: string) {
  const rows = await query<Project>(
    "select * from projects where id = $1::uuid", [id], { userId, role });
  return rows[0] ?? null;
}

export async function createProject(profileId: string, userId: string, role: string, input: ProjectInputData) {
  return transaction(async (client: QueryClient) => {
    const slug = `${slugify(input.title)}-${Math.random().toString(36).slice(2, 7)}`;
    const rows = await client.query<{ id: string }>(
      `insert into projects(profile_id, title, slug, description, kind, category_id, body, result,
        cover_asset_id, external_links, metadata, visibility, published_at)
       values ($1::uuid,$2,$3,$4,$5,$6::uuid,$7,$8,$9::uuid,$10::jsonb,$11::jsonb,$12,
         case when $12 = 'public' then now() else null end) returning id`,
      [profileId, input.title, slug, input.description, input.kind, input.categoryId || null,
        input.body, input.result, input.coverAssetId || null, JSON.stringify(input.externalLinks),
        JSON.stringify(input.metadata), input.visibility],
    );
    const projectId = rows[0].id;
    for (const [index, assetId] of input.mediaIds.entries()) {
      await client.query(
        `insert into project_media(project_id, asset_id, kind, position)
         select $1::uuid, a.id, a.kind, $3 from media_assets a where a.id = $2::uuid and a.owner_id = $4::uuid`,
        [projectId, assetId, index, userId]);
    }
    return projectId;
  }, { userId, role });
}

export async function updateProject(id: string, userId: string, role: string, input: ProjectInputData) {
  await transaction(async (client: QueryClient) => {
    await client.query(
      `update projects set title=$2, description=$3, kind=$4, category_id=$5::uuid, body=$6, result=$7,
        cover_asset_id=$8::uuid, external_links=$9::jsonb, metadata=$10::jsonb, visibility=$11,
        published_at = case when $11='public' and published_at is null then now() else published_at end,
        updated_at=now() where id=$1::uuid`,
      [id, input.title, input.description, input.kind, input.categoryId || null, input.body, input.result,
        input.coverAssetId || null, JSON.stringify(input.externalLinks), JSON.stringify(input.metadata), input.visibility]);
    await client.query("delete from project_media where project_id = $1::uuid", [id]);
    for (const [index, assetId] of input.mediaIds.entries()) {
      await client.query(
        `insert into project_media(project_id, asset_id, kind, position)
         select $1::uuid, a.id, a.kind, $3 from media_assets a where a.id = $2::uuid and a.owner_id = $4::uuid`,
        [id, assetId, index, userId]);
    }
  }, { userId, role });
}

export async function deleteProject(id: string, userId: string, role: string) {
  await query("delete from projects where id = $1::uuid", [id], { userId, role });
}

export async function getAllProjectsForUser(userId: string, role: string) {
  return query<Project & { profile_name: string; profile_slug: string; type_slug: string }>(
    `select p.*, pp.name as profile_name, pp.slug as profile_slug, t.slug as type_slug
     from projects p join public_profiles pp on pp.id = p.profile_id
     join profile_types t on t.id = pp.type_id
     where pp.owner_id = $1::uuid or $2 = 'admin'
     order by p.updated_at desc limit 200`, [userId, role], { userId, role });
}

export async function getProjectForEdit(id: string, userId: string, role: string) {
  const rows = await query<Project>("select * from projects where id = $1::uuid", [id], { userId, role });
  return rows[0] ?? null;
}

export async function getProjectsForOwner(profileId: string, userId: string, role: string) {
  return query<Project>("select * from projects where profile_id = $1::uuid order by created_at desc",
    [profileId], { userId, role });
}
