---
name: create-page
description: Создать новую страницу с данными из API — серверный модуль и эндпоинт, клиентский домен (api, composables, компоненты, страницы), роут, локали
argument-hint: <domain-id> <описание данных и экранов>
disable-model-invocation: true
user-invocable: true
---

# Создание страницы с данными из API

Аргументы: `$ARGUMENTS` — первый токен это id домена (kebab-case, обычно множественное число:
`news`), всё остальное — описание данных и экранов.

Дальше `<domain>` = первый токен, `<Domain>` = он же в PascalCase.

Это про страницу, у которой есть **своя коллекция**: список сущностей, карточка одной сущности,
фильтры, пагинация. Содержимое правится не редактором страниц, а своим разделом админки (или
вообще не правится).

Когда этот скилл **не** подходит:

- содержимое страницы набирает редактор в `/admin/pages-data`, а вёрстка собирается из секций
  → `/create-constructor-page <page-id> <описание секций>`;
- нужна ещё одна секция на уже существующей конструкторной странице
  → `/create-section <page-id> <section-id> <описание>`.

### Как отличить, и почему не по наличию сида

Считать признаком «есть сид» нельзя: у доменной страницы **тоже** бывает сид — заголовок,
описание, картинка, инфоблок. Доля данных из `content` со временем растёт, и признак,
привязанный к ней, начнёт врать ровно тогда, когда редактору захочется править подпись.

Видов страниц три, и различают их два вопроса подряд:

```
Состав и порядок секций задаёт редактор в /admin/pages?
├─ да  → билдерная (коллекция pages). Страницу создаёт редактор, кода не нужно.
│        Разработчик делает не страницу, а блок → /create-block
└─ нет → убери сид, что останется?
         ├─ пусто, показывать нечего          → конструкторная → /create-constructor-page
         └─ список и карточки работают,        → ДОМЕННАЯ → этот скилл
            пропали только подписи
```

`home` без сида — пустое место. `news` без сида — живой список новостей без заголовка.
Вопрос не в том, сколько полей приезжает из CMS, а в том, **что владеет страницей**.

**Эталон — домен `news`.** Он сделан ровно по этому плану: читай его файлы, а не выдумывай
структуру заново.

---

## Модель: папка = домен

Весь домен лежит в одном модуле, слои — внутри него:

```
client/src/modules/<domain>/
├── <domain>.api.ts                   # только запросы, без vue-реактивности
├── composables/
│   ├── use<Domain>.ts                # список — своя коллекция
│   ├── use<Domain>Item.ts            # одна сущность
│   └── use<Domain>PageContent.ts     # обвязка из content, если она есть
├── components/
│   └── <Domain>Card.vue              # доменные компоненты
└── pages/
    ├── <Domain>Page.vue              # роут списка
    └── <Domain>ItemPage.vue          # роут /:id
```

Оба источника — своя коллекция и `content` — прячутся **внутрь модуля**. Страница не должна
знать, что их два: она берёт данные из одного композабла, подписи из другого, и оба лежат
рядом.

Правила, которые держат структуру:

- **внутри модуля импорты относительные** (`../composables/use<Domain>`), наружу — через `@/`.
  Так сделаны все `modules/admin/*`, смотри `admin/news/pages/AdminNewsPage.vue`;
- страница тянет из домена, домен из страниц — никогда;
- доменный компонент (`<Domain>Card.vue`) живёт здесь, а не в `shared/ui`: в `shared/ui` только
  то, что ничего не знает о предметной области;
- если карточку начнёт переиспользовать другая страница — ничего не меняется, она просто
  импортирует `@/modules/<domain>/components/<Domain>Card.vue`.

## Шаг 0 — Изучить эталон

Прочитай перед началом:

- `client/src/modules/news/` — весь модуль целиком, это скелет будущего
- `client/src/shared/api/fetcher.ts` — `fetcher.get/post/...`, и `fetcher.error.ts` рядом
- `client/src/shared/composables/content/useOptionList.ts` — если нужен справочник
- `server/src/modules/news/news.routes.ts` — публичные роуты рядом с приватными
- `server/src/routes/index.ts` — регистрация префиксов

## Шаг 1 — Договориться о составе

Если из аргументов не ясно — **спроси и не начинай, пока не ответят**. По одному вопросу за раз.

Что стоит уточнить: какие поля у сущности; нужна ли подстраница `/:id`; есть ли фильтры и по
чему; нужна ли пагинация; переводится ли содержимое на два языка (см. Шаг 5, решение про `lang`);
кто и где это редактирует; нужен ли пункт в шапке/подвале.

