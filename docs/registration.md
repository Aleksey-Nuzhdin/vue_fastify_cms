# Регистрация

Страница `/register`, форма `register` в `formConfigs`, ручка `POST /api/auth/registration`.

Состояние: **готово.** Анкета участника приведена к макету (восемь полей +
пароль), типы, серверный контракт, валидация и нормализация под неё переписаны.
Трёхшаговый визард от демо-версии убран: страница собрана как на макете — одна
форма в две колонки, справа — место под обложку (в ядре пустое). Что осталось за
кадром — раздел 5.

---

## 1. Что уже сделано

Поля пользователя переехали с демо-набора (`name`, `plan`, `interests`,
`company`, `bio`) на анкету из макета. Одной пачкой, во всех слоях:

| было | стало |
|---|---|
| `name` одной строкой | `lastName` + `firstName` + `middleName` |
| `company` | `organization` |
| — | `website` |
| `plan`, `interests`, `bio` | удалены |

Хранимого поля с полным ФИО **нет**. Где имя нужно целиком — склеивается на
месте: `fullName()` в [users.service.ts](../server/src/modules/users/users.service.ts),
`$concat` в `$lookup` [reports.repository.ts](../server/src/modules/reports/reports.repository.ts),
`computed` в [AdminUserCard.vue](../client/src/modules/admin/users/components/AdminUserCard.vue).
Из JWT-payload `name` тоже убран — потребители читают оттуда только `_id` и `roles`.

Обязательные поля (звёздочки из макета): **фамилия, имя, телефон, email, город**.
Проверяются в двух местах — клиентскими валидаторами в `Registration.vue` и
на сервере в `registration()`. Правила одни и те же (формат email, пароль 8–64
из `[!-~]`, телефон от 11 цифр): клиент рисует ошибку под полем, сервер
закрывает запрос мимо формы. Константы и регулярки — в
[user.normalize.ts](../server/src/common/utils/user.normalize.ts).

Там же нормализация, общая для регистрации, профиля и админки: телефон режется
до цифр (`normalizePhone`), сайту дописывается `https://` (`normalizeWebsite`),
у текстовых полей снимаются пробелы по краям. Раньше это делал только клиент при
регистрации — и один и тот же телефон ложился в базу по-разному в зависимости от
того, через какую форму его завели.

---

## 2. Модель

```ts
// shared/types/auth.types.shared.ts
interface RegistrationDto {
  email: string        // *  логин, приводится к lower-case
  password: string     // *  8–64, латиница/цифры/спецсимволы
  lastName: string     // *
  firstName: string    // *
  middleName: string
  organization: string
  phone: string        // *  на клиенте чистится до цифр: replace(/\D/g, '')
  city: string         // *
  website: string
}
```

`Register.InitionalValues` в
[register.pageData.types.shared.ts](../shared/types/form/pages/register.pageData.types.shared.ts)
повторяет этот набор один в один — это то, чем `v-model` формы гоняет значения.
Меняешь одно — меняй второе, иначе `buildUpdate` и `authStore.register()`
перестанут сходиться по типам.

Поле согласия (`consent`) в модель **не входит**: оно живёт локальным `ref` в
компоненте и на сервер не уходит.

---

## 3. Где что лежит

| файл | роль |
|---|---|
| [register.form.ts](../server/src/seeds/data/forms/register/register.form.ts) | сид формы: список полей, плейсхолдеры, `required`, `cols` |
| [page-register.form.ts](../server/src/seeds/data/forms/register/page-register.form.ts) | сид формы CMS-данных страницы: `title`, `description`, `submitButton`, `consentLink`, `isShow` |
| [register.page.ts](../server/src/seeds/data/pages/register/register.page.ts) | сами CMS-данные страницы (ru/en) |
| [Registration.vue](../client/src/modules/auth/pages/Registration.vue) | сама страница: раскладка, валидаторы, сабмит |
| [auth.store.ts](../client/src/modules/auth/auth.store.ts) | `register()` — нормализация и вызов API |
| [auth.service.ts](../server/src/modules/auth/auth.service.ts) | `registration()` — проверки, bcrypt, создание, письмо, токены |
| [FormGenerator.vue](../client/src/shared/ui/form/FormGenerator.vue) | рендер формы по конфигу |
| [routes.ts](../client/src/router/routes.ts) | маршрут `/register`, `layout: 'auth'` |

