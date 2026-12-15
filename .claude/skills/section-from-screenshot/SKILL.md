---
name: section-from-screenshot
description: Создать секцию целиком из скриншота — seed, форма, типы, Vue-компонент, подключение в HomePage
argument-hint: <section-id>
disable-model-invocation: true
user-invocable: true
---

# Создание полной секции из скриншота

Создай полную секцию `$ARGUMENTS` для HomePage на основе приложенного скриншота.

Пользователь ДОЛЖЕН приложить скриншот секции к сообщению.

Дальше `<id>` = `$ARGUMENTS` (kebab-case), `<Name>` = то же в PascalCase.

---

## Фаза 1 — Seed-данные из скриншота

### Шаг 1.1 — Изучить существующие seed-файлы
Прочитай для понимания формата:
- `server/src/seeds/data/pages/home/committee.page.ts` — эталон (массив объектов, вложенный объект)
- `server/src/seeds/data/pages/home/program.page.ts`
- `server/src/seeds/data/pages/home/baner.page.ts`

**Важно:** seed-данные двуязычные. Файл экспортирует `I18nPageData` — объект с ключами `ru` и `en`,
в каждом полный `PageData`. Оба языка обязательны.

### Шаг 1.2 — Извлечь данные из скриншота
Внимательно рассмотри приложенный скриншот и извлеки:
- Все тексты (заголовки, описания, подписи)
- Кнопки (текст, предполагаемый URL, цвет)
- Ссылки
- Структуру и вложенность элементов
- Что должно редактироваться в админке (это идёт в `data`), а что статично (это идёт в i18n-локали, см. Шаг 2.5)

### Шаг 1.3 — Создать seed-файл
Создай `server/src/seeds/data/pages/home/<id>.page.ts` по шаблону — сиды разложены
по подпапкам страниц, секции главной лежат в `home/`:

```ts
import type { I18nPageData } from '../../../seeds.types'

export const data: I18nPageData = {
  ru: {
    id: "<id>",
    lang: "ru",
    type: "page",
    page: "home",
    name: "Название секции",
    data: {
      title: "ЗАГОЛОВОК СЕКЦИИ",
      isShow: true,
      id: "home-<id>",
      // ...остальные поля со скриншота
    }
  },
  en: {
    id: "<id>",
    lang: "en",
    type: "page",
    page: "home",
    name: "Section name",
    data: { /* та же структура, английские тексты */ }
  }
}
```

Обязательные поля в каждом языке: `id`, `lang`, `type: "page"`, `page: "home"`, `name`, `data`.
Конвенция для `data` у всех секций home: `title` (заголовок), `isShow` (тумблер показа), `id` (якорь секции).

Внешний `id` (ключ сида, по нему ищется секция и подтягивается форма) и `data.id` (DOM-якорь
для `<section id="...">`) — **разные вещи**. Конвенция якоря: `home-<id>` (`home-baner`,
`home-program`); у `committee` якорь совпал с ключом — это исключение, не образец.

### Шаг 1.4 — Регистрация не нужна
`server/src/seeds/data/pages/index.ts` **не существует и не нужен**. Загрузчик
(`server/src/seeds/seeds.loader.ts`) сам сканирует каталог вместе с подпапками и берёт все
файлы с суффиксом `.page.ts`, подхватывая `default` или первый экспорт модуля. Условия, чтобы
файл не был пропущен с warning: суффикс имени `.page.ts` + в `ru` есть `id`, `type` и объект
`data`. Ещё загрузчик предупредит, если такой `id` уже занят другим сидом.

---

## Фаза 2 — Создание секции (форма, типы, компонент)

Структура `data` из seed-файла Фазы 1 — единственный источник истины для формы, типов и компонента.

### Шаг 2.1 — Изучить примеры
- `server/src/seeds/data/forms/home/page-committee.form.ts` — эталон I18nFormConfig (array + object + select-file)
- `server/src/seeds/seeds.types.ts` — типы `I18nFormConfig`, `I18nFormField`, `I18nPageData`
- `shared/types/form/pages/home.pageData.types.shared.ts` — существующие типы секций home
- `client/src/modules/public/pages/Home/HomePage.vue` — главная страница
- `client/src/shared/ui/layouts/SectionLayout.vue` — обёртка секции (общая для всех страниц)
- `client/src/modules/public/pages/Home/components/section/` — существующие компоненты секций