---

## Шаг 2 — Серверная часть

Сначала проверь, нет ли уже готового эндпоинта: `server/src/modules/` и `server/src/routes/index.ts`.
Часто публичная выдача — это новый роут поверх **существующей** коллекции, а не новый модуль
(`/api/news/list` и `/api/news/item/:id` — два роута одной коллекции `news`).

Если модуля нет, он собирается из пяти файлов рядом:

```
server/src/modules/<domain>/
├── <domain>.routes.ts       # только пути и guard'ы
├── <domain>.controller.ts   # разбор запроса, вызов сервиса
├── <domain>.service.ts      # бизнес-логика, фильтрация видимого
├── <domain>.repository.ts   # доступ к Mongo
└── <domain>.types.ts        # серверные типы (в shared уходит только контракт)
```

и регистрируется в `server/src/routes/index.ts` внутри блока с префиксом `/api`:

```ts
app.register(<domain>Routes, { prefix: '/<domain>' })
```

Конвенция публичных путей — рядом с приватными в том же роутере:

```ts
app.get('/public/list', controller.findPublicList)
app.get('/public/item/:id', controller.findPublicById)
```

- **Видимость решает сервер, не клиент.** Неопубликованное, скрытое и несуществующее наружу
  обязаны быть неотличимы — все три дают 404. Иначе по перебору id утекает факт существования
  черновика.
- Публичный ответ не должен содержать служебных полей. Заводи отдельный тип (`ApplicationPublic`),
  а не отдавай документ как есть.
- Список отдавай уже отсортированным и с `count` — общим числом подходящих под фильтр, а не
  длиной выдачи: без него не сделать «Показать ещё».

## Шаг 3 — Shared типы

Контракт между клиентом и сервером — в `shared/types/<domain>.types.shared.ts`: сама сущность,
query-параметры списка, форма ответа.

```ts
export type <Domain>Public = { /* то, что уходит наружу */ }
export type Get<Domain>Query = { /* фильтры, limit, skip, lang? */ }
export type Response<Domain>List = { <domain>: <Domain>Public[]; count: number }
```

**Допиши экспорт руками** в `shared/types/index.ts`:

```ts
export * from './<domain>.types.shared'
```

Здесь легко ошибиться по аналогии: `shared/types/index.ts` — **обычный файл, никакой генератор
его не трогает**. Генератор типов (`pnpm run gen:types`, `shared/scripts/index.mjs`) собирает
только `shared/types/form/pages/index.ts`, и к доменным типам отношения не имеет. Запускать
его не нужно.

## Шаг 4 — Клиентский API

`client/src/modules/<domain>/<domain>.api.ts` — тонкий слой, без реактивности и без обработки
ошибок:

```ts
import { fetcher } from '@/shared/api'
import type { <Domain>Public, Get<Domain>Query, Response<Domain>List } from '@shared/types'

export const <domain>Api = {
  fetchList: (query: Get<Domain>Query = {}): Promise<Response<Domain>List> =>
    fetcher.get('/<domain>/public/list', { query }),

  fetchById: (id: string): Promise<<Domain>Public> =>
    fetcher.get(`/<domain>/public/item/${id}`),
}
```

Базовый префикс `/api` уже внутри `fetcher` — в путях его не пиши.

## Шаг 5 — Composables

Здесь живёт вся работа с кэшем. Один composable на экран.

**Список** — параметры принимай геттером, иначе фильтр не будет перезапрашивать:

```ts
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { <domain>Api } from '../<domain>.api'
import type { Get<Domain>Query } from '@shared/types'

export function use<Domain>(query: MaybeRefOrGetter<Get<Domain>Query> = {}) {
  const params = computed(() => toValue(query))

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['<domain>', params],
    queryFn: () => <domain>Api.fetchList(params.value),
  })

  return {
    <domain>: computed(() => data.value?.<domain> ?? []),
    count: computed(() => data.value?.count ?? 0),
    isLoading, error, refetch,
  }
}
```

**Одна сущность** — `enabled` против запроса с пустым id, `retry: false` против долбёжки в 404:

```ts
export function use<Domain>Item(id: MaybeRefOrGetter<string>) {
  const itemId = computed(() => toValue(id))

  const { data: item, isLoading, error, refetch } = useQuery({
    queryKey: ['<domain>-item', itemId],
    queryFn: () => <domain>Api.fetchById(itemId.value),
    enabled: computed(() => !!itemId.value),
    retry: false,
  })

  return { item, isLoading, error, refetch }
}
```