Форма приезжает с сервера, а не описана в компоненте: `useConfigData('register')`
тянет документ из `formConfigs`, `FormGenerator` рисует по нему поля. Поэтому
**правка полей формы — это правка сида** `register.form.ts`; конфиги форм
пересинхронизируются при каждом старте сервера (`seedFormConfigs`), флаг
`UPDATE_PAGES_DATA` на них не влияет. Он нужен только для CMS-данных страницы
(`register.page.ts`): существующие записи в базе обновятся лишь с
`UPDATE_PAGES_DATA=true`.

---

## 4. Раскладка

Карточка собрана по образцу [LoginPage.vue](../client/src/modules/auth/pages/LoginPage.vue):
белый `FormWrapper` в две колонки — контент слева, справа пустой плейсхолдер
`.register-page__img` (брендированная обложка не переносилась, как и на логине,
место оставлено под нейтральную графику). Слева сверху вниз: заголовок и
пояснение, форма, чекбокс согласия со ссылкой на политику, кнопка отправки и
ссылка «Уже есть аккаунт? Войти».

Заголовок, текст кнопки и ссылка на политику приходят из CMS, не из локалей:
`page.pageData.data.title`, `.submitButton`, `.consentLink` (пояснение —
`.description`, в сиде ядра пустое, блок не рисуется). Из локалей — только
подписи вокруг них (`auth.register.*`).

Шагов больше нет: `FormGenerator` рисует весь конфиг разом, `handleSubmit()`
валидирует все обязательные поля одним `validateFields(...)`, отдельно проверяет
согласие и вызывает `registerUser()`.

Две колонки заданы `cols: 6` у каждого поля в сиде (сетка `FormGenerator` — 12
колонок). Порядок полей в сиде = порядок в макете, пароль последний: в макете
его нет, и так он не разбивает пары. На `@include mobile` у сетки
переопределён `grid-template-columns: repeat(6, 1fr)` — те же `cols: 6`
превращаются в одно поле на строку (приём из
[ProfilePage.vue](../client/src/modules/profile/pages/ProfilePage.vue)).

Звёздочек у обязательных полей нет: `BaseInput` рисует `*` только рядом с
`label`, а в этой форме подписи пустые — текст живёт в плейсхолдере. Так же
сейчас и на логине; если звёздочки нужны, это доработка `BaseInput`.

---

## 5. Мелочи, которые всплывут

- **Маски у телефона нет.** В сиде стоит `type: 'tel'`, но `BaseInput` — обычный
  `<input>` без маскирования, так что пользователь вводит номер как хочет.
  Валидатор требует 11 цифр, нормализация режет всё остальное, но визуально поле
  остаётся сырым. Маска — доработка `BaseInput`, а не формы регистрации.
- **`website` валидируется** как необязательный домен с точкой (`example.ru`,
  `https://example.ru/path`). Схему дописывает нормализация, поэтому вводить её
  руками не нужно; `ftp://` и голое `example` отсекаются на обеих сторонах.
- **`isShow`** в CMS-данных страницы закрывает регистрацию: при `false` вместо
  формы показывается заглушка «Регистрация закрыта» — та же карточка, только с
  заголовком и ссылкой на вход.
- **В профиле обязательные поля можно очистить.** `ProfilePage.vue` рисует
  `FormGenerator` без `errors`/`onFieldUpdate`, клиентских валидаторов там нет, а
  `updateProfile` на сервере пустую строку принимает. То есть анкету, собранную
  при регистрации, пользователь может обнулить у себя в профиле. Отдельная
  задача: та же связка `useFormErrors`, что и на регистрации.
- **Проверка занятости email** — `GET /api/auth/check-email/:email`, дебаунс
  200 мс, состояния `loading` / `exists` внутри валидатора.
- **`emailSent: false`** в ответе означает «юзер создан, токены выданы, а
  приветственное письмо не ушло». Обрабатывается предупреждающим попапом уже
  после редиректа на `/profile` — попапы живут в `App.vue` и переход переживают.

---

## 6. Проверка

Докер не трогаем — контейнеры поднимает и смотрит разработчик. Локально
проверяется только сборка:

```bash
cd server && pnpm exec tsc --noEmit     # типы сервера + shared
cd server && node build-seeds.mjs       # сиды собираются
cd client && pnpm exec vue-tsc --build  # типы клиента
```

После правки сида формы `register.form.ts` достаточно перезапуска сервера —
конфиги форм синхронизируются при каждом старте. `UPDATE_PAGES_DATA=true` нужен
только при правке CMS-данных страницы (`register.page.ts`).
