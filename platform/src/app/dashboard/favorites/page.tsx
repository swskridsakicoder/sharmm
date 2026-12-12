import Link from "next/link";
import type { Metadata } from "next";
import { AssetImage } from "@/components/ui/asset-image";
import { requirePageUser } from "@/lib/page-auth";
import { getFavoriteProfiles } from "@/lib/data/account";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Избранное", robots: { index: false, follow: false } };

export default async function FavoritesPage() {
  const user = await requirePageUser("/dashboard/favorites");
  const items = await getFavoriteProfiles(user.id);
  return (
    <>
      <div className="eyebrow">Сохранённое</div>
      <h1 style={{ fontSize: "clamp(36px, 5vw, 64px)", marginBottom: 24 }}>Избранное</h1>
      <div className="grid-3" data-testid="favorite-list">
        {items.map((item) => (
          <Link className="profile-card" key={item.id} href={`/${item.type_slug}/${item.slug}`}>
            <div className="profile-card__media"><AssetImage assetId={item.cover_asset_id} alt="" fallback={item.name} /></div>
            <div className="profile-card__body">
              <div className="eyebrow">Сохранено {formatDate(item.created_at)}</div>
              <h2 className="profile-card__name">{item.name}</h2>
              <p className="profile-card__text">{item.description}</p>
            </div>
          </Link>
        ))}
        {!items.length && <div className="empty">Пока ничего не сохранено. Добавляйте профили в избранное из каталога.</div>}
      </div>
    </>
  );
}
