---
name: create-section
description: Создать новую секцию на любой публичной странице (seed, форма, типы, компонент, подключение)
argument-hint: <page-id> <section-id> <описание структуры данных>
disable-model-invocation: true
user-invocable: true
---

# Создание новой секции на публичной странице

Аргументы: `$ARGUMENTS` — первый токен это id **страницы**, второй — id **секции** (оба
kebab-case), всё остальное — описание структуры данных секции.

Дальше `<page-id>` / `<Page>` = страница и она же в PascalCase (`home` → `Home`,
`register` → `Register`), `<id>` / `<Name>` = секция и она же в PascalCase.

**Разбор аргументов:**
- Передано два id — первый страница, второй секция.
- Передан один id — это `<section-id>`; **спроси, на какую страницу её добавить**, и не
  начинай, пока не ответят.
- Описание структуры пустое — спроси, из каких полей состоит секция, и не начинай, пока не
  получишь ответ. (Если структуру нужно снять со скриншота — это `/section-from-screenshot`.)

Если нужной страницы ещё **не существует** — это `/create-constructor-page`, а не этот скилл:
скажи об этом и остановись. (`/create-page` — другое: страница со своей коллекцией.)

### «Секция» значит две разные вещи — проверь, о какой речь

- **Секция конструкторной страницы** (коллекция `content`, `type: 'page'`) — её состав задан
  вёрсткой страницы, редактор правит только содержимое. Это сюда.
- **Блок страницы-конструктора** (коллекция `pages`, форма `type: 'form'`) — редактор сам
  решает, какие блоки и в каком порядке стоят на странице. Это `/create-block`.

Признак: если страница открывается по `/directions/...` или её состав набирают
в `/admin/pages` — речь о блоке, и этот скилл не подходит. Скажи об этом и остановись.

## Модель

Страница — это группа сидов с общим полем `page`. Каждый сид в группе = одна секция.
Компонент страницы тянет всю группу одним запросом `usePageSections('<page-id>')` и
раскладывает секции по id в шаблоне. Добавить секцию = добавить сид в группу + отрисовать её
в компоненте страницы.

`<section-id>` **глобально уникален** по всей коллекции `content`, а не внутри страницы: по
нему админка тянет форму (`GET /api/content/config/item/:id`). Перед выбором убедись, что id
свободен — спроси у сидов, они единственный источник истины:

```bash
grep -rhoE "^const id = '[^']+'|^    id: \"[^\"]+\"" server/src/seeds/data/pages/ \
  | grep -oE "'[^']+'|\"[^\"]+\"" | tr -d "'\"" | sort -u
```

Отступ в четыре пробела не случаен: на нём лежит `id` самой секции (рядом с `lang` и `page`).
Глубже, внутри `data`, лежит `data.id` — это DOM-якорь, в выдачу он попадать не должен, иначе
увидишь занятыми id вроде `home-baner`, которых как секций не существует.

## Пошаговый план

### Шаг 1 — Найти целевую страницу и её эталоны

Убедись, что страница существует, и посмотри, как устроены её секции:

```bash
grep -rn 'page: "<page-id>"' server/src/seeds/data/pages/   # сиды группы (лежат в pages/<page-id>/)
ls client/src/modules/public/pages/<Page>/components/section/  # компоненты секций
```

Существующие группы: `home` (главная), `news`, `login`, `register`, `""` (шапка и
подвал — не страница, туда секции не добавляют).

Прочитай перед началом:
- `server/src/seeds/data/pages/home/committee.page.ts` — эталон seed-данных (массив + вложенный объект)
- `server/src/seeds/data/forms/home/page-committee.form.ts` — эталон FormConfig (array + object + select-file)
- `server/src/seeds/seeds.types.ts` — типы `I18nPageData`, `I18nFormConfig`, `I18nFormField`
- `shared/types/form/pages/<page-id>.pageData.types.shared.ts` — типы секций этой страницы
- `client/src/modules/public/pages/<Page>/<Page>Page.vue` — сама страница
- `client/src/shared/ui/layouts/SectionLayout.vue` — обёртка секции (общая для всех страниц)
- соседние секции этой же страницы — главный ориентир по стилю

