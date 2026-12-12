import Link from "next/link";
import type { Metadata } from "next";
import { AssetImage } from "@/components/ui/asset-image";
import { ProfileStatusControl } from "@/components/dashboard/profile-status-control";
import { DeleteButton } from "@/components/dashboard/delete-button";
import { ThankYouOverlay } from "@/components/ui/thank-you-overlay";
import { requirePageUser } from "@/lib/page-auth";
import { getUserProfiles } from "@/lib/data/profiles";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Мои профили", robots: { index: false, follow: false } };

const statusLabel = { draft: "Черновик", public: "Опубликован", hidden: "Скрыт" } as const;

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ created?: string; welcome?: string }> }) {
  const user = await requirePageUser();
  const params = await searchParams;
  const profiles = await getUserProfiles(user.id);

  return (
    <>
      <ThankYouOverlay
        open={Boolean(params.welcome)}
        description="Аккаунт создан. Теперь создайте первый профиль — он появится в каталоге {sharm}."
        note="Профиль можно оформить как компанию, музыкальный проект, студию или авторский архив."
        primary={{ href: "/dashboard/profiles/new", label: "Создать профиль" }}
        secondary={{ href: "/catalog", label: "Смотреть каталог" }}
      />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 20, marginBottom: 28 }}>
        <div>
          <div className="eyebrow">Обзор</div>
          <h1 style={{ fontSize: "clamp(36px, 5vw, 64px)" }}>Мои профили</h1>
          <p style={{ color: "var(--muted)", marginTop: 10 }}>Создавайте сколько угодно профилей и управляйте ими из одного кабинета.</p>
        </div>
        <Link className="btn" href="/dashboard/profiles/new" data-testid="dashboard-create-profile">Новый профиль</Link>
      </div>

      {params.created && <div className="notice notice--success" style={{ marginBottom: 20 }}>Профиль создан. Теперь добавьте проекты и опубликуйте его.</div>}

      {profiles.length ? (
        <div style={{ display: "grid", gap: 16 }} data-testid="managed-profiles">
          {profiles.map((profile) => (
            <article className="panel managed-profile" key={profile.id} data-testid="managed-profile">
              <AssetImage assetId={profile.cover_asset_id} alt="" className="managed-profile__cover" fallback={profile.name} />
              <div className="managed-profile__body">
                <div className="managed-profile__head">
                  <AssetImage assetId={profile.avatar_asset_id} alt={`Аватар ${profile.name}`} className="managed-profile__avatar" fallback={profile.name} />
                  <div>
                    <div className="eyebrow">{profile.type_name}{profile.category_name ? ` / ${profile.category_name}` : ""}</div>
                    <h2 style={{ fontSize: 26 }}>{profile.name}</h2>
                  </div>
                </div>
                <div className="managed-profile__stats">
                  <span>Проектов: {profile.project_count}</span>
                  <span>Комментариев: {profile.comment_count}</span>
                  <span>Изменён: {formatDate(profile.updated_at)}</span>
                </div>
                <div className="managed-profile__actions">
                  <span className={`tag ${profile.status === "public" ? "tag--accent" : ""}`}>{statusLabel[profile.status]}</span>
                  <ProfileStatusControl profileId={profile.id} status={profile.status} />
                  <Link className="btn btn--sm btn--light" href={`/dashboard/profiles/${profile.id}`}>Редактировать</Link>
                  {profile.status === "public" && (
                    <Link className="btn btn--sm btn--ghost" href={`/${profile.type_slug}/${profile.slug}`}>Смотреть</Link>
                  )}
                  <DeleteButton endpoint="/api/profile" id={profile.id} label="Удалить" confirmText={`Удалить профиль «${profile.name}» и все его проекты?`} />
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty">
          <div className="empty__title">Профилей пока нет</div>
          Создайте первый профиль — компанию, музыкальный проект или {"{sharm}"} автора.
        </div>
      )}
    </>
  );
}
