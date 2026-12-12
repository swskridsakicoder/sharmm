-- Категории профилей привязаны к типу профиля.
-- Существующие несвязанные записи очищаются, адреса профилей фиксируются приложением.

alter table profile_categories
  add column if not exists type_id uuid;

-- Снять глобальную уникальность slug: одинаковые категории могут быть у разных типов.
alter table profile_categories drop constraint if exists profile_categories_slug_key;

-- Составной внешний ключ зависит от уникального индекса (id, type_id), снимаем его перед перестройкой.
alter table public_profiles drop constraint if exists public_profiles_category_type_fkey;

-- Категории без типа больше не поддерживаются. Сначала отвязать их от профилей.
update public_profiles p
set category_id = null
where p.category_id is not null
  and not exists (
    select 1 from profile_categories c
    where c.id = p.category_id and c.type_id = p.type_id
  );

delete from profile_categories pc
where pc.type_id is null
  and not exists (select 1 from public_profiles p where p.category_id = pc.id);

alter table profile_categories alter column type_id set not null;

do $$ begin
  if not exists (
    select 1 from pg_constraint where conname = 'profile_categories_type_id_fkey'
  ) then
    alter table profile_categories
      add constraint profile_categories_type_id_fkey
      foreign key (type_id) references profile_types(id) on delete cascade;
  end if;
end $$;

alter table profile_categories drop constraint if exists profile_categories_type_slug_key;
alter table profile_categories add constraint profile_categories_type_slug_key unique (type_id, slug);

alter table profile_categories drop constraint if exists profile_categories_id_type_key;
alter table profile_categories add constraint profile_categories_id_type_key unique (id, type_id);

-- Одна категория принадлежит одному типу: пара (category_id, type_id) проверяется на уровне БД.
alter table public_profiles add constraint public_profiles_category_type_fkey
  foreign key (category_id, type_id) references profile_categories(id, type_id) on delete restrict;

create index if not exists profile_categories_type_idx
  on profile_categories(type_id, sort_order);
