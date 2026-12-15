import Link from "next/link";
import type { Metadata } from "next";
import { AssetImage } from "@/components/ui/asset-image";
import { requirePageUser } from "@/lib/page-auth";
import { getAllProjectsForUser } from "@/lib/data/projects";
import { formatShortDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Мои проекты", robots: { index: false, follow: false } };

export default async function ProjectsPage() {
  const user = await requirePageUser("/dashboard/projects");
  const projects = await getAllProjectsForUser(user.id, user.role);
  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 20, marginBottom: 24 }}>
        <div>
          <div className="eyebrow">Работы</div>
          <h1 style={{ fontSize: "clamp(36px, 5vw, 64px)" }}>Мои проекты</h1>
        </div>
        <Link className="btn" href="/dashboard/projects/new" data-testid="add-work">Добавить работу</Link>
      </div>
      <div className="project-admin-list" data-testid="all-projects">
        {projects.map((project) => (
          <Link className="project-admin-row" key={project.id} href={`/dashboard/profiles/${project.profile_id}/projects/${project.id}`}>
            <AssetImage assetId={project.cover_asset_id} alt="" className="project-admin-row__image" fallback={project.title} />
            <div>
              <strong>{project.title}</strong>
              <div className="eyebrow" style={{ marginTop: 4 }}>
                {project.profile_name} · {project.kind.toUpperCase()} · {formatShortDate(project.updated_at)}
              </div>
            </div>
          </Link>
        ))}
        {!projects.length && (
          <div className="empty">
            <div className="empty__title">Работ пока нет</div>
            Добавьте первую работу — она появится на странице вашего профиля.
            <div style={{ marginTop: 18 }}>
              <Link className="btn btn--sm" href="/dashboard/projects/new">Добавить работу</Link>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
