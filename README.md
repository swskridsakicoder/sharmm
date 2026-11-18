# тише.

Платформа независимой музыки, построенная вокруг обратной связи, а не вокруг бесконечной ленты. Слушатель оставляет реакции с привязкой ко времени, артист видит, где трек цепляет, а где его выключают.

Это не мини-Spotify. Здесь нет рекомендательного чёрного ящика, рекламы и гонки за количеством прослушиваний. Главный сценарий: **артист загружает трек → слушатель слушает и реагирует → артист получает честную аналитику**.

---

## Стек

| Слой | Технологии |
| --- | --- |
| Frontend | React 19, Vite 7, wouter, TanStack Query, Tailwind CSS 4 |
| Backend | Node.js 22+, Express 5, Zod, pino |
| База | PostgreSQL 16/17, Drizzle ORM |
| Хранилище | локальная файловая система с HTTP Range streaming |
| Сборка | pnpm workspaces, esbuild (API), Vite (SPA) |

Никаких внешних auth-провайдеров, облачных бакетов и кодогенерации API. Один сервер отдаёт и API, и собранный SPA, и SEO-разметку.

---

## Структура репозитория

```
.
├── artifacts/
│   ├── api-server/          # Express API + раздача SPA + SEO
│   └── music-platform/      # React SPA
├── lib/
│   └── db/                  # Drizzle schema, подключение, seed
├── docker-compose.yml       # PostgreSQL для локальной разработки
├── .env.example
└── package.json             # корневые скрипты
```

Основные точки входа:

- `artifacts/api-server/src/app.ts` — middleware, статика, SEO-fallback, health probes.
- `artifacts/api-server/src/routes/music.ts` — основной API.
- `artifacts/api-server/src/lib/seo.ts` — метатеги, JSON-LD, sitemap, robots.
- `lib/db/src/schema/` — единственный источник правды для схемы БД.
- `artifacts/music-platform/src/App.tsx` — маршруты и провайдеры.
- `artifacts/music-platform/src/features/player/` — плеер, очередь, Media Session.
- `artifacts/music-platform/src/lib/api.ts` — типизированный клиент API.

---

## Быстрый старт

Нужны Node.js 22+, pnpm 10+ и PostgreSQL. Если Docker установлен, базу можно поднять одной командой.

```bash
cp .env.example .env          # Windows: Copy-Item .env.example .env
pnpm install

docker compose up -d          # PostgreSQL на localhost:5432

pnpm db:push                  # создать таблицы из Drizzle-схемы
pnpm db:seed                  # демо-артисты, треки, история, реакции

pnpm dev                      # API :8080 + Vite :5173
```

Откройте <http://localhost:5173>.

Если Docker недоступен, укажите свой `DATABASE_URL` в `.env` и выполните те же команды `db:push` / `db:seed`.

### Аккаунты

Платформа открыта для самостоятельной регистрации: email + пароль, без внешних
провайдеров. Пароли хранятся как scrypt-хеши (`node:crypto`), сессии — в
PostgreSQL, cookie `sid` — `HttpOnly` + `SameSite=Lax`.

При `AUTH_MODE=dev` дополнительно доступен демо-вход без пароля для
засеянных аккаунтов:

- `listener@tishe.local` — слушатель.
- `artist@tishe.local` — артист «Северный шум» (студия, загрузка треков).
- `nika@tishe.local`, `ocean@tishe.local` — другие артисты из seed.

`AUTH_MODE=off` полностью отключает вход и оставляет платформу в публичном read-only режиме.

> В production (`NODE_ENV=production`) демо-вход по умолчанию выключен, даже если `AUTH_MODE=dev`. Чтобы включить его для локального демо, задайте `ALLOW_DEV_AUTH=1`. Вход разрешён только для адресов `@tishe.local`.

Регистрация сразу создаёт сессию и профиль (ник генерируется автоматически,
его можно изменить на странице «Профиль»). Там же можно сменить пароль и
удалить аккаунт — удаление каскадно чистит профиль, артиста, треки,
плейлисты, реакции и историю.

