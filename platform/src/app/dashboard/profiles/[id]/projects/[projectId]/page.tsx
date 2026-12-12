import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProjectForm } from "@/components/dashboard/project-form";
import { ThankYouOverlay } from "@/components/ui/thank-you-overlay";
import { getCurrentUser } from "@/lib/auth/session";
import { getProjectForEdit } from "@/lib/data/projects";
import { getOwnedProfile, getProjectCategories } from "@/lib/data/profiles";

export const metadata: Metadata = { title: "Редактирование проекта", robots: { index: false, follow: false } };

export default async function EditProjectPage({
  params, searchParams,
}: {
  params: Promise<{ id: string; projectId: string }>;
  searchParams: Promise<{ saved?: string; created?: string }>;
}) {
  const [{ id, projectId }, query] = await Promise.all([params, searchParams]);
  const user = await getCurrentUser();
  const [owned, project, categories] = await Promise.all([
    getOwnedProfile(id), user ? getProjectForEdit(projectId, user.id, user.role) : Promise.resolve(null), getProjectCategories(),
  ]);
  if (!owned || !project || project.profile_id !== id) notFound();
  return (
    <>
      <ThankYouOverlay
        open={Boolean(query.created)}
        description={`Проект «${project.title}» добавлен в профиль «${owned.profile.name}».`}
        note={project.visibility === "public"
          ? "Работа уже видна на публичной странице профиля."
          : "Работа сохранена как скрытая. Включите показ в настройках проекта."}
        primary={owned.profile.status === "public"
          ? { href: `/${owned.profile.type_slug}/${owned.profile.slug}`, label: "Открыть профиль" }
          : { href: `/dashboard/profiles/${id}`, label: "К профилю" }}
        secondary={{ href: `/dashboard/profiles/${id}/projects/new`, label: "Добавить ещё проект" }}
      />
      {(query.saved || query.created) && <div className="notice notice--success" role="status" data-testid="project-saved">Проект сохранён.</div>}
      <div style={{ marginBottom: 24 }}>
        <Link className="eyebrow" href={`/dashboard/profiles/${id}`}>← К профилю «{owned.profile.name}»</Link>
        <h1 style={{ fontSize: "clamp(34px, 5vw, 60px)", marginTop: 10 }}>{project.title}</h1>
      </div>
      <div className="panel"><ProjectForm profileId={id} project={project} categories={categories} /></div>
    </>
  );
}