### Шаг 2.2 — FormConfig для админки
Создай `server/src/seeds/data/forms/home/page-<id>.form.ts`:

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
  page: "home",
  name: { ru: "Название", en: "Name" },
  fields: [ /* ... */ ],
  initionalValues
}
```

- `id` конфига **обязан совпадать с `id` seed-страницы** (в имени файла префикс `page-` есть, в `id` — нет).
  Админка тянет конфиг по id страницы: `GET /api/content/config/item/:id`.
  (`page-login.form.ts` / `page-register.form.ts` со старым `id: "page-login"` — легаси, не копируй их.)
- `page: "home"` обязателен — по нему сайдбар админки группирует секции по страницам.
- `label` и `placeholder` — объекты `{ ru, en }`; `name` — тоже.
- Типы полей: `input`, `select`, `multi-select`, `checkbox`, `quill`, `array`, `object`, `file`, `select-file`.
  - вложенный массив → `type: "array"` + `arrayItem: [...]`
  - вложенный объект → `type: "object"` + `fieldsList: [...]`
  - картинка/файл → `type: "select-file"`, `options: {}`
  - тумблер показа → `type: "checkbox"`, `options: { value: true }`
- `cols` (1–12) задаёт ширину поля в grid-раскладке. Типовая шапка: `title` cols 6, `id` cols 3, `isShow` cols 3.
- Формы синхронизируются при каждом старте сервера — флаг `UPDATE_PAGES_DATA` на них не влияет.

### Шаг 2.3 — Shared типы
В `shared/types/form/pages/home.pageData.types.shared.ts` добавь:

```ts
export type <Name>PageData = {
  title: string
  isShow: boolean
  id: string
  // ...поля из data
}

export type <Name>Data = PageData<<Name>PageData>
```

**Не редактируй `shared/types/form/pages/index.ts`** — файл auto-generated
(`shared/scripts/gen-page-types.mjs`) и реэкспортирует модули как namespace целиком.
Новый тип внутри уже существующего `home.pageData.types.shared.ts` попадает в `Home.*` сам.
Скрипт (`node shared/scripts/gen-page-types.mjs`) нужен только при создании *нового* файла `*.types.shared.ts`.

### Шаг 2.4 — Vue-компонент
Создай `client/src/modules/public/pages/Home/components/section/Home<Name>.vue`:

```vue
<script setup lang="ts">
import type { <Name>PageData } from '@shared/types/form/pages/home.pageData.types.shared'

defineProps<{ data: <Name>PageData }>()
</script>

<template>
  <SectionLayout :id="data.id">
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
  `theme?: 'default' | 'primary'`, `withoutTitle?: boolean`, `titleTag?: 'h1' | 'h2'` (дефолт
  `h2`; на home так и оставляй). Слоты: `title`, `header-content`, `content`, `header`,
  `background` / `background-content`.
- Компоненты из `client/src/shared/ui/` (`BaseButton`, `BaseIcon`, `BaseImg`, `BaseLoader`,
  `BaseLinkArrow`, `AvatarPerson`, …) **авто-импортируются** (unplugin-vue-components) — импорт не пиши.
- SCSS-переменные и миксины подключены глобально через `additionalData` — `@use` не нужен.
  Доступны `$spacing-*`, `$color-*`, `$radius-*`, `$font-title`, `$transition-normal`,
  `$col-width-*` и миксины `@include mobile / laptop / tablet / desktop`.
- HTML из админки (quill) выводи через `v-dompurify-html`, а не `v-html`.
- Стили scoped, BEM с префиксом по имени секции (`<name>__element`).

### Шаг 2.5 — Статические тексты в локали
Тексты, которых нет в `data` и которые не редактируются в админке, добавь в
`client/src/locales/ru.json` и `client/src/locales/en.json` в блок `home` и используй как `$t('home.<key>')`.

### Шаг 2.6 — Подключить в HomePage
В `client/src/modules/public/pages/Home/HomePage.vue`:
- Импорт: `import Home<Name> from './components/section/Home<Name>.vue'`
- Computed:
  ```ts
  const <name> = computed(() => sections.value?.find(s => s.id === '<id>') as Home.<Name>Data | undefined)
  ```
- В шаблон: `<Home<Name> v-if="<name> && <name>.data.isShow" :data="<name>.data" />`

---

## Фаза 3 — Применить сиды

Новая секция вставится в БД автоматически при старте сервера. Чтобы обновились уже
существующие записи, нужен `UPDATE_PAGES_DATA=true` в `.env` и перезапуск (`docker compose up`).
Проект запускается только в докере, и **докер — зона разработчика**: сам эту команду не
запускай (она заблокирована в `.claude/settings.json`), а скажи разработчику, что нужно сделать.

---

## Важно
- Следуй стилю и паттернам существующих файлов
- Имена типов в PascalCase, ID секций в kebab-case
- Типы импортируй через `@shared/types/...`, клиентские пути — через `@/...`
- Сохраняй тексты со скриншота как есть в `ru`; для `en` дай осмысленный перевод
- Для массивов однотипных элементов (карточки, участники, кнопки) — массив объектов
- Кнопка/ссылка без явного URL → `"#"` как заглушка
- `id` seed-страницы и `id` в FormConfig обязаны совпадать; `data.id` — отдельный DOM-якорь (`home-<id>`)
- Seed-файл (Фаза 1) — единственный источник истины для типов, формы и компонента (Фаза 2)
