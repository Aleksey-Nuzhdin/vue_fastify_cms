# VFC

## Project Structure

Fullstack monorepo: Vue 3 (client) + Fastify (server) + shared types.

```
├── client/          # Vue 3 SPA (Vite, Pinia, Vue Router)
├── server/          # Fastify REST API (TypeScript, MongoDB, Redis)
├── shared/          # Shared TypeScript types and constants between client and server
├── docs/            # Feature docs: page-builder, news, meta-tag, registration
├── .claude/         # Repo skills for Claude Code + settings.json
├── scripts/         # gen-secrets.mjs
├── docker-compose.yml           # dev (server + client + redis)
├── docker-compose.prod.yml      # prod (single app container + redis)
├── docker-compose.test.yml      # test prod build
└── CLAUDE.md
```

### Server (`server/`)

```
server/src/
├── index.ts                  # Entry point → startServer()
├── server.ts                 # Server startup, graceful shutdown
├── app.ts                    # Fastify app builder, plugin registration
├── configs/
│   ├── auth.config.ts        # JWT/token TTL settings
│   └── index.ts              # initEnv() — fail-fast env validation
├── plugins/
│   ├── jwt.ts                # @fastify/jwt setup
│   ├── redis.ts              # @fastify/redis setup
│   ├── seeds.ts              # Content seeding (UPDATE_PAGES_DATA flag)
│   └── mongodb/
│       ├── mongodb.ts        # MongoDB connection plugin
│       └── mongodb.init.ts   # Collections + indexes: users, folders, files, reports, formConfigs, content, pages, news, seasons
├── common/
│   ├── middlewares/
│   │   └── authRole.guard.ts # Auth guards: requireAuth, requireAdmin, requireAccess('key')
│   ├── errors/               # Custom error factory (validation, unauthorized, etc.)
│   └── utils/                # Shared helpers: i18n (pickLang), slugify, publishDate, images, revokeUserTokens
├── routes/
│   └── index.ts              # Route prefixes (/api/auth, /api/users, …) + SPA HTML with og tags
├── services/                 # Cross-module services: mailer, file storage, image resize, spaHtml (og tags)
├── seeds/                    # Loader/expander/service + data/{forms,pages,content,news}
└── modules/
    ├── auth/
    │   ├── auth.routes.ts    # POST login, registration, refresh, logout, PATCH change-password
    │   ├── auth.controller.ts
    │   ├── auth.service.ts   # JWT generation, bcrypt, Redis token storage
    │   └── auth.types.ts
    ├── users/
    │   ├── users.repository.ts  # MongoDB CRUD (findByEmail, findById, create, update, delete)
    │   ├── users.routes.ts
    │   ├── users.controller.ts
    │   └── users.service.ts
    ├── profile/              # GET /api/profile/me, profile update, avatar upload
    ├── storage/              # File/folder management (files/, folders/)
    ├── content/              # Page sections + reference lists (type: 'page' | 'content') and form configs
    ├── pages/                # Page builder: page manifest + sections (families: directions, archive)
    ├── news/                 # Editorial collection with scheduled publishing
    ├── seasons/              # Seasons registry + rollover (Redis lock, resume journal)
    ├── reports/              # User-generated content
    └── upload/               # Serving uploaded files
```

### Client (`client/`)

```
client/src/
├── main.ts
├── App.vue
├── i18n.ts                   # vue-i18n setup
├── modules/
│   ├── auth/
│   │   ├── auth.store.ts     # Pinia auth store: user, roles, can(rule)
│   │   ├── auth.api.ts       # API calls to /api/auth
│   │   ├── auth.types.ts
│   │   ├── composables/      # useForgotPassword
│   │   └── pages/            # LoginPage, Registration, ForgotPassword
│   ├── profile/
│   │   ├── composables/useProfile.ts
│   │   └── components/ProfileChangePassword.vue
│   ├── admin/                # Admin panel; the section list is admin.sections.ts (ADMIN_SECTIONS)
│   ├── page-builder/         # Page builder: block registry, components, variants, BuilderPage
│   ├── news/                 # Public news: /news, /news/:id
│   ├── public/pages/Home/    # Public HomePage + demo sections
│   └── testPage/
├── pages/                    # 404Page, GuardPage
├── shared/                   # UI, components, composables, layouts, directives (v-can), api/fetcher.ts
├── locales/                  # i18n messages (ru.json, en.json)
└── router/                   # Vue Router: routes.ts + routes.guard.ts (meta.access, roleRedirect)
```

