import Link from "next/link";
import { redirect } from "next/navigation";
import { getAllProjectsForUser } from "@/lib/data/projects";
import { getCurrentUser } from "@/lib/auth/session";
import { AssetImage } from "@/components/ui/asset-image";

export default async function DashboardProjectsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/projects");
  const projects = await getAllProjectsForUser(user.id);
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "end", flexWrap: "wrap", marginBottom: 28 }}>
        <div><div className="eyebrow" style={{ marginBottom: 12 }}>Мои проекты</div><h1 className="section__title">Работы и кейсы</h1></div>
        <Link className="btn btn--primary" href="/dashboard/projects/new">Добавить проект</Link>
      </div>
      <div className="list">
        {projects.map((project) => (
          <Link key={project.id} href={`/dashboard/profiles/${project.profile_id}/projects/${project.id}`} className="list__row">
            <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
              <div style={{ width: 84, height: 64, borderRadius: 6, overflow: "hidden", background: "#eceae6", flex: "none" }}>
                <AssetImage src={project.cover_url} alt={project.title} preset="cover-atlas" width={168} height={128} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
              <div><div className="list__title">{project.title}</div><div className="muted">{project.profile_name} · {project.is_published ? "опубликован" : "черновик"}</div></div>
            </div>
            <div className="eyebrow">Открыть</div>
          </Link>
        ))}
        {!projects.length && <div className="empty">Проектов пока нет.</div>}
      </div>
    </div>
  );
}