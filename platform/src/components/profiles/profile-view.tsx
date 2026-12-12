import { ArrowUpRight, Building2, CalendarDays, ExternalLink, Music2, Play, Users } from "lucide-react";
import { AssetImage } from "@/components/ui/asset-image";
import { FavoriteButton } from "@/components/ui/favorite-button";
import { CommentsSection } from "@/components/comments/comments-section";
import { cn, formatDate } from "@/lib/utils";
import type { Comment, ProfileCard, ProfileMember, Project } from "@/types";

type Viewer = { id: string; displayName: string; role: string } | null;

function ProjectBlock({ project, layout }: { project: Project; layout: string }) {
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

function InfoRows({ profile }: { profile: ProfileCard }) {
  const contacts = Object.entries(profile.contacts).filter(([, value]) => value);
  return (
    <dl className="info-list">
      {profile.details.specialization && <div className="info-list__row"><dt>Специализация</dt><dd>{profile.details.specialization}</dd></div>}
      {profile.details.genre && <div className="info-list__row"><dt>Направление</dt><dd>{profile.details.genre}</dd></div>}
      {profile.details.tools?.length ? <div className="info-list__row"><dt>Инструменты</dt><dd>{profile.details.tools.join(", ")}</dd></div> : null}
      {contacts.map(([key, value]) => (
        <div className="info-list__row" key={key}>
          <dt>{key === "email" ? "Email" : key === "phone" ? "Телефон" : key === "city" ? "Город" : key}</dt>
          <dd>{key === "email" ? <a href={`mailto:${value}`}>{value}</a> : value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ProfileView({
  profile, projects, members, comments, viewer, favorite, signedIn,
}: {
  profile: ProfileCard;
  projects: Project[];
  members: ProfileMember[];
  comments: Comment[];
  viewer: Viewer;
  favorite: boolean;
  signedIn: boolean;
}) {
  const layout = profile.layout_key;
  const isMusic = layout === "musician";
  const isCompany = layout === "company";
  const is3d = layout === "3d";
  const publicProjects = projects.filter((project) => project.visibility === "public");

  return (
    <article className="public-profile">
      <div className="profile-cover">
        <AssetImage assetId={profile.cover_asset_id} alt={`Обложка профиля ${profile.name}`} fallback={profile.name} />
      </div>

      <div className="container">
        <div className="profile-identity">
          <AssetImage assetId={profile.avatar_asset_id} alt={`Аватар ${profile.name}`} className="profile-identity__avatar" fallback={profile.name} />
          <div style={{ flex: 1, minWidth: "min(100%, 360px)" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              <span className="tag tag--accent">{profile.type_name}</span>
              {profile.category_name && <span className="tag">{profile.category_name}</span>}

            </div>
            <h1 className="profile-identity__name">{profile.name}</h1>
            <p className="profile-identity__tagline">{profile.tagline}</p>
            <div className="eyebrow" style={{ marginTop: 14, display: "flex", flexWrap: "wrap", gap: 16 }}>
              <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><CalendarDays size={13} aria-hidden="true" /> Опубликован {formatDate(profile.published_at ?? profile.created_at)}</span>
              <span>Проектов: {publicProjects.length}</span>
              <span>Обсуждений: {comments.length}</span>
            </div>
          </div>
          <FavoriteButton profileId={profile.id} initialFavorite={favorite} signedIn={signedIn} />
        </div>



        <section className="profile-section profile-section--intro">
          <div className="profile-intro-grid">
            <div>
              <div className="eyebrow">О профиле</div>
              <p style={{ fontSize: "clamp(18px, 2vw, 24px)", lineHeight: 1.5, marginTop: 14, whiteSpace: "pre-wrap" }}>
                {profile.description || profile.tagline}
              </p>
            </div>
            <InfoRows profile={profile} />
          </div>
        </section>

        {isCompany && (
          <>
            {profile.details.services?.length ? (
              <section className="profile-section">
                <h2 className="profile-section__title">Направления и услуги</h2>
                <div className="service-grid">
                  {profile.details.services.map((service) => <div className="service-card" key={service}><Building2 size={18} aria-hidden="true" /><span>{service}</span></div>)}
                </div>
              </section>
            ) : null}
            {members.length > 0 && (
              <section className="profile-section">
                <h2 className="profile-section__title">Команда</h2>
                <div className="team-grid">
                  {members.map((member) => (
                    <div className="team-card" key={member.id}>
                      <AssetImage assetId={member.avatar_asset_id} alt={member.display_name} className="team-card__avatar" fallback={member.display_name} />
                      <strong>{member.display_name}</strong>
                      <span className="eyebrow">{member.position || member.role}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}
            {profile.details.clients?.length ? (
              <section className="profile-section">
                <h2 className="profile-section__title">Клиенты и партнёры</h2>
                <div className="chip-row">{profile.details.clients.map((client) => <span className="tag" key={client}>{client}</span>)}</div>
              </section>
            ) : null}
          </>
        )}

        {isMusic && (
          <section className="profile-section">
            <div style={{ display: "flex", alignItems: "end", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
              <h2 className="profile-section__title">Релизы и композиции</h2>
              <span className="eyebrow"><Music2 size={14} aria-hidden="true" /> Аудио воспроизводится прямо в профиле</span>
            </div>
          </section>
        )}

        {is3d && (
          <section className="profile-section">
            <h2 className="profile-section__title">Рендеры и визуализация</h2>
            <p style={{ color: "var(--muted)" }}>Галерея работ, анимации и дополнительные материалы собраны по проектам ниже.</p>
          </section>
        )}

        <section className="profile-section" id="projects">
          <h2 className="profile-section__title">{isMusic ? "Музыкальные работы" : isCompany ? "Реализованные проекты" : "Проекты и работы"}</h2>
          <div className="profile-projects-list">
            {publicProjects.map((project) => <ProjectBlock key={project.id} project={project} layout={layout} />)}
            {!publicProjects.length && <div className="empty">Публичных проектов пока нет.</div>}
          </div>
        </section>

        {(profile.socials.length > 0 || profile.links.length > 0) && (
          <section className="profile-section">
            <h2 className="profile-section__title">Ссылки</h2>
            <div className="link-list">
              {[...profile.socials, ...profile.links].map((link, index) => (
                <a className="link-row" href={link.url} key={`${link.label}-${index}`} target="_blank" rel="noreferrer noopener">
                  <span>{link.label}</span><ArrowUpRight size={16} aria-hidden="true" />
                </a>
              ))}
              {members.some((member) => member.user_id) && (
                <div className="eyebrow" style={{ marginTop: 14, display: "flex", gap: 6, alignItems: "center" }}>
                  <Users size={13} aria-hidden="true" /> У профиля есть участники с аккаунтами на платформе
                </div>
              )}
            </div>
          </section>
        )}

        <CommentsSection
          profileId={profile.id}
          comments={comments}
          viewer={viewer}
          loginPath={`/${profile.type_slug}/${profile.slug}`}
        />
      </div>
    </article>
  );
}