### Shared (`shared/`)

```
shared/
├── types/
│   ├── auth.types.shared.ts      # AuthUser, LoginRequest, RegistrationDto, ChangePasswordDto
│   ├── user.types.shared.ts      # User types (roles[])
│   ├── pageBuilder.types.shared.ts, news.types.shared.ts, season.types.shared.ts
│   ├── form/pages/               # Page-data types + generated barrel (pnpm run gen:types)
│   └── ...
└── constants/                    # Single source of truth for roles and access
    ├── user.constants.shared.ts      # USER_ROLES, UserRole
    ├── access.constants.shared.ts    # ACCESS, PAGE_ACCESS, CONTENT_ACCESS, canAccess
    ├── page-sections.constants.shared.ts, upload.constants.shared.ts
```

## Tech Stack

| Layer     | Technology                                    |
|-----------|-----------------------------------------------|
| Frontend  | Vue 3, TypeScript, Vite, Pinia, Vue Router, @tanstack/vue-query (server state), vue-dompurify-html |
| Backend   | Fastify 5, TypeScript, Pino (logging), sharp (image resize) |
| Database  | MongoDB (native driver; external service — not in docker-compose) |
| Cache     | Redis (token/session storage; docker network only) |
| Auth      | JWT (access + refresh tokens), bcrypt         |
| Validation| manual checks in services (Zod planned, not used yet) |

**No tests** (client has vitest configured but zero test files; none planned short-term).

## Auth System

- **Two-token pattern**: short-lived access token + long-lived refresh token
- Access token: in memory + Redis. TTL: 15m (prod) / 30d (dev)
- Refresh token: HTTP-only cookie + Redis. TTL: 7d (prod) / 120d (dev)
- Redis key format: `user:{userId}:token:{type}:{uuid}`
- Password hashing: bcrypt with 12 rounds
- Cookie: httpOnly, secure, sameSite=lax, path=/api/auth
- Roles: a user may hold several roles; the access token carries `roles: UserRole[]`
- Role change or user deletion by an admin revokes all of the user's tokens (roles live in the JWT)

## Roles & Access

Roles (`shared/constants/user.constants.shared.ts`): `superAdmin`, `admin`, `user`,
`contestCurator` (read-only access to user profiles; applications come with P-02),
`fairCurator` (page builder + storage), `contentCurator` (news, reference
lists + storage), `seasonCurator` (Season section: season rollover).

Who may do what lives in ONE table — `ACCESS` in
`shared/constants/access.constants.shared.ts`, checked by `canAccess()` on both
sides: server `requireAccess('key')`, client `v-can="'key'"` /
`usePermissions().can('key')` / route `meta.access`. `admin` passes every key
except closed lists marked `['superAdmin']` — only the roles named there pass.

Where one endpoint serves documents of different owners, the route guard only
opens the section (`pages:panel`) and the service checks the document:
`canEditPage(roles, slug, family?)` (map `PAGE_ACCESS`; `family: 'archive'` pages
are editable by everyone with `pages:panel`) and `canEditContent(roles, id, type)`
(map `CONTENT_ACCESS`). Both maps are EMPTY in the core: per-document grants
arrive with the cascade-2 product cards; until then a document inside an opened
section is editable only with the general key (`pages:write`, `pagesData:write`,
`lists:write`).

Admin menu and the `/admin` entry redirect share
`client/src/modules/admin/admin.sections.ts` (`ADMIN_SECTIONS`: pages-data, pages,
lists, news, files, reports, users, season).

Keys of the table that have no route in the core yet: `events:write`, `guests:write`
(come with P-01), `applications:read`, `applications:write`, `applications:delete`
(come with P-02), and `pages:fair`, `lists:program`, `storage:panel` — reserved
for product pages that are not in the core.

## API Endpoints

`[key]` — ACCESS key checked by `requireAccess`; admin and superAdmin pass any
key except closed lists. `[auth required]` — authentication only.

