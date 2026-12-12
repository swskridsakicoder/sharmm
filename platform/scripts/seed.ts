import { applyMigrations, getDb, query } from "../src/lib/db";

const adminAuth = { userId: "00000000-0000-0000-0000-000000000001", role: "admin" };

const types = [
  ["company", "Компании", "company", "building", 1],
  ["musician", "Музыканты", "musician", "music", 2],
  ["band", "Музыкальные группы", "musician", "users", 3],
  ["3d_artist", "3D-художники", "3d", "box", 4],
  ["design_studio", "Дизайн-студии", "company", "pen-tool", 5],
  ["developer", "Разработчики", "developer", "code", 6],
  ["photographer", "Фотографы", "visual", "camera", 7],
  ["videographer", "Видеографы", "visual", "video", 8],
  ["designer", "Дизайнеры", "visual", "shapes", 9],
  ["freelancer", "Фрилансеры", "creative", "user", 10],
  ["artist", "Художники", "creative", "palette", 11],
  ["creative", "Творческие специалисты", "creative", "sparkles", 12],
] as const;

const profileCategories: [string, string, string, number][] = [
  ["company", "agency", "Агентство", 1],
  ["company", "production", "Продакшн", 2],
  ["company", "branding", "Брендинг-студия", 3],
  ["company", "it", "IT-компания", 4],
  ["company", "media", "Медиа", 5],

  ["musician", "vocal", "Вокал", 1],
  ["musician", "instrumental", "Инструментал", 2],
  ["musician", "electronic", "Электроника", 3],
  ["musician", "hiphop", "Хип-хоп", 4],
  ["musician", "rock", "Рок", 5],
  ["musician", "jazz", "Джаз", 6],

  ["band", "rock", "Рок-группа", 1],
  ["band", "pop", "Поп-группа", 2],
  ["band", "electronic", "Электронный проект", 3],
  ["band", "experimental", "Экспериментальный проект", 4],
  ["band", "cover", "Кавер-группа", 5],

  ["3d_artist", "modeling", "Моделирование", 1],
  ["3d_artist", "characters", "Персонажи", 2],
  ["3d_artist", "product-viz", "Продуктовая визуализация", 3],
  ["3d_artist", "architecture", "Архитектурная визуализация", 4],
  ["3d_artist", "motion", "Моушн-дизайн", 5],

  ["design_studio", "branding", "Брендинг", 1],
  ["design_studio", "ui-ux", "UI/UX", 2],
  ["design_studio", "industrial", "Промышленный дизайн", 3],
  ["design_studio", "motion", "Моушн", 4],
  ["design_studio", "packaging", "Упаковка", 5],

  ["developer", "frontend", "Front-end", 1],
  ["developer", "backend", "Back-end", 2],
  ["developer", "fullstack", "Full-stack", 3],
  ["developer", "mobile", "Мобильные приложения", 4],
  ["developer", "devops", "DevOps", 5],
  ["developer", "gamedev", "GameDev", 6],

  ["photographer", "portrait", "Портрет", 1],
  ["photographer", "wedding", "Свадебная", 2],
  ["photographer", "commercial", "Коммерческая", 3],
  ["photographer", "fashion", "Fashion", 4],
  ["photographer", "landscape", "Пейзаж", 5],
  ["photographer", "reportage", "Репортаж", 6],

  ["videographer", "music-video", "Клипы", 1],
  ["videographer", "commercial", "Реклама", 2],
  ["videographer", "documentary", "Документальное", 3],
  ["videographer", "wedding", "Свадебное", 4],
  ["videographer", "motion", "Моушн", 5],
  ["videographer", "corporate", "Корпоративное", 6],

  ["designer", "graphic", "Графический дизайн", 1],
  ["designer", "ui-ux", "UI/UX", 2],
  ["designer", "illustration", "Иллюстрация", 3],
  ["designer", "branding", "Брендинг", 4],
  ["designer", "typography", "Типографика", 5],

  ["freelancer", "development", "Разработка", 1],
  ["freelancer", "design", "Дизайн", 2],
  ["freelancer", "copywriting", "Текст", 3],
  ["freelancer", "marketing", "Маркетинг", 4],
  ["freelancer", "video", "Видео", 5],

  ["artist", "painting", "Живопись", 1],
  ["artist", "graphics", "Графика", 2],
  ["artist", "sculpture", "Скульптура", 3],
  ["artist", "digital", "Digital Art", 4],
  ["artist", "street", "Стрит-арт", 5],

  ["creative", "multidisciplinary", "Мультидисциплинарный", 1],
  ["creative", "art-direction", "Арт-дирекшн", 2],
  ["creative", "copywriting", "Копирайтинг", 3],
  ["creative", "curation", "Кураторство", 4],
];

const projectCategories = [
  ["identity", "Айдентика", 1],
  ["product", "Продуктовый дизайн", 2],
  ["spatial", "Пространство", 3],
  ["3d", "3D-графика", 4],
  ["music", "Музыка и звук", 5],
  ["web", "Веб и интерфейсы", 6],
  ["video", "Видео", 7],
  ["art", "Арт-проекты", 8],
];

async function main() {
  await applyMigrations();

  for (const [slug, name, layout, icon, order] of types) {
    await query(
      `insert into profile_types(slug, name, layout_key, icon, sort_order)
       values ($1,$2,$3,$4,$5)
       on conflict (slug) do update set name = excluded.name, layout_key = excluded.layout_key, icon = excluded.icon, sort_order = excluded.sort_order`,
      [slug, name, layout, icon, order],
      adminAuth,
    );
  }

  for (const [typeSlug, slug, name, order] of profileCategories) {
    await query(
      `insert into profile_categories(type_id, slug, name, sort_order)
       select t.id, $2, $3, $4 from profile_types t where t.slug = $1
       on conflict (type_id, slug) do update set name = excluded.name, sort_order = excluded.sort_order`,
      [typeSlug, slug, name, order],
      adminAuth,
    );
  }

  for (const [slug, name, order] of projectCategories) {
    await query(
      `insert into categories(slug, name, sort_order)
       values ($1,$2,$3)
       on conflict (slug) do update set name = excluded.name, sort_order = excluded.sort_order`,
      [slug, name, order],
      adminAuth,
    );
  }

  console.log("Базовые справочники готовы. Профили и проекты добавляются вручную.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await (await getDb()).close().catch(() => {});
  });