### `lang` в queryKey — осознанное решение, не копипаста

- **Контент, который переводят** (новости, страницы) — `lang` идёт и в запрос, и в ключ.
  Берётся из `useLocale()`. Смотри `modules/news/composables/useNews.ts`.
- **Пользовательский ввод** (анкеты, формы) — `lang` не нужен: переводить это некому.

Ошибка в эту сторону тихая: переключение языка просто не перерисует список, потому что ключ
кэша не изменился.

### Справочники

Подписи из справочников (`type: 'content'`) не хранятся в сущности — в ней лежит только `value`.
Тяни их `useOptionList('<list-id>')` и маппь на месте: тогда переименование в справочнике не
требует правки записей.

### Обвязка из `content` — необязательная по конструкции

Если у страницы есть редактируемые подписи (заголовок, описание, картинка, инфоблок), они
приезжают из коллекции `content` — той же, что у конструкторных страниц. Заводится сид
`server/src/seeds/data/pages/<domain>/<domain>.page.ts` и FormConfig к нему; как именно —
смотри `/create-constructor-page`, Шаги 2–4.

Но тянуть `usePageSections` прямо в компоненте страницы **нельзя**. Оберни его композаблом
своего модуля, который всегда отдаёт рабочие значения:

```ts
export function use<Domain>PageContent() {
  const { sections, isLoading } = usePageSections<PageData>('<domain>')
  const section = computed(() => sections.value?.find(s => s.id === '<domain>'))

  // Дефолты, а не undefined: сида может не быть — редактор удалил секцию,
  // переименовали id, не прогнали UPDATE_PAGES_DATA. Список новостей от
  // этого пропадать не должен
  return {
    title: computed(() => section.value?.data.title ?? ''),
    description: computed(() => section.value?.data.description ?? ''),
    isLoading,
  }
}
```

**Правило: обвязка не имеет права гасить контент.** Никаких `v-else-if="section"` вокруг
списка — иначе пропажа сида уносит с собой всю страницу, хотя данные на месте. Заголовок
пустой — просто не рисуй заголовок (`:without-title="!title"` у `SectionLayout`).

Так же и с загрузкой: два независимых запроса, и ждать обвязку, чтобы показать список, незачем.

## Шаг 6 — Компоненты и страницы

**Страница** обязана обработать четыре состояния, а не одно:

```vue
<SectionLayout id="<domain>" title-tag="h1" :without-title="!title">
  <template #title>{{ title }}</template>
  <template #content>
    <BaseLoader v-if="isLoading" size="lg" />
    <p v-else-if="error">{{ $t('common.loadError') }}</p>
    <p v-else-if="!items.length">{{ $t('common.emptyList') }}</p>
    <div v-else class="<domain>__list">
      <<Domain>Card v-for="item of items" :key="item.id" :<domain>="item" />
    </div>
  </template>
</SectionLayout>
```

Здесь `title` — из `use<Domain>PageContent()`, а `isLoading`/`error`/`items` — из `use<Domain>()`.
Если обвязки у страницы нет вовсе, заголовок берётся из локалей (`$t('<domain>.title')`), и
`without-title` не нужен.

Пустой список — **не** ошибка: фильтр, под который ничего не подошло, это нормальный исход.
Отсутствие обвязки — тоже не ошибка: страница просто рисуется без подписей.

- `SectionLayout` и всё из `client/src/shared/ui/` **авто-импортируется** — импорты не пиши
  (`BaseButton`, `BaseImg`, `BaseLink`, `BaseLoader`, `HoverBgCard`, …).
- `title-tag="h1"` — у заголовочной секции страницы, у остальных дефолтный `h2`.
- SCSS-переменные и миксины подключены глобально, `@use` не нужен: `$spacing-*`, `$color-*`,
  `$radius-*`, `$font-title`, `$transition-normal`, миксины `@include mobile / tablet / laptop`.
- Ссылки — через `BaseLink` (`:href`), HTML из quill — через `v-dompurify-html`, не `v-html`.
- Стили scoped, BEM с префиксом по имени домена.

## Шаг 7 — Роут

В `client/src/router/routes.ts`, в блок публичных роутов:

