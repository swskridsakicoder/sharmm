import Link from "next/link";
import type { Metadata } from "next";
import { ProjectForm } from "@/components/dashboard/project-form";
import { AssetImage } from "@/components/ui/asset-image";
import { requirePageUser } from "@/lib/page-auth";
import { getProjectCategories, getUserProfiles } from "@/lib/data/profiles";

export const metadata: Metadata = { title: "Новая работа", robots: { index: false, follow: false } };

export default async function NewWorkPage() {
  const user = await requirePageUser("/dashboard/projects/new");
  const profiles = await getUserProfiles(user.id);

  if (!profiles.length) {
    return (
      <>
        <div className="eyebrow">Работы</div>
        <h1 style={{ fontSize: "clamp(36px, 5vw, 64px)", marginBottom: 12 }}>Сначала создайте профиль</h1>
        <p style={{ color: "var(--muted)", maxWidth: "58ch", marginBottom: 28 }}>
          Работа публикуется на странице профиля. Создайте компанию, студию или авторский профиль, а затем добавьте проекты.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <Link className="btn" href="/dashboard/profiles/new">Создать профиль</Link>
          <Link className="btn btn--light" href="/dashboard/projects">Назад к работам</Link>
        </div>
      </>
    );
  }

  if (profiles.length === 1) {
    const categories = await getProjectCategories();
    const profile = profiles[0];
    return (
      <>
        <div style={{ marginBottom: 24 }}>
          <Link className="eyebrow" href="/dashboard/projects">← К моим работам</Link>
          <h1 style={{ fontSize: "clamp(34px, 5vw, 60px)", marginTop: 10 }}>Добавить работу</h1>
          <p style={{ color: "var(--muted)", marginTop: 8 }}>
            Работа появится в профиле «{profile.name}» после сохранения.
          </p>
        </div>
        <div className="panel">
          <ProjectForm profileId={profile.id} categories={categories} />
        </div>
      </>
    );
  }

  return (
    <>
      <div style={{ marginBottom: 24 }}>
        <Link className="eyebrow" href="/dashboard/projects">← К моим работам</Link>
        <div className="eyebrow" style={{ marginTop: 14 }}>Новая работа</div>
        <h1 style={{ fontSize: "clamp(34px, 5vw, 60px)", marginTop: 10 }}>Выберите профиль</h1>
        <p style={{ color: "var(--muted)", marginTop: 8, maxWidth: "58ch" }}>
          Работа появится на публичной странице выбранного профиля. Позже её можно перенести или скрыть.
        </p>
      </div>
      <div className="grid-2">
        {profiles.map((profile) => (
          <Link
            key={profile.id}
            className="panel"
            href={`/dashboard/profiles/${profile.id}/projects/new`}
            data-testid="work-profile-choice"
            style={{ display: "flex", alignItems: "center", gap: 16 }}
          >
            <AssetImage
              assetId={profile.avatar_asset_id}
              alt={`Аватар ${profile.name}`}
              className="managed-profile__avatar"
              fallback={profile.name}
            />
            <span style={{ minWidth: 0 }}>
              <span className="eyebrow" style={{ display: "block" }}>
                {profile.type_name}{profile.category_name ? ` / ${profile.category_name}` : ""}
              </span>
              <strong style={{ display: "block", fontSize: 20, marginTop: 4 }}>{profile.name}</strong>
              <span style={{ display: "block", color: "var(--muted)", fontSize: 13, marginTop: 4 }}>
                Проектов: {profile.project_count} · {profile.status === "public" ? "опубликован" : "черновик"}
              </span>
            </span>
          </Link>
        ))}
      </div>
      <div style={{ marginTop: 24 }}>
        <Link className="btn btn--light" href="/dashboard/profiles/new">Новый профиль</Link>
      </div>
    </>
  );
}
