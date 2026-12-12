"use client";

import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowRight, Search } from "lucide-react";
import { useRef } from "react";
import type { ProfileCard as ProfileCardType } from "@/types";

export function Hero({ profiles }: { profiles: ProfileCardType[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const shiftA = useTransform(scrollYProgress, [0, 1], ["0%", reduced ? "0%" : "-12%"]);
  const shiftB = useTransform(scrollYProgress, [0, 1], ["0%", reduced ? "0%" : "16%"]);

  const frames = profiles.slice(0, 3);
  const placeholders = ["АР", "ТВ", "СТ"];

  return (
    <section className="hero container" ref={ref}>
      <div className="hero__grid">
        <div>
          <div className="eyebrow" style={{ marginBottom: 18 }}>Каталог творческих профилей · от компаний до независимых авторов</div>
          <h1 className="hero__title">Работы, за <em>которыми</em> стоят люди</h1>
          <p className="hero__lead">
            Компании, музыканты, 3D-художники и студии в одном месте. Изучайте {"{sharm}"}, слушайте треки, смотрите проекты и оставляйте комментарии.
          </p>
          <form className="hero__search" action="/catalog" method="get" role="search" data-testid="hero-search">
            <label className="sr-only" htmlFor="hero-q">Поиск компаний и авторов</label>
            <input id="hero-q" name="q" type="search" placeholder="Имя, специализация, инструмент…" autoComplete="off" />
            <button type="submit" aria-label="Найти"><Search size={18} aria-hidden="true" /></button>
          </form>
          <div className="hero__actions">
            <Link className="btn" href="/catalog">Смотреть {"{sharm}"} <ArrowRight size={16} aria-hidden="true" /></Link>
            <Link className="btn btn--light" href="/register">Создать свой профиль</Link>
          </div>
        </div>
        <motion.div className="hero__stage" style={{ y: shiftA }}>
          {[0, 1, 2].map((index) => {
            const profile = frames[index];
            return (
              <motion.div
                key={profile?.id ?? `placeholder-${index}`}
                className={`hero__frame hero__frame--${["a", "b", "c"][index]}`}
                style={index === 1 ? { y: shiftB } : undefined}
                initial={reduced ? undefined : { opacity: 0, scale: 0.94 }}
                animate={reduced ? undefined : { opacity: 1, scale: 1 }}
                transition={{ duration: 0.7, delay: index * 0.12, ease: [0.2, 0.7, 0.2, 1] }}
              >
                {profile ? (
                  <Link href={`/${profile.type_slug}/${profile.slug}`} aria-label={`Открыть профиль ${profile.name}`}>
                    {profile.cover_asset_id ? (
                      <img src={`/api/media/${profile.cover_asset_id}`} alt={`Обложка профиля ${profile.name}`} loading={index === 0 ? "eager" : "lazy"} decoding="async" />
                    ) : (
                      <div className="asset-placeholder">{profile.name.slice(0, 2).toUpperCase()}</div>
                    )}
                  </Link>
                ) : (
                  <div className="asset-placeholder">{placeholders[index]}</div>
                )}
              </motion.div>
            );
          })}
          <span className="hero__caption">АРХИВ ПОРТФОЛИО</span>
        </motion.div>
      </div>
    </section>
  );
}
