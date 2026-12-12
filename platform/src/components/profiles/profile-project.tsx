import { ArrowUpRight, ExternalLink, Play } from "lucide-react";
import { AssetImage } from "@/components/ui/asset-image";
import { cn, formatDate } from "@/lib/utils";
import type { Project } from "@/types";

/** Публичная карточка проекта: медиа, описание, результат и ссылки. */
export function ProfileProject({ project, layout }: { project: Project; layout: string }) {
  const media = project.media ?? [];
  const images = media.filter((item) => item.asset?.kind === "image");
  const audios = media.filter((item) => item.asset?.kind === "audio");
  const videos = media.filter((item) => item.asset?.kind === "video");
  const models = media.filter((item) => item.asset?.kind === "model");
  const files = media.filter((item) => item.asset?.kind === "file");
  const coverId = project.cover_asset_id ?? images[0]?.asset_id;
  const artist = typeof project.metadata.artist === "string" ? project.metadata.artist : "";
  const album = typeof project.metadata.album === "string" ? project.metadata.album : "";
  const duration = typeof project.metadata.duration === "string" ? project.metadata.duration : "";
  const software = typeof project.metadata.software === "string" ? project.metadata.software : "";

  return (
    <article className={cn("profile-project", layout === "musician" && "profile-project--audio", layout === "3d" && "profile-project--3d")}
      id={`project-${project.id}`} data-testid="public-project">
      <div className="profile-project__media">
        {coverId && <AssetImage assetId={coverId} alt={`Обложка проекта «${project.title}»`} className="profile-project__cover" fallback={project.title} />}
        {audios.length > 0 && (
          <div className="profile-project__players">
            {audios.map((item) => (
              <div className="player" key={item.id} data-testid="audio-player">
                <Play size={18} aria-hidden="true" />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="eyebrow">{artist || "Трек"}{album ? ` · ${album}` : ""}{duration ? ` · ${duration}` : ""}</div>
                  <audio controls preload="metadata" src={`/api/media/${item.asset_id}`} aria-label={`Воспроизвести ${item.asset?.original_name ?? "аудио"}`} />
                </div>
              </div>
            ))}
          </div>
        )}
        {videos.length > 0 && (
          <div className="profile-project__videos">
            {videos.map((item) => (
              <video key={item.id} controls preload="metadata" src={`/api/media/${item.asset_id}`} aria-label={`Видео ${item.asset?.original_name ?? ""}`} />
            ))}
          </div>
        )}
        {images.length > 1 && (
          <div className={cn("gallery", layout === "3d" && "gallery--3d")}>
            {images.map((item) => (
              <img key={item.id} src={`/api/media/${item.asset_id}`} alt={item.asset?.original_name ?? project.title} loading="lazy" />
            ))}
          </div>
        )}
        {(models.length > 0 || files.length > 0) && (
          <div className="chip-row">
            {[...models, ...files].map((item) => (
              <a key={item.id} className="tag" href={`/api/media/${item.asset_id}`} download>
                <ExternalLink size={12} aria-hidden="true" /> {item.asset?.original_name ?? "Материал"}
              </a>
            ))}
          </div>
        )}
      </div>
      <div className="profile-project__body">
        <div className="eyebrow">{project.kind.toUpperCase()} · {formatDate(project.published_at ?? project.created_at)}{software ? ` · ${software}` : ""}</div>
        <h3 style={{ fontSize: "clamp(26px, 3vw, 40px)", margin: "10px 0" }}>{project.title}</h3>
        {project.description && <p style={{ color: "var(--muted)" }}>{project.description}</p>}
        {project.body && <p style={{ marginTop: 14, whiteSpace: "pre-wrap" }}>{project.body}</p>}
        {project.result && <div className="notice" style={{ marginTop: 16 }}><strong>Результат. </strong>{project.result}</div>}
        {project.external_links.length > 0 && (
          <div className="chip-row">
            {project.external_links.map((link, index) => (
              <a className="tag" key={index} href={link.url} target="_blank" rel="noreferrer noopener">
                {link.label} <ArrowUpRight size={12} aria-hidden="true" />
              </a>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