### Шаг 2 — Seed-данные секции
Создай `server/src/seeds/data/pages/<page-id>/<id>.page.ts` — сиды разложены по подпапкам
страниц, секция кладётся в папку своей страницы. Сиды **двуязычные**:

```ts
import type { I18nPageData } from '../../../seeds.types'

const id = '<id>'

export const data: I18nPageData = {
  ru: {
    id,
    lang: "ru",
    type: "page",
    page: "<page-id>",
    name: "Название секции",      // это видно в сайдбаре админки
    data: {
      title: "ЗАГОЛОВОК СЕКЦИИ",
      isShow: true,
      id: "<anchor>",
      // ...поля из описания пользователя, с осмысленными демо-значениями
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

- Обязательные поля в каждом языке: `id`, `lang`, `type: "page"`, `page`, `name`, `data`.
  Без `type` и `page` секция не попадёт в выдачу — она фильтруется по `{ page, lang, type: 'page' }`.
- Конвенция `data`: `title`, `isShow` (тумблер показа), `id` (DOM-якорь) — дальше поля секции.
- Внешний `id` (ключ сида) и `data.id` (якорь `<section id="...">`) — разные вещи.
  Конвенция якоря: на home — `home-<id>` (`home-baner`, `home-program`), на остальных
  страницах — просто `<id>`. У `committee` они совпали — не образец, а частный случай.
- Регистрировать файл нигде не нужно: `index.ts` в каталоге нет, загрузчик
  (`server/src/seeds/seeds.loader.ts`) обходит `data/pages` рекурсивно и берёт все файлы
  с суффиксом `.page.ts`. На документ в Mongo подпапка не влияет.

### Шаг 3 — FormConfig для админки
Создай `server/src/seeds/data/forms/<page-id>/page-<id>.form.ts` (формы разложены
по тем же папкам страниц):

```ts
import type { I18nFormConfig } from '../../../seeds.types'

const initionalValues = {
  title: "",
  isShow: true,
  id: "",
  // пустые значения по типам из data
}

export const page<Name>FormConfig: I18nFormConfig<typeof initionalValues> = {
  id: "<id>",
  type: "page",
  page: "<page-id>",
  name: { ru: "Название", en: "Name" },
  fields: [ /* ... */ ],
  initionalValues
}
```

- `id` конфига **обязан совпадать с `id` сида** (префикс `page-` есть только в имени
  файла). Админка тянет конфиг по id секции: `GET /api/content/config/item/:id`.
  (`page-login.form.ts` / `page-register.form.ts` со старым `id: "page-login"` — легаси, не копируй.)
- `page` обязателен и должен совпадать с `page` сида — по нему сайдбар админки группирует
  секции по страницам. Без него секция уедет в группу «Общее».
- `name`, `label`, `placeholder` — объекты `{ ru, en }`.
- Типы полей: `input`, `select`, `multi-select`, `checkbox`, `quill`, `array`, `object`, `file`, `select-file`.
  - вложенный массив → `type: "array"` + `arrayItem: [...]`
  - вложенный объект → `type: "object"` + `fieldsList: [...]`
  - картинка/файл → `type: "select-file"`, `options: {}`
  - тумблер показа → `type: "checkbox"`, `options: { value: true }`
  - форматируемый текст → `type: "quill"` (значение хранится как HTML-строка)
- `cols` (1–12) задаёт ширину поля в grid-раскладке. Типовая шапка: `title` cols 6, `id` cols 3,
  `isShow` cols 3. Внутри `arrayItem` тоже ставь `cols`, иначе каждое поле займёт всю строку.
- Формы пересинхронизируются при каждом старте сервера — флаг `UPDATE_PAGES_DATA` на них не влияет.

### Шаг 4 — Shared типы
В `shared/types/form/pages/<page-id>.pageData.types.shared.ts` (один файл на страницу, все её
секции внутри) добавь:

```ts
export type <Name>PageData = {
  title: string
  isShow: boolean
  id: string
  // ...поля из data
}

