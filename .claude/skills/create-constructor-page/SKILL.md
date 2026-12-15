---
name: create-constructor-page
description: Создать новую контентную страницу сайта (содержимое из сидов, редактируется в админке) — роут, группа сидов, форма в админке, типы, компоненты
argument-hint: <page-id> <описание секций и их полей>
disable-model-invocation: true
user-invocable: true
---

# Создание новой публичной страницы

Аргументы: `$ARGUMENTS` — первый токен это id страницы (kebab-case), всё остальное — описание
секций и их полей.

Дальше `<page-id>` = первый токен, `<Page>` = он же в PascalCase.

Это про **новую контентную страницу со своим роутом**: всё её содержимое лежит в сидах и
редактируется в админке — как `home` или `register`.

Когда этот скилл **не** подходит:

- нужна ещё одна секция на уже существующей странице →
  `/create-section <page-id> <section-id> <описание>`;
- у страницы есть **своя коллекция**, а из сидов приезжает в лучшем случае обвязка
  (новости и другие редакторские коллекции) → `/create-page`.

### Как отличить, и почему не по наличию сида

«Есть сид → сюда» — неверный признак: у доменной страницы сид тоже бывает, ей из `content`
приезжают заголовок, описание, картинка. Доля таких полей со временем растёт, и признак,
привязанный к ней, начнёт врать.

Видов страниц три, и различают их два вопроса подряд:

```
Состав и порядок секций задаёт редактор в /admin/pages?
├─ да  → билдерная (коллекция pages). Страницу создаёт редактор, кода не нужно.
│        Разработчик делает не страницу, а блок → /create-block
└─ нет → убери сид, что останется?
         ├─ пусто, показывать нечего          → КОНСТРУКТОРНАЯ → этот скилл
         └─ список и карточки работают,        → доменная → /create-page
            пропали только подписи
```

`home` без сида — пустое место, он и есть свой контент. `news` без сида — живой список
новостей без заголовка. Вопрос не в том, сколько полей из CMS, а в том, **что владеет страницей**.

Разница между этим скиллом и билдером — **кто решает состав**. Здесь секции и их порядок
прибиты в шаблоне страницы разработчиком; в билдере их набирает редактор, и вёрстка о составе
не знает.

Если страница доменная и обвязку надо добавить к ней — секцию к уже существующей группе делает
`/create-section`, а размещать её компоненты нужно в модуле домена, а не в `public/pages`.

**Эталон — страница `home`.** Она сделана ровно по этому плану, все файлы на месте:
читай их, а не выдумывай структуру заново.

---

## Модель данных

Страница — это **группа сидов с общим полем `page`**. Каждый сид в группе = одна секция страницы.
Компонент страницы тянет всю группу одним запросом и раскладывает секции по id в шаблоне:

```ts
const { sections, isLoading } = usePageSections<PageData>('<page-id>')
const hero = computed(() => sections.value?.find(s => s.id === '<section-id>') as <Page>.<Name>Data | undefined)
```

Сервер отдаёт группу по `GET /api/content/data/page/:page?lang=ru`, фильтр — `{ page, lang, type: 'page' }`.

### Три разных id — не путать

| что | где | пример | назначение |
|---|---|---|---|
| `<page-id>` | `page: "home"` в сиде | `home` | группа страницы, путь роута, URL API, ключ группы в сайдбаре админки |
| `<section-id>` | `id:` сида и `id:` формы | `program` | ключ секции, **глобально уникален** по всей коллекции `content` |
| `data.id` | внутри `data` | `home-program` | DOM-якорь `<section id="...">` для ссылок вида `#home-program` |

`<section-id>` уникален по всей базе, а не внутри страницы: админка тянет форму по нему
(`GET /api/content/config/item/:id`). **Перед выбором проверь, что такого id ещё нет.**

Списка занятых id здесь намеренно нет — любой такой список устаревает молча и начинает врать.
Спрашивай у сидов, они единственный источник истины:

```bash
grep -rhoE "^const id = '[^']+'|^    id: \"[^\"]+\"" server/src/seeds/data/pages/ \
  | grep -oE "'[^']+'|\"[^\"]+\"" | tr -d "'\"" | sort -u
```

Отступ в четыре пробела в шаблоне не случаен: на нём лежит `id` самой секции (рядом с `lang`
и `page`). Глубже, внутри `data`, лежит `data.id` — это DOM-якорь, в выдачу он попадать не
должен, иначе увидишь занятыми id вроде `home-baner`, которых как секций не существует.

У страницы из одной секции `<page-id>` и `<section-id>` обычно совпадают, а якорь может быть
свой — это нормально.

---

## Шаг 0 — Изучить эталон