---

## Скрипты

| Команда | Что делает |
| --- | --- |
| `pnpm dev` | Параллельно запускает API и Vite dev server |
| `pnpm build` | Typecheck + сборка SPA + production-бандл API |
| `pnpm start` | Запуск собранного API (раздаёт `artifacts/music-platform/dist`) |
| `pnpm typecheck` | Проверка типов во всех пакетах |
| `pnpm db:push` | Синхронизировать схему с БД (dev) |
| `pnpm db:generate` | Сгенерировать SQL-миграции |
| `pnpm db:migrate` | Применить миграции |
| `pnpm db:seed` | Заполнить БД демо-данными |
| `pnpm db:studio` | Drizzle Studio |
| `pnpm test:smoke` | Smoke-тест запущенного сервера (API, auth, uploads, SEO) |

Smoke-тест проверяет живой сервер и требует заполненную БД:

```bash
BASE_URL=http://localhost:8080 pnpm test:smoke
```

Если сервер ещё поднимается, скрипт сам ждёт `/readyz` до 10 секунд. Код возврата `1` означает, что хотя бы одна проверка упала; список проблем печатается в конце.

---

## Переменные окружения

Все значения — в `.env.example`. Обязательные для запуска: `DATABASE_URL`. Для production обязательно задайте `SESSION_SECRET`.

| Переменная | По умолчанию | Назначение |
| --- | --- | --- |
| `PORT` | `8080` | Порт API |
| `NODE_ENV` | `development` | `production` отключает pretty-логи |
| `PUBLIC_URL` | `http://localhost:8080` | Базовый URL для canonical, OG и sitemap |
| `SESSION_SECRET` | dev-заглушка | Подпись cookie и upload-токенов; в production обязателен |
| `DATABASE_URL` | — | PostgreSQL connection string |
| `AUTH_MODE` | `dev` | `dev` — вход по паролю + демо-аккаунты, `off` — без входа |
| `ALLOW_DEV_AUTH` | `0` | Разрешить демо-вход при `NODE_ENV=production` |
| `TRUST_PROXY` | `0` | Число прокси перед API (Express `trust proxy`) |
| `STORAGE_DIR` | `./.data/uploads` | Куда сохраняются загрузки |
| `MAX_UPLOAD_MB` | `80` | Лимит размера файла |
| `CORS_ORIGINS` | пусто | Разрешённые origin через запятую |
| `API_ORIGIN` | `http://localhost:8080` | Куда Vite проксирует `/api` в dev |
| `WEB_DIST` | `artifacts/music-platform/dist` | Откуда API раздаёт SPA |

---

## Что умеет платформа

### Слушатель

- Главная с новыми релизами, популярным и жанрами.
- Поиск по трекам, артистам, альбомам и жанрам.
- Полноценный плеер: seek, громкость, очередь, следующий/предыдущий, shuffle, repeat, Media Session, горячие клавиши.
- Лайки, история прослушивания, личные плейлисты.
- Реакции к треку с привязкой ко времени (`timestampSeconds`) — можно оставить комментарий к конкретной секунде.
- Профиль слушателя: имя, ник, био, аватар.

### Артист

- Студия: загрузка аудио и обложки, публикация трека, редактирование текста.
- Редактирование профиля артиста (имя, slug, био, аватар, баннер).
- Аналитика: прослушивания, уникальные слушатели, дослушивания, лайки, реакции, распределение по трекам.
- Удаление своих треков и артистского профиля.

### Публичные страницы и SEO