```
POST   /api/auth/login
POST   /api/auth/registration
POST   /api/auth/refresh
POST   /api/auth/logout           [auth required]
POST   /api/auth/logoutAll        [auth required]
PATCH  /api/auth/change-password  [auth required]
GET    /api/auth/check-email/:email          # is email free for registration
POST   /api/auth/forgot-password
POST   /api/auth/reset-password-code

GET    /api/profile/me            [auth required]
PATCH  /api/profile/update         [auth required]
PATCH  /api/profile/upload/avatar  [auth required]   # rate-limited per user

GET    /api/users/all              [users:panel]
POST   /api/users/create           [users:panel]
PATCH  /api/users/update/:id       [users:panel]
DELETE /api/users/delete/:id       [users:panel]
GET    /api/users/item/:id         [users:read]
GET    /api/users/list             [users:read]
GET    /api/users/years            [users:read]     # registration years (filter options)
...    /api/storage/...            [storage:read]  # files & folders; create/update/delete — storage:write
...    /api/content/data/...       # page sections & reference lists (read is public)
PATCH  /api/content/data/update/:id [auth required]   # per-document check in the service
GET    /api/content/config/...     # form configs
GET    /api/pages/item/:page       # public: assembled page-builder page
...    /api/pages/admin/...        [pages:panel]    # create/delete additionally need pages:write
GET    /api/news/list              # public feed: isShow + publication date reached
GET    /api/news/item/:id          # public news card
...    /api/news/admin/...         [news:write]     # admin CRUD
GET    /api/seasons/state          [season:panel]
POST   /api/seasons/change         [season:manage]  # closed list: superAdmin + seasonCurator
...    /api/reports/...            [auth required]  # user-generated content; /all needs reports:panel
GET    /upload/...                  # serving uploaded files
GET    /health
GET    /                           # SPA index.html with og meta tags
```

## Environment Variables

See `.env.example` in the repo root for the full template.

```
JWT_SECRET, COOKIE_SECRET          # required — fail-fast on start if missing
MONGO_DB_CONNECT=mongodb://localhost:27017/   # MongoDB is external (container or remote server)
MONGO_DB_NAME=test
SERVER_PORT=3001                   # docker-compose port mapping only — the app always listens on 3000
CLIENT_PORT=3002                   # docker-compose port mapping only
REDIS_PORT=3003                    # docker-compose port mapping only
PRODACTION_PORT=3004               # docker-compose.prod.yml port mapping
UPDATE_PAGES_DATA=false            # true → update existing CMS content AND wipe + reseed news; must be false in production
MAILER_IS_ACTIVE, MAILER_HOST, MAILER_PORT, MAILER_FROM   # Nodemailer (SMTP)
MAILER_NAME                        # optional sender display name; falls back to MAILER_FROM
CONTEST_YEAR                       # optional year of the first season; the active season in DB wins, calendar year is the last fallback
PUBLIC_SITE_URL, PUBLIC_SITE_NAME  # optional og-tag defaults (site URL / site name; unset → request headers, 'VFC CMS')
```

`REDIS_URL` is required by the server but is intentionally NOT in `.env` — it is
hardcoded in docker-compose (`redis://redis:6379`): Redis lives only inside the
docker network and is reachable only by the server.

## Commands

**The project runs in Docker only.** Dev = `docker compose up` (server, client,
redis; MongoDB is external). Prod = `docker-compose.prod.yml` (single `app`
container + redis). Running `pnpm run dev` outside docker will fail on startup
without `REDIS_URL`.

> **Docker is the developer's domain, not Claude's.** Do not run any `docker`
> commands: neither `up`/`down`/`restart`/`build`, nor read-only ones (`ps`,
> `logs`, `exec`). The dev compose restarts running containers on file changes;
> the developer checks that they work. The ban is duplicated in
> `.claude/settings.json` (`permissions.deny`), so the calls are blocked anyway.
>
> What to do instead: edit the code and verify statically (see the checklist
> below) — it all works without docker. If a check needs a running container or
> its logs, ask the developer to look and say what exactly to look for.

**Package manager**: pnpm (not npm)

```bash
docker compose up                # Development (server + client + redis)

# Inside the containers / for builds:
cd server && pnpm run build      # Build (tsup + build-seeds.mjs)
cd client && pnpm run build      # Build (type-check + vite build)
```

**Static checks (no docker)** — run before handing work over:

```bash
cd server && pnpm exec tsc --noEmit     # server + shared types
cd client && pnpm exec vue-tsc --build  # client types
cd server && node build-seeds.mjs       # seeds build the production way
pnpm run gen:types                      # repo root: shared/types/form/pages/index.ts
```
