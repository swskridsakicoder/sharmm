import Link from "next/link";
import { redirect } from "next/navigation";
import { getFavoriteProfiles } from "@/lib/data/account";
import { AssetImage } from "@/components/ui/asset-image";
import { getCurrentUser } from "@/lib/auth/session";

export default async function DashboardFavoritesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/favorites");
  const profiles = await getFavoriteProfiles(user.id);
  return (
    <div>
      <div className="eyebrow" style={{ marginBottom: 12 }}>Избранное</div>
      <h1 className="section__title" style={{ marginBottom: 28 }}>Профили, которые вы сохранили</h1>
      <div className="grid-3">
        {profiles.map((profile) => (
          <Link key={profile.id} href={`/${profile.type_slug}/${profile.slug}`} className="card card--pad">
            <div className="card__media card__media--square">
              <AssetImage src={profile.avatar_url || profile.cover_url} alt={profile.name} preset={profile.avatar_preset || profile.cover_preset || "avatar-grid"} fill />
            </div>
            <div style={{ marginTop: 16 }}>
              <div className="eyebrow" style={{ marginBottom: 8 }}>{profile.type_name}</div>
              <h2 className="card__title">{profile.name}</h2>
              {profile.tagline && <p className="card__text" style={{ marginTop: 8 }}>{profile.tagline}</p>}
            </div>
          </Link>
        ))}
      </div>
      {!profiles.length && <div className="empty" style={{ marginTop: 18 }}>В избранном пока пусто. Откройте каталог и нажмите «В избранное».</div>}
    </div>
  );
}