- `/` — главная.
- `/artists`, `/artists/:slug` — каталог и страница артиста.
- `/tracks/:id` — страница трека с `MusicRecording` JSON-LD.
- `/playlists/:id` — публичные плейлисты.
- `/search`, `/library`, `/studio`, `/profile` — `noindex`.
- Несуществующие треки, артисты, плейлисты и маршруты отдают HTTP 404 и `noindex`.
- `/sitemap.xml` собирается из БД, `/robots.txt` закрывает приватные разделы и `/api`.
- Сервер подменяет `<head>` в собранном `index.html` по маркерам `<!--app-head-start-->` / `<!--app-head-end-->`, поэтому метатеги видят и поисковики, и соцсети.

---

## Модель аналитики

Прослушивание засчитывается не по клику, а по факту прослушивания:

- событие пишется, когда трек дослушан или прослушано не меньше 30 секунд / 50% длительности;
- уникальность определяется парой `(session_id, track_id)`;
- события лежат в `track_plays`, агрегаты — в `tracks.play_count`;
- анонимные слушатели учитываются по browser session id, авторизованные — дополнительно по `user_id`.

Это даёт артисту метрику, которую сложно накрутить перезагрузкой страницы.

---

## Работа с медиа

- `POST /api/storage/uploads/request-url` выдаёт одноразовый upload URL.
- `PUT /api/storage/upload?token=…` принимает файл.
- `GET /api/storage/objects/...` стримит файл с поддержкой `Range` — нужен для seek в аудио.
- Разрешены только явно перечисленные аудио- и растровые image-типы (без SVG):
  `mp3`, `m4a` (`audio/mp4`), `aac`, `wav`, `ogg`, `webm`, `flac`; `jpg`, `png`, `webp`, `avif`, `gif`.
  MIME-алиасы вроде `audio/x-m4a` нормализуются к каноническому типу, а `.m4a` определяется
  по расширению, если браузер не сообщил тип файла.
- В seed используются внешние `https://` URL; клиент пропускает их напрямую и префиксует только локальные пути.

---

## Production

```bash
pnpm install --frozen-lockfile
pnpm build
NODE_ENV=production \
SESSION_SECRET="$(openssl rand -hex 32)" \
PUBLIC_URL="https://example.com" \
DATABASE_URL="postgresql://…" \
pnpm start
```

`PUBLIC_URL` должен быть реальным `https://`-адресом: от него зависят `Secure`-cookie сессии, HSTS и CSP `upgrade-insecure-requests`. На `http://` эти механизмы отключаются, поэтому production за TLS-терминацией обязателен.

Собранный API — один ESM-файл (`artifacts/api-server/dist/index.mjs`), который:

- отдаёт `/api/*`;
- раздаёт статику SPA с immutable-кэшем для `/assets/*`;
- рендерит SEO-метатеги для каждого маршрута;
- отвечает на `GET /healthz` (liveness) и `GET /readyz` (проверка БД).

Проверка после деплоя:

```bash
curl -f https://example.com/healthz
curl -f https://example.com/readyz
curl -f https://example.com/robots.txt
curl -f https://example.com/sitemap.xml
```

За обратным прокси (nginx, Caddy, Cloudflare) включите передачу `X-Forwarded-*` и задайте `TRUST_PROXY` равным числу прокси (обычно `1`). По умолчанию `TRUST_PROXY=0`, потому что доверять клиентскому `X-Forwarded-For` на напрямую открытом API нельзя — это позволяет обходить лимиты по IP.

### Деплой в Docker

В репозитории есть готовый образ и production-стек: PostgreSQL, API+SPA и volume для загрузок.

```bash
cp .env.production.example .env.production   # заполните PUBLIC_URL, SESSION_SECRET, POSTGRES_PASSWORD
docker compose --env-file .env.production -f docker-compose.prod.yml build
docker compose --env-file .env.production -f docker-compose.prod.yml --profile tools run --rm migrate
docker compose --env-file .env.production -f docker-compose.prod.yml up -d
```