Прочитай перед началом:
- `server/src/seeds/data/pages/home/program.page.ts` — сид секции новой страницы
- `server/src/seeds/data/forms/home/page-program.form.ts` — FormConfig с `page`
- `shared/types/form/pages/home.pageData.types.shared.ts` — типы страницы
- `client/src/modules/public/pages/Home/` — страница и компоненты секций
- `client/src/shared/ui/layouts/SectionLayout.vue` — обёртка секции (общая для всех страниц)
- `server/src/seeds/seeds.types.ts` — `I18nPageData`, `I18nFormConfig`, `I18nFormField`

## Шаг 1 — Договориться о составе

Если из аргументов не ясно, из каких секций состоит страница и какие у каждой поля —
**спроси и не начинай, пока не ответят**. Задавай по одному вопросу за раз.

Что стоит уточнить, если не задано: список секций; поля каждой секции; нужен ли странице
пункт в шапке/подвале; будет ли контент переиспользоваться на другой странице.

---

## Шаг 2 — Сиды секций

Сиды разложены по подпапкам страниц: новая страница — новая папка
`server/src/seeds/data/pages/<page-id>/`. На каждую секцию — свой файл
`server/src/seeds/data/pages/<page-id>/<section-id>.page.ts`:

```ts
import type { I18nPageData } from '../../../seeds.types'

const id = '<section-id>'

export const data: I18nPageData = {
  ru: {
    id,
    lang: "ru",
    type: "page",
    page: "<page-id>",
    name: "Название секции",   // это видно в сайдбаре админки
    data: {
      title: "ЗАГОЛОВОК",
      isShow: true,
      id: "<section-id>",       // DOM-якорь
      // ...поля секции с осмысленными демо-значениями
    }
  },
  en: {
    id,
    lang: "en",
    type: "page",
    page: "<page-id>",
    name: "Section name",
    data: { /* та же структура, английские тексты */ }
  }
}
```

- Обязательны в каждом языке: `id`, `lang`, `type: "page"`, `page`, `name`, `data`.
  Без `type` и `page` секция не попадёт в выдачу страницы.
- Конвенция `data`: `title`, `isShow` (тумблер показа), `id` (якорь) — дальше поля секции.
- Регистрировать файл нигде не нужно: `index.ts` в каталоге нет, `seeds.loader.ts` сам обходит
  `data/pages` рекурсивно и берёт все файлы с суффиксом `.page.ts`. Подпапка — только способ
  разложить файлы, на документ в Mongo она не влияет.
- Структура `data` в `ru` и `en` идентична, различаются только тексты.

## Шаг 3 — FormConfig для админки

На каждую секцию — `server/src/seeds/data/forms/<page-id>/page-<section-id>.form.ts`
(формы разложены по тем же папкам страниц, что и сиды):

```ts
import type { I18nFormConfig } from '../../../seeds.types'

const initionalValues = {
  title: "",
  isShow: true,
  id: "",
  // пустые значения по типам из data
}

export const page<Name>FormConfig: I18nFormConfig<typeof initionalValues> = {
  id: "<section-id>",
  type: "page",
  page: "<page-id>",
  name: { ru: "Название", en: "Name" },
  fields: [ /* ... */ ],
  initionalValues
}
```

- `id` конфига **обязан совпадать с `id` сида** (префикс `page-` есть только в имени файла).
- **`page` обязателен** — по нему сайдбар `/admin/pages-data` группирует секции. Без него
  секция уедет в группу «Общее». Значение то же, что в сиде.
- `name`, `label`, `placeholder` — объекты `{ ru, en }`.
- Типы полей: `input`, `select`, `multi-select`, `checkbox`, `quill`, `array`, `object`, `file`, `select-file`.
  - вложенный массив → `type: "array"` + `arrayItem: [...]`
  - вложенный объект → `type: "object"` + `fieldsList: [...]`
  - картинка/файл → `type: "select-file"`, `options: {}`
  - тумблер показа → `type: "checkbox"`, `options: { value: true }`
  - форматируемый текст → `type: "quill"` (хранится как HTML-строка)
- `cols` (1–12) — ширина поля в grid-раскладке. Типовая шапка: `title` cols 6, `id` cols 3,
  `isShow` cols 3. Внутри `arrayItem` тоже ставь `cols`, иначе каждое поле займёт всю строку.
- Формы пересинхронизируются при **каждом** старте сервера — `UPDATE_PAGES_DATA` на них не влияет.
- Никакой регистрации страницы в админке не требуется: список тянется как
  `GET /api/content/config/list?type=page`, новая группа появляется сама.

## Шаг 4 — Shared типы

Новый файл `shared/types/form/pages/<page-id>.pageData.types.shared.ts` (один файл на страницу,
все её секции внутри):

