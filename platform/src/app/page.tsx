import Link from "next/link";
import { Hero } from "@/components/home/hero";
import { ProfileCard } from "@/components/catalog/profile-card";
import { ProjectCard } from "@/components/catalog/project-card";
import { MotionReveal } from "@/components/ui/motion-reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { getCurrentUser } from "@/lib/auth/session";
import { getFavoriteIds } from "@/lib/data/account";
import {
  getDiscussedComments, getFeaturedProfiles, getPopularProjects, getProfilesByType,
  getRecentProfiles,
} from "@/lib/data/profiles";

export default async function HomePage() {
  const user = await getCurrentUser();
  const [featured, recent, musicians, artists, studios, projects, discussions] = await Promise.all([
    getFeaturedProfiles(6),
    getRecentProfiles(9),
    getProfilesByType("musician", 4),
    getProfilesByType("3d_artist", 4),
    getProfilesByType("design_studio", 4),
    getPopularProjects(6),
    getDiscussedComments(3),
  ]);
  const favorites = new Set(user ? await getFavoriteIds(user.id) : []);
  const heroProfiles = [...featured, ...recent].slice(0, 3);
  const signedIn = Boolean(user);

  return (
    <>
      <Hero profiles={heroProfiles.length ? heroProfiles : recent.slice(0, 3)} />

      <section className="section container" id="featured">
        <SectionHeading
          eyebrow="Подборка платформы"
          title="Компании, за которыми стоит следить"
          note="Профили, отобранные редакцией платформы. Новые публикации появляются здесь после модерации и отметки редакции."
          href="/catalog?sort=popular"
        />
        {featured.length ? (
          <>
            <MotionReveal>
              <ProfileCard profile={featured[0]} variant="wide" favorite={favorites.has(featured[0].id)} signedIn={signedIn} />
            </MotionReveal>
            <div className="grid-3" style={{ marginTop: 22 }}>
              {featured.slice(1, 7).map((profile, index) => (
                <MotionReveal key={profile.id} delay={index * 0.06}>
                  <ProfileCard profile={profile} favorite={favorites.has(profile.id)} signedIn={signedIn} />
                </MotionReveal>
              ))}
            </div>
          </>
        ) : (
          <div className="empty"><div className="empty__title">Подборка пока пуста</div>Опубликуйте первый профиль, чтобы он появился здесь.</div>
        )}
      </section>

      <section className="section section--tight" style={{ background: "linear-gradient(180deg, #11131a 0%, #181b24 100%)", color: "var(--paper)" }}>
        <div className="container">
          <SectionHeading eyebrow="Творческие профили" title="Разные дисциплины, общая библиотека" />
          <div className="grid-3">
            {[
              { title: "Музыканты и исполнители", items: musicians, type: "musician" },
              { title: "3D-художники", items: artists, type: "3d_artist" },
              { title: "Креативные студии", items: studios, type: "design_studio" },
            ].map((group) => (
              <MotionReveal key={group.type}>
                <div style={{ borderTop: "1px solid #4a4d59", paddingTop: 18 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
                    <h3 style={{ fontSize: 24 }}>{group.title}</h3>
                    <Link className="section__link" href={`/catalog?type=${group.type}`} style={{ color: "var(--paper)", borderColor: "var(--paper)" }}>Все</Link>
                  </div>
                  <div style={{ marginTop: 18, display: "grid", gap: 10 }}>
                    {group.items.length ? group.items.map((profile) => (
                      <Link key={profile.id} href={`/${profile.type_slug}/${profile.slug}`} className="dark-list-item">
                        <span>{profile.name}</span>
                        <span className="eyebrow" style={{ color: "#a9adb9" }}>{profile.tagline}</span>
                      </Link>
                    )) : <span style={{ color: "#a9adb9", fontSize: 14 }}>Профилей пока нет</span>}
                  </div>
                </div>
              </MotionReveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section container" id="new">
        <SectionHeading eyebrow="Свежее" title="Новые {sharm}" note="Недавно опубликованные профили и их первые проекты." href="/catalog?sort=new" />
        <div className="grid-3">
          {recent.map((profile, index) => (
            <MotionReveal key={profile.id} delay={(index % 3) * 0.07}>
              <ProfileCard profile={profile} variant={index % 5 === 0 ? "masonry" : "standard"} favorite={favorites.has(profile.id)} signedIn={signedIn} />
            </MotionReveal>
          ))}
        </div>
      </section>

      <section className="section section--tight" style={{ borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)" }}>
        <div className="container">
          <SectionHeading eyebrow="Работы" title="Популярные проекты" href="/catalog?sort=popular" linkLabel="Все профили" />
          <div className="grid-3">
            {projects.map((project, index) => (
              <MotionReveal key={project.id} delay={index * 0.06}><ProjectCard project={project} /></MotionReveal>
            ))}
          </div>
          {!projects.length && <div className="empty">Публичных проектов пока нет.</div>}
        </div>
      </section>

      <section className="section container">
        <SectionHeading eyebrow="Обсуждения" title="Что говорят о работах" note="Комментарии посетителей к публичным профилям." href="/catalog" linkLabel="Перейти к профилям" />
        <div className="grid-3">
          {discussions.map((comment) => (
            <MotionReveal key={comment.id}>
              <figure style={{ margin: 0, padding: 26, border: "1px solid var(--ink)", background: "var(--surface)" }}>
                <blockquote style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 24, lineHeight: 1.2 }}>
                  «{comment.body}»
                </blockquote>
                <figcaption style={{ marginTop: 20, display: "flex", justifyContent: "space-between", gap: 12 }} className="eyebrow">
                  <span>{comment.author_name}</span>
                  <Link href={`/${comment.type_slug}/${comment.profile_slug}#comment-${comment.id}`}>{comment.profile_name}</Link>
                </figcaption>
              </figure>
            </MotionReveal>
          ))}
          {!discussions.length && <div className="empty">Обсуждений пока нет. Оставьте первый комментарий в любом профиле.</div>}
        </div>
      </section>

      <section className="section container-narrow" style={{ textAlign: "center" }}>
        <MotionReveal>
          <div className="eyebrow">Ваша очередь</div>
          <h2 style={{ fontSize: "clamp(40px, 7vw, 90px)", margin: "14px 0 24px" }}>Покажите, что вы делаете</h2>
          <p style={{ color: "var(--muted)", maxWidth: "52ch", margin: "0 auto 28px" }}>
            Создайте профиль, загрузите обложку и проекты. Никаких конструкторов: платформа сама соберёт страницу под вашу категорию.
          </p>
          <Link className="btn" href="/register">Создать профиль</Link>
        </MotionReveal>
      </section>
    </>
  );
}
