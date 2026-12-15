# VFC — Vue Fastify CMS (boilerplate)

Фуллстек-монорепо и шаблон-болванка для быстрого старта проектов: **Vue 3 (client) + Fastify (server) + общие типы (shared)**.
Из коробки: аутентификация (JWT access/refresh, несколько ролей у пользователя и единая таблица прав), профиль, файловое хранилище, редактируемый через админку контент страниц и генератор форм, конструктор страниц из типовых блоков, новости с отложенной публикацией, сезоны (реестр и смена года с архивацией).

> Это шаблон. HomePage содержит 3 демо-секции (`HomeBanner`, `HomeProgram`, `HomeCommittee`) как живой пример загрузки контента с сервера.

## Структура

```
├── client/     # Vue 3 SPA (Vite, Pinia, Vue Router, vue-i18n, TanStack Query)
├── server/     # Fastify 5 REST API (TypeScript, MongoDB, Redis)
├── shared/     # Общие TypeScript-типы и константы между client и server
├── docker-compose.yml           # dev (server + client + redis)
├── docker-compose.prod.yml      # prod
├── docker-compose.test.yml      # тестовая prod-сборка
├── docs/                        # документация по фичам: page-builder, news, meta-tag, registration
└── CLAUDE.md   # инструкции для проекта
```

Подробнее по частям — в [server/Readme.md](./server/Readme.md) и [client/README.md](./client/README.md).
Подробнее по фичам — в `docs/`: [конструктор страниц](./docs/page-builder.md), [новости](./docs/news.md), [og-метатеги](./docs/meta-tag.md), [регистрация](./docs/registration.md).

## Стек

| Слой        | Технологии                                              |
|-------------|---------------------------------------------------------|
| Frontend    | Vue 3, TypeScript, Vite, Pinia, Vue Router, vue-i18n, TanStack Query |
| Backend     | Fastify 5, TypeScript, Pino, Swagger                    |
| БД          | MongoDB (native driver)                                 |
| Кэш/сессии  | Redis (хранение токенов)                                |
| Auth        | JWT (access + refresh), bcrypt                          |
| Почта       | Nodemailer                                              |
| Изображения | sharp                                                   |

## Быстрый старт (Docker)

Требуется установленный Docker. Пакетный менеджер внутри — **pnpm**.

```bash
# 1. Скопировать шаблон переменных окружения
cp .env.example .env

# 2. Сгенерировать стойкие секреты (JWT_SECRET / COOKIE_SECRET) прямо в .env
pnpm gen:secrets

# 3. Сгенерировать общие типы из shared/
pnpm run gen:types        # или pnpm run dev:types — в watch-режиме

# 4. Поднять весь стек (server + client + redis)
pnpm run dev:all
```

> **Секреты обязательны.** `.env.example` содержит только плейсхолдеры — они не пройдут проверку стойкости. Шаг 2 генерирует настоящие значения (`openssl rand -hex 32` → 64 hex-символа). В prod (`NODE_ENV=production`) сервер **упадёт на старте**, если `JWT_SECRET`/`COOKIE_SECRET` слабые или не заданы. Прод использует тот же `.env` — сгенерируйте его на прод-машине.

По умолчанию (см. `.env.example`):
- client → http://localhost:3002
- server → http://localhost:3001
- redis  → 3003

Для MongoDB укажите строку подключения в `MONGO_DB_CONNECT` (локальный инстанс или Atlas — в compose Mongo не поднимается).

### Полезные npm-скрипты (корень)

| Скрипт                | Назначение                                        |
|-----------------------|---------------------------------------------------|
| `pnpm dev:all`        | Поднять весь dev-стек                             |
| `pnpm dev:server`     | Только server + redis (с --build и watch)         |
| `pnpm dev:client`     | Только client                                     |
| `pnpm gen:secrets`    | Сгенерировать стойкие hex-секреты в `.env` (`--force` — перегенерить) |
| `pnpm gen:types`      | Сгенерировать типы из `shared/`                   |
| `pnpm dev:types`      | Генерация типов в watch-режиме                    |
| `pnpm dev:rebuild`    | Полный пересбор (down -v + up --build)            |
| `pnpm prod:build` / `prod:up` / `prod:down` | Prod через `docker-compose.prod.yml` |
| `pnpm stop`           | Остановить стек                                   |

