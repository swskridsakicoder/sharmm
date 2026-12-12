# {sharm}

Платформа для компаний, музыкантов, 3D-художников, студий и фрилансеров: каталог, типизированные публичные профили, проекты, комментарии, избранное, уведомления, модерация и личный кабинет. Приложение живёт в каталоге [`platform/`](platform/).

## Требования

- Node.js 22.12 или новее
- PostgreSQL 14+ для production. Локально можно работать на встроенном PGlite — отдельная база не нужна.

## Быстрый старт

```bash
cd platform
npm ci
cp .env.example .env.local
npm run db:init
npm run dev
```

На Windows `cp` заменяется на `Copy-Item .env.example .env.local`. Dev-сервер откроется на `http://localhost:3000`.

Без `DATABASE_URL` приложение использует локальный PGlite в `platform/.data/pgdata`, а файлы пишет в `platform/.data/uploads`. Демонстрационные профили не создаются: контент добавляется вручную через кабинет.

## Проверки

```bash
cd platform
npm run typecheck
npm run lint
npm test
npm run test:e2e
```

## Production и Vercel

Production требует внешний PostgreSQL и S3-совместимое хранилище: на Vercel нет постоянного диска. Переменные перечислены в [`platform/.env.production.example`](platform/.env.production.example), пошаговая инструкция — в [`platform/docs/VERCEL.md`](platform/docs/VERCEL.md).

## Структура

```
platform/            приложение: Next.js, PostgreSQL, S3, тесты
  db/                SQL-схема, RLS-политики и миграции
  src/               страницы, API-маршруты, компоненты и логика
  scripts/           инициализация БД, сиды, проверка env
  tests/             Vitest и Playwright
  docs/              инструкции по деплою
.agents/, .opencode/ локальные конфигурации инструментов разработки
```
