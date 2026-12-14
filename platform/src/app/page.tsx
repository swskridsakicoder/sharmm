import { ArrowRight, Building2, Clapperboard, Music2, Palette } from "lucide-react";
import Link from "next/link";
import { Hero } from "@/components/home/hero";
import { ProfileCard } from "@/components/catalog/profile-card";
import { ProjectCard } from "@/components/catalog/project-card";
import { getDiscussedComments, getFeaturedProfiles, getPopularProjects, getProfilesByType, getRecentProfiles } from "@/lib/data/profiles";
import { getFavoriteIds } from "@/lib/data/account";
import { getCurrentUser } from "@/lib/auth/session";

export const revalidate = 30;

const kinds = [
  { label: "Компании и студии", note: "Команды, услуги, клиенты и реальные проекты.", icon: Building2, href: "/catalog?type=company" },
  { label: "Музыканты", note: "Релизы, треки, альбомы и встроенный плеер.", icon: Music2, href: "/catalog?type=musician" },
  { label: "3D-художники", note: "Рендеры, окружения, модели и визуализация.", icon: Clapperboard, href: "/catalog?type=3d-artist" },
  { label: "Визуальные авторы", note: "Фотография, иллюстрация, графика и motion.", icon: Palette, href: "/catalog?type=artist" },
];

export default async function HomePage() {
  const user = await getCurrentUser();
  const [featured, recent, visual, musicians, projects, discussed, favoriteIds] = await Promise.all([
    getFeaturedProfiles(3),
    getRecentProfiles(8),
    getProfilesByType("artist", 3),
    getProfilesByType("musician", 3),
    getPopularProjects(4),
    getDiscussedComments(3),
    user ? getFavoriteIds(user.id) : Promise.resolve([] as string[]),
  ]);
  const favoriteSet = new Set(favoriteIds);
  const heroProfiles = featured.length ? featured : recent;

  return (
    <>
      <Hero profiles={heroProfiles} />

      <section className="section">
        <div className="container">
          <div className="section__head">
            <div>
              <div className="eyebrow" style={{ marginBottom: 12 }}>Категории</div>
              <h2 className="section__title">Четыре типа профилей, один понятный каталог.</h2>
              <p className="section__note" style={{ marginTop: 14 }}>Структура страницы подстраивается под профессию. Компании показывают команду и кейсы, музыканты — треки, 3D-авторы — рендеры.</p>
            </div>
          </div>
          <div className="kinds-grid">
            {kinds.map((kind) => (
              <Link key={kind.label} href={kind.href} className="kind-card" style={{ display: "block" }}>
                <div className="kind-card__icon"><kind.icon size={24} aria-hidden="true" /></div>
                <h3 className="kind-card__title">{kind.label}</h3>
                <p className="kind-card__text">{kind.note}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--band">
        <div className="container">
          <div className="section__head">
            <div>
              <div className="eyebrow" style={{ marginBottom: 12 }}>Избранные профили</div>
              <h2 className="section__title">Авторы и команды, на которые хочется смотреть.</h2>
              <p className="section__note" style={{ marginTop: 14 }}>Подборка профилей, где особенно хорошо видна структура: описание, работы, контакты и обсуждение.</p>
            </div>
            <Link className="section__link" href="/catalog?sort=popular">Смотреть все</Link>
          </div>
          <div className="grid-3">
            {(featured.length ? featured : recent.slice(0, 3)).map((profile) => (
              <ProfileCard key={profile.id} profile={profile} favorite={favoriteSet.has(profile.id)} signedIn={Boolean(user)} />
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__head">
            <div>
              <div className="eyebrow" style={{ marginBottom: 12 }}>Свежие работы</div>
              <h2 className="section__title">Новые проекты из каталога.</h2>
              <p className="section__note" style={{ marginTop: 14 }}>Изображения, кейсы, аудио и видео — открываются прямо из карточки проекта.</p>
            </div>
            <Link className="section__link" href="/catalog?sort=new">Все проекты</Link>
          </div>
          <div className="grid-4">
            {projects.map((project) => <ProjectCard key={project.id} project={project} />)}
          </div>
        </div>
      </section>

      <section className="section section--band">
        <div className="container">
          <div className="section__head">
            <div>
              <div className="eyebrow" style={{ marginBottom: 12 }}>Музыка</div>
              <h2 className="section__title">Профили, где звук — главная часть.</h2>
              <p className="section__note" style={{ marginTop: 14 }}>Музыкальные страницы показывают треки, альбомы и внешние ссылки. Плеер работает прямо в профиле.</p>
            </div>
            <Link className="section__link" href="/catalog?type=musician">К музыкантам</Link>
          </div>
          <div className="music-grid">
            {musicians.map((profile) => (
              <ProfileCard key={profile.id} profile={profile} variant="wide" favorite={favoriteSet.has(profile.id)} signedIn={Boolean(user)} />
            ))}
            {!musicians.length && <div className="empty">Музыкальные профили появятся, когда авторы их добавят.</div>}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__head">
            <div>
              <div className="eyebrow" style={{ marginBottom: 12 }}>Визуальные работы</div>
              <h2 className="section__title">Иллюстрация, фото и арт.</h2>
              <p className="section__note" style={{ marginTop: 14 }}>Профили визуальных авторов собраны вокруг изображений, серий и полного просмотра.</p>
            </div>
            <Link className="section__link" href="/catalog?type=artist">К художникам</Link>
          </div>
          <div className="grid-3">
            {visual.map((profile) => (
              <ProfileCard key={profile.id} profile={profile} variant="masonry" favorite={favoriteSet.has(profile.id)} signedIn={Boolean(user)} />
            ))}
          </div>
        </div>
      </section>

      <section className="section section--band">
        <div className="container">
          <div className="section__head">
            <div>
              <div className="eyebrow" style={{ marginBottom: 12 }}>Обсуждаемое</div>
              <h2 className="section__title">Комментарии, которые продолжают работу.</h2>
              <p className="section__note" style={{ marginTop: 14 }}>Лайки, ответы и честные реакции делают профиль живым — и помогают авторам видеть, что цепляет.</p>
            </div>
          </div>
          <div className="grid-3">
            {discussed.map((comment) => (
              <Link key={comment.id} href={`/${comment.type_slug}/${comment.profile_slug}#comment-${comment.id}`} className="quote-card">
                <p className="quote-card__text">«{comment.body}»</p>
                <div className="eyebrow">{comment.author_name} · {comment.profile_name}</div>
              </Link>
            ))}
            {!discussed.length && <div className="empty">Первые обсуждения появятся под профилями.</div>}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-band">
            <div>
              <div className="eyebrow" style={{ color: "#adb2c0", marginBottom: 14 }}>Для авторов и команд</div>
              <h2 style={{ fontSize: "clamp(34px, 5vw, 68px)", color: "var(--paper)", maxWidth: "12ch" }}>Покажите работу так, как она того стоит.</h2>
            </div>
            <div style={{ display: "grid", gap: 16, alignContent: "end", justifyItems: "start" }}>
              <p style={{ color: "#c7c9d0", maxWidth: "38ch" }}>Создайте аккаунт, выберите тип профиля, загрузите проекты и получите публичную страницу с обсуждением.</p>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <Link className="btn btn--light" href="/register">Создать аккаунт <ArrowRight size={16} aria-hidden="true" /></Link>
                <Link className="btn" style={{ borderColor: "#5a5d66", color: "#f3f2ee", background: "transparent" }} href="/catalog">Смотреть каталог</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
