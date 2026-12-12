import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__grid">
          <div>
            <div className="wordmark">{"{sharm}"} <span>АРХИВ РАБОТ</span></div>
            <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 12, maxWidth: "34ch" }}>
              Профили компаний и авторов, проекты и обсуждения в одной библиотеке.
            </p>
          </div>
          <div>
            <div className="site-footer__title">Навигация</div>
            <Link href="/catalog">Каталог</Link>
            <Link href="/catalog?sort=new">Новые профили</Link>
            <Link href="/catalog?sort=popular">Популярное</Link>
            <Link href="/dashboard">Личный кабинет</Link>
          </div>
          <div>
            <div className="site-footer__title">Категории</div>
            <Link href="/catalog?type=company">Компании</Link>
            <Link href="/catalog?type=musician">Музыканты</Link>
            <Link href="/catalog?type=3d_artist">3D-художники</Link>
            <Link href="/catalog?type=design_studio">Дизайн-студии</Link>
          </div>
          <div>
            <div className="site-footer__title">Платформа</div>
            <Link href="/register">Создать профиль</Link>
            <Link href="/dashboard/favorites">Избранное</Link>
            <Link href="/dashboard/notifications">Уведомления</Link>
          </div>
        </div>
        <p className="eyebrow" style={{ marginTop: 36 }}>
          Профили и работы публикуют владельцы аккаунтов. Платформа задаёт структуру страниц по типу профиля.
        </p>
      </div>
    </footer>
  );
}
