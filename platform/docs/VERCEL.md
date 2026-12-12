# Деплой на Vercel

Приложение лежит в каталоге `platform/`. В корне репозитория находится другой монорепозиторий, поэтому в Vercel обязательно задайте **Root Directory = `platform`**.

На Vercel нет постоянного диска. Поэтому нужны внешние сервисы:

- PostgreSQL: Neon, Supabase, Vercel Postgres или любой PostgreSQL с SSL.
- S3-совместимое хранилище: Cloudflare R2, Supabase Storage, AWS S3, MinIO.
- Публичный домен для `APP_URL`.

## 0. Перед деплоем

1. Добавьте каталог `platform/` в git и запушьте репозиторий. Vercel собирает только то, что есть в репозитории.
2. Убедитесь, что в коммит попал `platform/package-lock.json`: команда установки — `npm ci`, без lock-файла она падает.
3. Не коммитьте `.env`, `.env.local`, `.data/` и `.next/`.
4. Локальные файлы в корне репозитория (`Dockerfile`, `docker-compose*.yml`, `fly.toml`, `deploy/`) относятся к другому приложению и на сборку `platform/` не влияют.

Проверка перед пушем:

```bash
cd platform
npm run typecheck
npm run lint
npm test
```

## 1. База данных

Создайте PostgreSQL и возьмите **pooled** строку подключения. Для Neon и Supabase добавьте `?sslmode=require`.

```env
DATABASE_URL=postgres://user:password@host:5432/database?sslmode=require
```

Схема и справочники применяются автоматически при сборке:

1. `scripts/check-env.ts` проверяет переменные.
2. `scripts/seed.ts` применяет миграции из `db/` и заполняет типы профилей и категории.
3. `next build` собирает приложение.

Демонстрационные профили не создаются.

## 2. Файловое хранилище

Создайте бакет и ключи доступа. Для Cloudflare R2 укажите endpoint и регион `auto`.

```env
STORAGE_DRIVER=S3
MAX_UPLOAD_MB=4
S3_ENDPOINT=https://<account>.r2.cloudflarestorage.com
S3_REGION=auto
S3_BUCKET=sharm
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
```

`S3_ENDPOINT` нужен для R2, Supabase и MinIO. Для AWS S3 оставьте его пустым. Бакет может быть приватным: файлы отдаются через `/api/media/[id]` с проверкой доступа.

Vercel принимает тело запроса до 4,5 МБ, поэтому `MAX_UPLOAD_MB=4`. Значение больше 4 МБ приведёт к ошибке платформы до обработки файла. Для больших видео нужен отдельный прямой upload в S3 или внешний CDN.

## 3. Проект в Vercel

1. Запушьте репозиторий в GitHub, GitLab или Bitbucket.
2. В Vercel нажмите **Add New → Project** и импортируйте репозиторий.
3. В **Root Directory** выберите `platform`.
4. Framework Preset: **Next.js**.
5. Build Command оставьте из `platform/vercel.json`: `npm run vercel-build`.
6. Install Command: `npm ci`.
7. Добавьте переменные окружения из таблицы ниже.
8. Нажмите **Deploy**.

`platform/vercel.json` уже задаёт framework, install и build команды.

## 4. Переменные окружения

| Переменная | Обязательно | Назначение |
|---|---|---|
| `DATABASE_URL` | Да | Внешний PostgreSQL, pooled-подключение с SSL |
| `APP_URL` | Да для домена | Публичный адрес без завершающего слеша |
| `STORAGE_DRIVER` | Да | `S3` |
| `S3_BUCKET` | Да | Имя бакета |
| `S3_REGION` | Да | Регион, для R2 — `auto` |
| `S3_ENDPOINT` | Для R2/Supabase | S3-совместимый endpoint |
| `S3_ACCESS_KEY_ID` | Да | Ключ доступа |
| `S3_SECRET_ACCESS_KEY` | Да | Секретный ключ |
| `MAX_UPLOAD_MB` | Да | `4` на Vercel |
| `SMTP_*` | Нет | Письма восстановления пароля |
| `SEED_ADMIN_EMAIL` | Нет | Создание администратора при сиде |
| `SEED_ADMIN_PASSWORD` | Нет | Пароль администратора при сиде |

Если `APP_URL` не задан, приложение использует `VERCEL_PROJECT_PRODUCTION_URL`. Для своего домена `APP_URL` обязателен, иначе canonical, sitemap и ссылки в письмах будут указывать на технический адрес.

`SESSION_SECRET` не используется: сессии хранятся в PostgreSQL в виде хешей случайных токенов.

## 5. Домен

1. Добавьте домен в **Project → Settings → Domains**.
2. Пропишите DNS-записи, которые покажет Vercel.
3. Установите `APP_URL=https://ваш-домен`.
4. Сделайте **Redeploy**, чтобы обновить метаданные и sitemap.

## 6. Первый администратор

Зарегистрируйте аккаунт через интерфейс, затем выдайте роль в базе:

```sql
update users set role = 'admin' where email = 'admin@example.com';
```

После этого откройте `/dashboard/moderation`.

## 7. Проверка после деплоя

- `GET /` — 200, заголовок `{sharm}`.
- `GET /catalog` — каталог и фильтры.
- `GET /robots.txt` и `GET /sitemap.xml` — правильный домен.
- Регистрация, создание профиля и проекта.
- Загрузка изображения: файл появляется в S3, а `/api/media/[id]` возвращает его.
- Восстановление пароля: письмо приходит при настроенном SMTP.

## 8. Ограничения Vercel

- Нет постоянного диска: локальный PGlite и `STORAGE_DIR` не используются.
- Тело запроса до 4,5 МБ: лимит загрузки 4 МБ.
- Функции могут запускаться в нескольких экземплярах: подключение к PostgreSQL идёт через pooler.
- Preview-деплои лучше направлять в отдельную базу и отдельный бакет, чтобы не менять production-данные.
- Миграции выполняются на сборке. Не запускайте два деплоя одновременно, если меняете схему.

## 9. Vercel CLI

```bash
cd platform
npx vercel link
npx vercel env pull .env.local
npx vercel --prod
```

Для локальной проверки production-сборки:

```bash
npm run build
npm run start
```