`migrate` создаёт/обновляет схему (`drizzle-kit push`), `seed` — наполняет демо-данными:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml --profile tools run --rm seed
```

HTTPS «из коробки» (Caddy + Let's Encrypt) — дополнительный оверлей:

```bash
DOMAIN=tishe.example.com docker compose \
  --env-file .env.production \
  -f docker-compose.prod.yml -f deploy/docker-compose.caddy.yml \
  up -d --build
```

Нужны A/AAAA-запись на сервер и открытые порты 80/443. Без оверлея приложение слушает `127.0.0.1:8080` — его должен проксировать ваш nginx/Caddy.

Что важно в контейнере:

- образ собирается в два этапа, в runtime остаётся только `node` и два `dist` — API уже сбандлен esbuild'ом;
- загрузки живут в volume `tishe-uploads`, база — в `tishe-db`;
- есть `HEALTHCHECK` на `/healthz` и `restart: unless-stopped`;
- секреты передаются только через `--env-file`, в образ ничего не запекается.

### Деплой на Fly.io

Конфиг лежит в `fly.toml` (регион `fra`, `force_https`, health-check `/healthz`, volume `tishe_uploads` → `/data`). Порядок:

```bash
fly apps create tishe
fly volumes create tishe_uploads --region fra --size 1 -a tishe
fly postgres create --name tishe-db --region fra --initial-cluster-size 1 --password "$(openssl rand -hex 24)"
fly postgres attach tishe-db -a tishe            # выставит DATABASE_URL
fly secrets set SESSION_SECRET="$(openssl rand -hex 32)" PUBLIC_URL="https://tishe.fly.dev" -a tishe
fly deploy --remote-only -a tishe --ha=false
```

Миграции и seed выполняются снаружи, через прокси к базе (в runtime-образе нет `drizzle-kit`):

```bash
fly proxy 15432:5432 -a tishe-db &
DATABASE_URL="postgresql://tishe:<пароль>@127.0.0.1:15432/tishe" pnpm db:push
DATABASE_URL="postgresql://tishe:<пароль>@127.0.0.1:15432/tishe" pnpm db:seed
```

Особенности, которые легко забыть:

- volume монтируется как `root:root`, поэтому контейнер стартует от root, делает `chown` каталога `STORAGE_DIR` и через `setpriv` сбрасывает права на пользователя `node` (`deploy/docker-entrypoint.sh`);
- машину Postgres нужно оставить постоянно включённой: `fly machine update <id> -a tishe-db --autostop=off --autostart`, иначе она останавливается после простоя и `/readyz` отвечает 503;
- проверка после деплоя: `curl -f https://<app>.fly.dev/healthz`, `/readyz`, `/robots.txt`, `/sitemap.xml`;
- без привязанной карты Fly держит машины во «trial»-режиме и останавливает их через 5 минут простоя (`Trial machine stopping` в логах). Приложение и база поднимаются сами по первому запросу, но первый ответ после простоя занимает ~10 секунд; для постоянной работы нужна карта в биллинге.

---


## Ограничения и осознанные решения

- **Только локальное хранилище.** Для нескольких инстансов нужен общий volume или S3-совместимый драйвер; текущий интерфейс `lib/storage.ts` это позволяет добавить.
- **Парольная авторизация.** Регистрация и вход работают на email + пароль (scrypt, сессии в БД). Демо-вход `AUTH_MODE=dev` нужен только для засеянных аккаунтов без пароля; в production он выключен, пока явно не задан `ALLOW_DEV_AUTH=1`, и не даёт войти в аккаунт, у которого есть пароль. Для публичного продакшена имеет смысл добавить подтверждение email, восстановление пароля и, при желании, OAuth/OIDC.
- **Плейлисты вторичны.** Продукт сфокусирован на артистах и реакциях, поэтому плейлисты остались простыми: без обложек и совместного редактирования.
- **Нет рекомендаций.** Главная сортирует по свежести и прослушиваниям, а не по скрытому scoring-у.
- **Один процесс.** API и SPA собираются вместе; горизонтальное масштабирование потребует вынести uploads и включить sticky sessions либо stateless-сессии.