### Локальный запуск без Docker

```bash
cd server && pnpm install && pnpm run dev    # nodemon
cd client && pnpm install && pnpm run dev    # vite
```

## Переменные окружения

Все переменные — в `.env` в корне (шаблон — `.env.example`).

```
JWT_SECRET, COOKIE_SECRET          # секреты, 64 hex-символа; fail-fast если нет/слабый (см. pnpm gen:secrets)
MONGO_DB_CONNECT, MONGO_DB_NAME    # MongoDB
SERVER_PORT, CLIENT_PORT, REDIS_PORT, PRODACTION_PORT
UPDATE_PAGES_DATA                  # true → обновить существующий CMS-контент и пересеять новости целиком (на проде — false)
MAILER_IS_ACTIVE, MAILER_HOST, MAILER_PORT, MAILER_FROM   # SMTP (Nodemailer)
MAILER_NAME                        # имя отправителя (необязательно; не задано — MAILER_FROM)
CONTEST_YEAR                       # год начального сезона (необязательно; активный сезон в БД важнее)
PUBLIC_SITE_URL, PUBLIC_SITE_NAME  # og-теги для превью ссылок (необязательно; имя сайта по умолчанию — VFC CMS)
```

## API (основное)

Все маршруты под префиксом `/api` (кроме `/upload`, `/health` и `/` — SPA с og-метатегами). В квадратных скобках — ключ таблицы `ACCESS` (см. «Роли и доступ»); `[auth]` — достаточно авторизации.

```
POST   /api/auth/login | registration | refresh | logout | logoutAll
PATCH  /api/auth/change-password        [auth]

GET    /api/profile/me                  [auth]
...    /api/users/...                   # [users:panel] — admin-CRUD, [users:read] — просмотр анкет

...    /api/storage/...                 [storage:read]  # файлы и папки; изменение — [storage:write]
...    /api/content/...                 # контент страниц, справочники и конфиги форм
...    /api/pages/...                   [pages:panel]  # конструктор страниц; публичная выдача открыта
GET    /api/news/list | item/:id        # публичная лента и карточка новости
...    /api/news/admin/...              [news:write]  # CRUD новостей
GET    /api/seasons/state               [season:panel]
POST   /api/seasons/change              [season:manage]  # смена года с архивацией данных
...    /api/reports/...                 [auth]  # пользовательский контент
GET    /upload/...                      # раздача загруженных файлов
GET    /health
GET    /                                # SPA с og-метатегами
```

Swagger-документация доступна на сервере (`@fastify/swagger-ui`).

## Аутентификация

- Два токена: короткоживущий **access** + долгоживущий **refresh**.
- Access — в памяти + Redis (TTL 15m prod / 30d dev).
- Refresh — httpOnly cookie + Redis (TTL 7d prod / 120d dev).
- Ключ Redis: `user:{userId}:token:{type}:{uuid}`.
- Пароли — bcrypt (12 раундов).
- Роли пользователя зашиты в access-токен (`roles[]`); смена ролей или удаление пользователя админом отзывает все его токены.

## Роли и доступ

- Роли: `superAdmin`, `admin`, `user`, `contestCurator`, `fairCurator`, `contentCurator`, `seasonCurator`.
- Кто что может — одна таблица `ACCESS` (`shared/constants/access.constants.shared.ts`); её проверяет `canAccess()` и на сервере (`requireAccess('ключ')`), и на клиенте (директива `v-can`, `usePermissions().can()`, `meta.access` роута). `admin` проходит любой ключ, кроме закрытых списков `['superAdmin']`.
- Разделы админки и меню задаёт один список `ADMIN_SECTIONS`; вход в `/admin` ведёт в первый доступный пользователю раздел.
- Права на отдельные документы (`PAGE_ACCESS`, `CONTENT_ACCESS`) в ядре пока пусты — их заполнят продуктовые карточки каскада 2.

## Общие типы и константы (`shared/`)

Единый источник типов между клиентом и сервером. После изменения `shared/types/*` или `shared/constants/*` запустите `pnpm gen:types` (или держите запущенным `pnpm dev:types`).
