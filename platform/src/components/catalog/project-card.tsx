import Link from "next/link";
import { AssetImage } from "@/components/ui/asset-image";
import { formatShortDate } from "@/lib/utils";
import type { Project } from "@/types";

type Props = {
  project: Project & { profile_name?: string; profile_slug?: string; type_slug?: string };
};

export function ProjectCard({ project }: Props) {
  const href = project.type_slug && project.profile_slug
    ? `/${project.type_slug}/${project.profile_slug}#project-${project.id}` : "/catalog";
  return (
    <Link href={href} className="project-card" data-testid="project-card">
      <div className="project-card__media">
        <AssetImage assetId={project.cover_asset_id} alt={project.title} fallback={project.title} />
      </div>
      <div className="eyebrow">{project.profile_name ?? "Проект"} · {formatShortDate(project.published_at ?? project.created_at)}</div>
      <h3 className="project-card__title">{project.title}</h3>
      {project.description && <p style={{ color: "var(--muted)", fontSize: 14 }}>{project.description}</p>}
    </Link>
  );
}
