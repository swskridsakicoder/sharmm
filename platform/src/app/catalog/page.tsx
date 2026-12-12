import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CatalogFilters } from "@/components/catalog/catalog-filters";
import { ProfileCard } from "@/components/catalog/profile-card";
import { getCurrentUser } from "@/lib/auth/session";
import { getFavoriteIds } from "@/lib/data/account";
import { searchProfiles } from "@/lib/data/catalog";
import { getProfileCategories, getProfileTypes } from "@/lib/data/profiles";
import { catalogSchema } from "@/lib/validation";

export const metadata: Metadata = {
  title: "Каталог",
  description: "Поиск компаний, музыкантов, 3D-художников и творческих специалистов.",
  alternates: { canonical: "/catalog" },
  openGraph: {
    title: "Каталог {sharm}",
    description: "Поиск компаний, музыкантов, 3D-художников и творческих специалистов.",
    url: "/catalog",
  },
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function pageHref(current: SearchParams, patch: Record<string, string | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(current)) {
    const normalized = first(value);
    if (normalized) params.set(key, normalized);
  }
  for (const [key, value] of Object.entries(patch)) {
    if (value) params.set(key, value); else params.delete(key);
  }
  const query = params.toString();
  return query ? `/catalog?${query}` : "/catalog";
}

export default async function CatalogPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const raw = await searchParams;
  const flat = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, first(value)]));
  const parsed = catalogSchema.safeParse(flat);
  const params = parsed.success ? parsed.data : catalogSchema.parse({});
  const user = await getCurrentUser();
  const [types, categories, result, favorites] = await Promise.all([
    getProfileTypes(),
    getProfileCategories(),
    searchProfiles({ ...params, favorite: params.favorite === "1" }),
    user ? getFavoriteIds(user.id) : Promise.resolve([] as string[]),
  ]);
  const favoriteSet = new Set(favorites);

  return (
    <div className="container" style={{ paddingBlock: "56px 96px" }}>
      <div className="eyebrow" style={{ marginBottom: 14 }}>Библиотека профилей</div>
      <h1 style={{ fontSize: "clamp(44px, 7vw, 92px)", maxWidth: "14ch" }}>Каталог {"{sharm}"}</h1>
      <p style={{ color: "var(--muted)", maxWidth: "62ch", marginTop: 18 }}>
        Компании, музыканты, 3D-художники и другие авторы. Ищите по имени, специализации, инструментам и проектам, фильтруйте по типу и категории, сохраняйте интересное в избранное.
      </p>

      <div style={{ marginTop: 40 }}>
        <Suspense fallback={<div className="filters"><input type="search" placeholder="Загрузка фильтров…" aria-label="Загрузка фильтров" disabled /></div>}>
          <CatalogFilters types={types} categories={categories} />
        </Suspense>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, paddingBlock: 20, borderBottom: "1px solid var(--line)" }} className="eyebrow">
        <span>Найдено: {result.total}</span>
        <span>Страница {result.page} из {Math.max(1, result.pages)}</span>
      </div>

      {result.items.length ? (
        <div className="grid-3" style={{ marginTop: 28 }} data-testid="catalog-results">
          {result.items.map((profile, index) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              variant={index % 7 === 0 ? "wide" : index % 5 === 3 ? "masonry" : "standard"}
              favorite={favoriteSet.has(profile.id)}
              signedIn={Boolean(user)}
            />
          ))}
        </div>
      ) : (
        <div className="empty" style={{ marginTop: 28 }}>
          <div className="empty__title">Ничего не найдено</div>
          Попробуйте изменить запрос или сбросить фильтры.
          <div style={{ marginTop: 18 }}><Link className="btn btn--light btn--sm" href="/catalog">Сбросить фильтры</Link></div>
        </div>
      )}

      {result.pages > 1 && (
        <nav className="pagination" aria-label="Пагинация каталога">
          {result.page > 1 && <Link href={pageHref(raw, { page: String(result.page - 1) })}>← Назад</Link>}
          {Array.from({ length: Math.min(result.pages, 9) }, (_, index) => index + 1).map((page) => (
            <Link key={page} href={pageHref(raw, { page: String(page) })} data-active={page === result.page}>{page}</Link>
          ))}
          {result.page < result.pages && <Link href={pageHref(raw, { page: String(result.page + 1) })}>Вперёд →</Link>}
        </nav>
      )}
    </div>
  );
}
