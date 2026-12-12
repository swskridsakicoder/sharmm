drop view if exists profile_card_view;

alter table public_profiles drop column if exists demo;

create view profile_card_view as
select
  p.id, p.owner_id, p.type_id, p.category_id, p.slug, p.name, p.tagline, p.description, p.details,
  p.avatar_asset_id, p.cover_asset_id, p.contacts, p.socials, p.links, p.status, p.featured,
  p.published_at, p.created_at, p.updated_at,
  t.slug as type_slug, t.name as type_name, t.layout_key,
  c.slug as category_slug, c.name as category_name,
  u.username as owner_username, u.display_name as owner_name,
  coalesce(pr.project_count, 0)::int as project_count,
  coalesce(cm.comment_count, 0)::int as comment_count,
  coalesce(fv.favorite_count, 0)::int as favorite_count
from public_profiles p
join profile_types t on t.id = p.type_id
left join profile_categories c on c.id = p.category_id
left join users u on u.id = p.owner_id
left join (
  select profile_id, count(*) as project_count
  from projects where visibility = 'public'
  group by profile_id
) pr on pr.profile_id = p.id
left join (
  select profile_id, count(*) as comment_count
  from comments where status = 'visible'
  group by profile_id
) cm on cm.profile_id = p.id
left join (
  select profile_id, count(*) as favorite_count
  from favorites group by profile_id
) fv on fv.profile_id = p.id;
