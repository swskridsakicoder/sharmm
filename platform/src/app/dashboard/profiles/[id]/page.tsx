import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { AssetImage } from "@/components/ui/asset-image";
import { ThankYouOverlay } from "@/components/ui/thank-you-overlay";
import { getProfileCategories, getProfileTypes, getOwnedProfile } from "@/lib/data/profiles";
import { formatShortDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Редактирование профиля", robots: { index: false, follow: false } };

export default async function EditProfilePage({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; created?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [owned, types, categories] = await Promise.all([
    getOwnedProfile(id), getProfileTypes(), getProfileCategories(),
  ]);
  if (!owned) notFound();
  const { profile, projects, members } = owned;
  const savedNotice = query.created ? "Профиль опубликован." : query.saved ? "Изменения сохранены." : "";

  return (
    <>
      <ThankYouOverlay
        open={Boolean(query.created)}
        description={`Профиль «${profile.name}» создан${profile.status === "public" ? " и опубликован" : ""}.`}
        note="Адрес профиля зафиксирован. Теперь добавьте работы и оформите страницу."
        primary={profile.status === "public"
          ? { href: `/${profile.type_slug}/${profile.slug}`, label: "Открыть профиль" }
          : { href: `/dashboard/profiles/${profile.id}/projects/new`, label: "Добавить проект" }}
        secondary={{ href: "/dashboard", label: "В кабинет" }}
      />
      {savedNotice && <div className="notice notice--success" role="status" data-testid="profile-saved">{savedNotice}</div>}
      <div style={{ display: "flex", justifyContent: "space-between", gap: 20, alignItems: "start", marginBottom: 28 }}>
        <div>
          <div className="eyebrow">Редактирование</div>
          <h1 style={{ fontSize: "clamp(34px, 5vw, 60px)" }}>{profile.name}</h1>
          <p style={{ color: "var(--muted)", marginTop: 8 }}>/{profile.type_slug}/{profile.slug}</p>
        </div>
        {profile.status === "public" && (
          <Link className="btn btn--sm btn--light" href={`/${profile.type_slug}/${profile.slug}`}>Открыть страницу</Link>
        )}
      </div>

      <ProfileForm types={types} categories={categories} profile={profile} members={members} />

      <section className="panel form-section" id="projects" style={{ marginTop: 28 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 16 }}>
          <div>
            <div className="eyebrow">Проекты</div>
            <h2 className="panel__title">Работы в профиле</h2>
          </div>
          <Link className="btn btn--sm" href={`/dashboard/profiles/${profile.id}/projects/new`} data-testid="add-project-link">Добавить проект</Link>
        </div>
        <div className="project-admin-list">
          {projects.map((project) => (
            <Link href={`/dashboard/profiles/${profile.id}/projects/${project.id}`} className="project-admin-row" key={project.id} data-testid="managed-project">
              <AssetImage assetId={project.cover_asset_id} alt="" className="project-admin-row__image" fallback={project.title} />
              <div>
                <strong>{project.title}</strong>
                <div className="eyebrow" style={{ marginTop: 4 }}>
                  {project.kind.toUpperCase()} · {project.visibility === "public" ? "виден всем" : "скрыт"} · {formatShortDate(project.updated_at)}
                </div>
              </div>
            </Link>
          ))}
          {!projects.length && <div className="empty">Проектов пока нет. Добавьте первый материал.</div>}
        </div>
      </section>
    </>
  );
}