```ts
import type { PageData } from '../form.types.shared'

export type <Name>Item = {
  // элемент массива, если он есть
}

export type <Name>PageData = {
  title: string
  isShow: boolean
  id: string
  // ...поля из data
}

export type <Name>Data = PageData<<Name>PageData>
```

Затем **обязательно** прогони генератор барреля — новый файл сам в `index.ts` не попадёт:

```bash
pnpm run gen:types
```

Имя namespace = часть имени файла до первой точки в PascalCase
(`news.pageData.types.shared.ts` → `News`). `shared/types/form/pages/index.ts`
руками **не редактируй** — он auto-generated.

## Шаг 5 — Vue-компоненты

Структура повторяет Home:

```
client/src/modules/public/pages/<Page>/
├── <Page>Page.vue
└── components/
    ├── section/<Page><Name>.vue
    └── cards/<Name>Card.vue      # если в секции повторяющиеся элементы
```

`public/pages/` — это страницы **без своей коллекции и с составом секций, заданным вёрсткой**,
то есть ровно те, что делает этот скилл (Home). Два соседних случая живут не здесь:

- есть доменный модуль `modules/<domain>/` → компоненты страницы лежат в нём
  (`modules/<domain>/pages/`), смотри `modules/news/`;
- состав секций набирает редактор → это конструктор, `modules/page-builder/`, и страницу
  там создаёт не разработчик, а редактор.

**Страница** — тонкая, только загрузка и раскладка секций:

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { usePageSections } from '@/shared/composables/content/usePageSections'
import type { <Page> } from '@shared/types/form/pages'
import type { PageData } from '@shared/types/form'
import <Page><Name> from './components/section/<Page><Name>.vue'

const { sections, isLoading } = usePageSections<PageData>('<page-id>')

const <name> = computed(() => {
  return sections.value?.find(s => s.id === '<section-id>') as <Page>.<Name>Data | undefined
})
</script>

<template>
  <BaseLoader v-if="isLoading" size="lg" />
  <template v-else>
    <<Page><Name> v-if="<name> && <name>.data.isShow" :data="<name>.data" />
  </template>
</template>
```

Порядок секций на странице задаётся порядком в шаблоне — из БД они приходят неотсортированными.

**Секция**:

```vue
<script setup lang="ts">
import type { <Name>PageData } from '@shared/types/form/pages/<page-id>.pageData.types.shared'

defineProps<{ data: <Name>PageData }>()
</script>

<template>
<SectionLayout :id="data.id" :without-title="!data.title" title-tag="h1">
  <template #title>{{ data.title }}</template>
  <template #header-content><!-- кнопки/ссылки справа от заголовка --></template>
  <template #content><!-- содержимое --></template>
</SectionLayout>
</template>

