import { query } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/session";
import type { ProfileCard } from "@/types";

export type CatalogParams = {
  q: string;
  type: string;
  category: string;
  sort: "relevant" | "popular" | "new" | "discussed";
  page: number;
  favorite: boolean;
};

const fields = `v.id, v.owner_id, v.type_id, v.category_id, v.slug, v.name, v.tagline, v.description, v.details,
  v.avatar_asset_id, v.cover_asset_id, v.contacts, v.socials, v.links, v.status, v.featured,
  v.published_at, v.created_at, v.updated_at, v.type_slug, v.type_name, v.layout_key, v.category_slug, v.category_name,
  v.owner_username, v.owner_name, v.project_count, v.comment_count, v.favorite_count`;

const searchBlob = `concat_ws(' ',
  v.name, v.tagline, v.description,
  v.type_name, v.category_name, v.owner_name, v.owner_username,
  v.details->>'specialization', v.details->>'genre',
  coalesce(v.details->'tools', '[]'::jsonb)::text,
  coalesce(v.details->'services', '[]'::jsonb)::text,
  coalesce(v.details->'clients', '[]'::jsonb)::text)`;

function likePattern(value: string): string {
  return `%${value.replace(/[\\%_]/g, (match) => `\\${match}`)}%`;
}

export async function searchProfiles(params: CatalogParams) {
  const auth = await getAuthContext();
  const userId = auth?.userId ?? null;
  const perPage = 12;
  const offset = (params.page - 1) * perPage;
  const conditions: string[] = ["v.status = 'public'"];
  const values: unknown[] = [];
  const add = (value: unknown) => { values.push(value); return `$${values.length}`; };
  const tokens = params.q.trim().toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6);

  if (tokens.length) {
    for (const token of tokens) {
      const pattern = add(likePattern(token));
      conditions.push(`(
        ${searchBlob} ilike ${pattern}
        or exists (
          select 1 from projects pr
          left join categories pc on pc.id = pr.category_id
          where pr.profile_id = v.id and pr.visibility = 'public'
            and concat_ws(' ', pr.title, pr.description, pr.body, pr.result, pc.name) ilike ${pattern}
        )
      )`);
    }
  }
  if (params.type) conditions.push(`v.type_slug = ${add(params.type)}`);
  if (params.category) conditions.push(`v.category_slug = ${add(params.category)}`);
  if (params.favorite) {
    if (!userId) return { items: [] as ProfileCard[], total: 0, page: params.page, pages: 0, perPage };
    conditions.push(`exists (select 1 from favorites f where f.profile_id = v.id and f.user_id = ${add(userId)}::uuid)`);
  }

  const orderValues: unknown[] = [];
  let orderBy: string;
  if (params.sort === "popular") orderBy = "v.favorite_count desc, v.comment_count desc, v.published_at desc";
  else if (params.sort === "new") orderBy = "v.published_at desc nulls last, v.created_at desc";
  else if (params.sort === "discussed") orderBy = "v.comment_count desc, v.published_at desc";
  else if (tokens.length) {
    const phrase = params.q.trim().toLowerCase();
    const base = values.length;
    orderValues.push(phrase, likePattern(phrase));
    orderBy = `case
      when lower(v.name) = $${base + 1} then 0
      when lower(v.name) like $${base + 2} then 1
      when lower(v.category_name) = $${base + 1} then 2
      when lower(v.type_name) = $${base + 1} then 3
      when lower(v.type_name) like $${base + 2} then 4
      when lower(v.details->>'specialization') like $${base + 2} then 5
      when lower(v.tagline) like $${base + 2} then 6
      else 7 end,
      v.featured desc, v.favorite_count desc, v.published_at desc`;
  } else orderBy = "v.featured desc, v.favorite_count desc, v.published_at desc";
  const allValues = [...values, ...orderValues];

  const countRows = await query<{ count: string }>(
    `select count(*)::text as count from profile_card_view v where ${conditions.join(" and ")}`, values);
  const total = Number(countRows[0]?.count ?? 0);

  const limitParam = `$${allValues.length + 1}`;
  const offsetParam = `$${allValues.length + 2}`;
  const rows = await query<ProfileCard>(
    `select ${fields} from profile_card_view v where ${conditions.join(" and ")}
     order by ${orderBy} limit ${limitParam} offset ${offsetParam}`,
    [...allValues, perPage, offset],
  );

  return {
    items: rows.map((row) => ({
      ...row,
      details: (row.details as ProfileCard["details"]) ?? {},
      contacts: (row.contacts as ProfileCard["contacts"]) ?? {},
      socials: (row.socials as ProfileCard["socials"]) ?? [],
      links: (row.links as ProfileCard["links"]) ?? [],
    })),
    total,
    page: params.page,
    pages: Math.ceil(total / perPage),
    perPage,
  };
}