export type <Name>Data = PageData<<Name>PageData>
```

**Не редактируй `shared/types/form/pages/index.ts`** — он auto-generated
(`shared/scripts/gen-page-types.mjs`) и реэкспортирует модули как namespace целиком.
Новый тип внутри уже существующего файла страницы попадает в `<Page>.*` сам. Генератор
(`pnpm run gen:types`) нужен только при создании *нового* файла
`*.types.shared.ts` — то есть у этого скилла обычно не нужен.

### Шаг 5 — Vue-компонент
Создай `client/src/modules/public/pages/<Page>/components/section/<Page><Name>.vue`
(у `news` компоненты живут в `client/src/modules/news/components/`, страница — в
`modules/news/pages/`; повторяющиеся элементы внутри секции выноси в `components/cards/<Name>Card.vue`):

```vue
<script setup lang="ts">
import type { <Name>PageData } from '@shared/types/form/pages/<page-id>.pageData.types.shared'

defineProps<{ data: <Name>PageData }>()
</script>

<template>
  <SectionLayout :id="data.id" :without-title="!data.title">
    <template #title>{{ data.title }}</template>
    <template #header-content><!-- кнопки/ссылки справа от заголовка --></template>
    <template #content><!-- содержимое секции --></template>
  </SectionLayout>
</template>