```ts
{
  path: '/<domain>',
  name: '<domain>',
  component: () => import('@/modules/<domain>/pages/<Domain>Page.vue'),
  meta: { guest: true, layout: 'default', title: 'router.<domain>' },
},
{
  path: '/<domain>/:id',
  name: '<domain>-item',
  component: () => import('@/modules/<domain>/pages/<Domain>ItemPage.vue'),
  meta: { guest: true, layout: 'default', title: 'router.<domain>' },
},
```

`guest: true` = публичная, гвард пропускает без проверок. Если человекочитаемого ключа у
сущности нет, `:id` — это `_id` строкой; такой случай стоит пометить комментарием,
иначе следующий читатель будет искать slug.

## Шаг 8 — Локали

`client/src/locales/ru.json` и `en.json`:

- `router.<domain>` — заголовок вкладки (обязательно, иначе в title попадёт сырой ключ);
- блок `<domain>` — подписи фильтров, тексты карточки, состояния;
- общие для сайта состояния (`common.loadError`, `common.emptyList`) — не дублируй, они уже есть.

Граница с обвязкой: **в локалях то, что редактор менять не должен** (подписи интерфейса,
сообщения об ошибках), **в `content` то, что он менять хочет** (заголовок страницы, описание,
картинка). Если обвязки нет, заголовок тоже живёт в локалях — и переезжает в `content` в тот
день, когда его понадобится править без разработчика.

## Шаг 9 — Проверить

### Докер трогать нельзя

Не запускай `docker`-команды — ни `up`/`build`/`restart`, ни на чтение (`ps`, `logs`, `exec`).
Они заблокированы в `.claude/settings.json` (`permissions.deny`) и всё равно не выполнятся.
Контейнеры поднимает и смотрит разработчик. По той же причине бессмысленны `curl` на
`localhost` — без поднятого стека отвечать там некому.

### Что проверяешь сам

Последовательно из корня репозитория:

```bash
cd client && pnpm run type-check     # vue-tsc --build
cd ../server && pnpm run typecheck   # tsc --noEmit
```

Серверный `typecheck` здесь важнее, чем в конструкторных страницах: контракт из
`shared/types` проверяется с обеих сторон, и расхождение между тем, что сервер шлёт, и тем, что
клиент ждёт, всплывает именно тут. `node build-seeds.mjs` (из `server/`) нужен, **только если
заводил обвязку** — сид и FormConfig; без неё сидов ты не трогал и прогонять нечего.

### Что просишь проверить разработчика

Назови конкретно, что открыть и что там должно быть:

1. **`GET /api/<domain>/public/list`** — приезжают только видимые записи, есть `count`, порядок
   правильный.
2. **`GET /api/<domain>/public/item/:id`** с id скрытой записи и с несуществующим id — **оба
   должны дать 404**, и ответы должны быть неотличимы.
3. **Страница `/<domain>`** — лоадер, список, и отдельно: фильтр, под который ничего не подошло
   (должен быть текст пустого списка, а не ошибка).
4. **Подстраница `/<domain>/:id`** — живая запись открывается, битый id даёт понятное сообщение,
   а не бесконечный лоадер.
5. **Переключение языка** — если содержимое переводится, список перерисовывается (если нет —
   проверь `lang` в queryKey, Шаг 5).
6. **Если заводил обвязку** — сними галку `isShow` у секции (или попроси временно убрать сид):
   **список обязан остаться на месте**, пропасть должен только заголовок. Если исчезла вся
   страница — обвязка держит контент, см. Шаг 5.

---

## Важно

- Следуй стилю и паттернам существующих файлов
- Имена типов и каталогов в PascalCase, id и пути — в kebab-case
- Внутри модуля импорты относительные, наружу — `@/`; типы — через `@shared/types/...`
- Видимость и фильтрация — на сервере; клиент не должен получать то, что не должен показывать
- `shared/types/index.ts` дописывается **руками**, `gen-page-types.mjs` здесь ни при чём
- Пустой список — нормальное состояние, а не ошибка
- Обвязка из `content` не имеет права гасить контент: нет сида — нет подписей, но список на
  месте. `usePageSections` не вызывай из компонента страницы, только через композабл модуля
- Пакетный менеджер — `pnpm`, не `npm` и не `npx`
- Никаких `docker`-команд: проверяешь только то, что работает без контейнеров (Шаг 9),
  остальное — словами разработчику
- Не вписывай в скилл изменяемые значения (порты, списки id, номера версий) — давай команду,
  которая их добывает
- Файлы двигай через `git mv`, чтобы история не рвалась