<style lang="scss" scoped>
</style>
```

- `SectionLayout` лежит в `client/src/shared/ui/layouts/` и **авто-импортируется** — импорт не пиши.
  Пропсы: `id` (якорь), `theme?: 'default' | 'primary'`, `withoutTitle?: boolean`,
  `titleTag?: 'h1' | 'h2'` (дефолт `h2`). Слоты: `title`, `header-content`, `content`,
  `header`, `background` / `background-content`.
- **`title-tag="h1"` ставь у первой (заголовочной) секции страницы** — она открывает документ.
  У остальных секций оставляй дефолтный `h2`.
- Всё из `client/src/shared/ui/` авто-импортируется (`BaseButton`, `BaseImg`, `BaseLink`,
  `BaseLoader`, `HoverBgCard`, …) — импорты не нужны.
- SCSS-переменные и миксины подключены глобально (`additionalData`), `@use` не нужен:
  `$spacing-*`, `$color-*`, `$radius-*`, `$font-title`, `$transition-normal`, `$col-width-*`,
  миксины `@include mobile / mobile-only / tablet / laptop / desktop` (все — `max-width`).
- HTML из quill выводи через `v-dompurify-html`, не `v-html`.
- Стили scoped, BEM с префиксом по имени секции.
- Ссылки — через `BaseLink` (`:href`): сам решает, что это — RouterLink, внешняя ссылка или
  якорь с плавной прокруткой.
- Кликабельная карточка с ховер-оверлеем — `HoverBgCard` (`:href`). Оверлей полупрозрачный при
  `opacity: 0`, но кликабельный, поэтому растяни ссылку на всю карточку — на тач-устройствах
  ховера нет; смотри `modules/page-builder/section/person-list/components/PersonCard.vue`.

## Шаг 6 — Роут

В `client/src/router/routes.ts`, в блок публичных роутов:

```ts
{
  path: '/<page-id>',
  name: '<page-id>',
  component: () => import('@/modules/public/pages/<Page>/<Page>Page.vue'),
  meta: { guest: true, layout: 'default', title: 'router.<page-id>' },
},
```

`guest: true` = страница публичная, гвард её пропускает без проверок. `meta.title` уходит только
в `document.title`, видимого заголовка не рисует — за него отвечает `SectionLayout`.

## Шаг 7 — Навигация

Пункты меню лежат в сидах, а не в коде:
- `server/src/seeds/data/pages/header.page.ts` — `data.sections[]`
- `server/src/seeds/data/pages/footer.page.ts` — `data.nav.links[]`

Добавь `{ link: "/<page-id>", title: "..." }` в оба языка. Если пункт уже есть заглушкой на
`/login` — просто поправь `link`.

## Шаг 8 — Локали

`client/src/locales/ru.json` и `en.json`:
- `router.<page-id>` — заголовок вкладки браузера (обязательно, иначе в title попадёт сырой ключ)
- `admin.pagesData.groups.<page-id>` — подпись группы в сайдбаре админки; без неё вместо
  названия будет показан сырой slug
- статические тексты страницы, которых нет в `data` и которые не редактируются в админке.
  Общие для всего сайта (`goToSite`, `sectionTitle`) — в `common`, специфичные для страницы —
  в свой блок `<page-id>`. **В общих компонентах `shared/ui` не оставляй захардкоженный
  русский текст** — только `$t('common.*')`.

---

## Шаг 9 — Применить и проверить

Новая страница вставится в Mongo при старте сервера сама. Изменения **уже существующих** записей
(шапка, подвал) применяются только при `UPDATE_PAGES_DATA=true` в `.env`. Проект живёт только
в докере; dev-сервер под nodemon/vite сам перезапускается на новые файлы.

### Докер трогать нельзя

Не запускай `docker`-команды — ни `up`/`build`/`restart`, ни на чтение (`ps`, `logs`, `exec`).
Они заблокированы в `.claude/settings.json` (`permissions.deny`) и всё равно не выполнятся.
Контейнеры поднимает и смотрит разработчик. По той же причине бессмысленны `curl` на
`localhost` — без поднятого стека отвечать там некому.

### Что проверяешь сам

Это работает без контейнеров и ловит почти все ошибки из Шагов 2–6. Команды идут
последовательно из корня репозитория:

```bash
cd client && pnpm run type-check     # vue-tsc --build
cd ../server && pnpm run typecheck   # tsc --noEmit
node build-seeds.mjs                 # сиды и формы собираются (из server/)
```

`build-seeds.mjs` обязателен: `type-check` клиента не видит серверные сиды, и опечатка в новом
`*.page.ts` или `*.form.ts` всплывёт только здесь.

### Что просишь проверить разработчика

Сам сходить не сможешь, поэтому не пиши «проверьте, что всё работает» — назови конкретно,
что открыть и что там должно быть:

1. **Логи сервера при старте** — строки `[seeds] Form configs: N synced` и `Content: N inserted`.
   Если новых записей нет, скорее всего в сиде забыт `type: "page"` или `page: "<page-id>"`.
2. **`GET /api/content/data/page/<page-id>?lang=ru`** — приехали все секции страницы, у каждой
   на месте `id`, `name`, `data`.
3. **`/admin/pages-data`** — в сайдбаре появилась группа `<page-id>` с человеческим названием,
   а не сырым slug (за название отвечает ключ `admin.pagesData.groups.<page-id>` из Шага 8),
   внутри — форма со всеми полями и в нужной раскладке по `cols`.
4. **Сама страница `/<page-id>`** — секции в правильном порядке, `isShow: false` прячет блок,
   ссылки-якоря ведут куда надо.

Порты наружу у каждого свои — они в `.env` (`SERVER_PORT`, `CLIENT_PORT`). Не фиксируй их
здесь и не подставляй в команды по памяти.

---

## Важно

- Следуй стилю и паттернам существующих файлов
- Имена типов и каталогов в PascalCase, id — в kebab-case
- Типы импортируй через `@shared/types/...`, клиентские пути — через `@/...`
- Сид (Шаг 2) — единственный источник истины для формы, типов и компонента
- `<section-id>` уникален по всей базе — проверь перед выбором
- `page` в FormConfig не забывай: без него группировка в админке разъедется
- Новый файл `*.types.shared.ts` требует прогона `gen-page-types.mjs`
- Файлы двигай через `git mv`, чтобы история не рвалась
- Пакетный менеджер — `pnpm`, не `npm` и не `npx`
- Никаких `docker`-команд: проверяешь только то, что работает без контейнеров (Шаг 9),
  остальное — словами разработчику
- Не вписывай в скилл изменяемые значения (порты, списки занятых id, номера версий) —
  давай команду, которая их добывает