<style lang="scss" scoped>
</style>
```

- `SectionLayout` даёт контейнер, заголовок и фон. Лежит в `client/src/shared/ui/layouts/`
  и **авто-импортируется** — импорт не пиши. Пропсы: `id` (якорь),
  `theme?: 'default' | 'primary'`, `withoutTitle?: boolean`, `titleTag?: 'h1' | 'h2'` (дефолт `h2`).
  Слоты: `title`, `header-content`, `content`, `header`, `background` / `background-content`.
- `titleTag` трогай, только если секция **открывает страницу** и её заголовок — главный
  заголовок документа: тогда `title-tag="h1"`. Во всех остальных случаях дефолтный `h2`.
- Компоненты из `client/src/shared/ui/` (`BaseButton`, `BaseIcon`, `BaseImg`, `BaseLink`,
  `BaseLoader`, `BaseLinkArrow`, `HoverBgCard`, `AvatarPerson`, …) **авто-импортируются**
  (unplugin-vue-components) — импорт не пиши.
- SCSS-переменные и миксины подключены глобально через `additionalData` — `@use` не нужен.
  Доступны `$spacing-*`, `$color-*`, `$radius-*`, `$font-title`, `$transition-normal`,
  `$col-width-*` и миксины `@include mobile / mobile-only / tablet / laptop / desktop` (все — `max-width`).
- Ссылки — через `BaseLink` (`:href`): сам решает, RouterLink это, внешняя ссылка или якорь
  с плавной прокруткой.
- HTML из quill выводи через `v-dompurify-html`, а не `v-html`.
- Стили scoped, BEM с префиксом по имени секции (`<name>__element`).

### Шаг 6 — Статические тексты в локали
Тексты, которых нет в `data` и которые не редактируются в админке, добавь в
`client/src/locales/ru.json` и `client/src/locales/en.json`:
- специфичные для страницы — в блок `<page-id>`, используй как `$t('<page-id>.<key>')`
- общие для всего сайта (`goToSite`, `sectionTitle`) — в `common`

В общих компонентах `shared/ui` захардкоженный русский текст не оставляй — только `$t('common.*')`.

### Шаг 7 — Подключить в компонент страницы
В `client/src/modules/public/pages/<Page>/<Page>Page.vue`:
- Импорт: `import <Page><Name> from './components/section/<Page><Name>.vue'`
- Computed:
  ```ts
  const <name> = computed(() => sections.value?.find(s => s.id === '<id>') as <Page>.<Name>Data | undefined)
  ```
  (namespace `<Page>` приходит из `import type { <Page> } from '@shared/types/form/pages'`)
- В шаблон: `<<Page><Name> v-if="<name> && <name>.data.isShow" :data="<name>.data" />`

Порядок секций задаётся порядком в шаблоне — из БД они приходят неотсортированными.
Спроси или предложи, между какими существующими секциями поставить новую.

### Шаг 8 — Применить и проверить
Новая секция вставится в Mongo при старте сервера автоматически. Чтобы обновились уже
существующие записи, нужен `UPDATE_PAGES_DATA=true` в `.env`. Проект живёт только в докере;
dev-сервер под nodemon/vite сам перезапускается на новые файлы.

**Докер трогать нельзя.** Не запускай `docker`-команды — ни `up`/`build`/`restart`, ни на
чтение (`ps`, `logs`, `exec`). Они заблокированы в `.claude/settings.json` (`permissions.deny`)
и всё равно не выполнятся. Контейнеры поднимает и смотрит разработчик. По той же причине
бессмысленны `curl` на `localhost` — без поднятого стека отвечать там некому.

**Что проверяешь сам** — последовательно из корня репозитория:

```bash
cd client && pnpm run type-check     # vue-tsc --build
cd ../server && pnpm run typecheck   # tsc --noEmit
node build-seeds.mjs                 # сиды и формы собираются (из server/)
```

`build-seeds.mjs` обязателен: `type-check` клиента не видит серверные сиды, и опечатка в новом
`*.page.ts` или `*.form.ts` всплывёт только здесь.

**Что просишь проверить разработчика** — назови конкретно, что открыть и что там должно быть:

1. **Логи сервера при старте** — `[seeds] Form configs: N synced`, `Content: N inserted`. Если
   новой записи нет, скорее всего в сиде забыт `type: "page"` или `page: "<page-id>"`.
2. **`GET /api/content/data/page/<page-id>?lang=ru`** — новая секция приехала рядом с
   остальными, у неё на месте `id`, `name`, `data`.
3. **`/admin/pages-data`** — форма секции появилась в группе своей страницы (а не в «Общем» —
   тогда в FormConfig забыт `page`), поля в нужной раскладке по `cols`.
4. **Сама страница** — секция встала на нужное место в порядке, `isShow: false` её прячет,
   якорь `#<data.id>` ведёт куда надо.

Порты наружу у каждого свои — они в `.env` (`SERVER_PORT`, `CLIENT_PORT`). Не фиксируй их
здесь и не подставляй в команды по памяти.

## Важно
- Следуй стилю и паттернам соседних секций той же страницы
- Имена типов и каталогов в PascalCase, id — в kebab-case
- Типы импортируй через `@shared/types/...`, клиентские пути — через `@/...`
- Структура `data` в `ru` и `en` идентична, различаются только тексты
- `<section-id>` уникален по всей базе — проверь перед выбором
- Seed-файл (Шаг 2) — единственный источник истины для формы, типов и компонента
- `shared/types/form/pages/index.ts` руками не правь — он auto-generated. Секция дописывается
  в существующий файл страницы, поэтому `pnpm run gen:types` здесь обычно не нужен (Шаг 4)
- Пакетный менеджер — `pnpm`, не `npm` и не `npx`
- Никаких `docker`-команд: проверяешь только то, что работает без контейнеров (Шаг 8),
  остальное — словами разработчику
- Не вписывай в скилл изменяемые значения (порты, списки занятых id, номера версий) —
  давай команду, которая их добывает
