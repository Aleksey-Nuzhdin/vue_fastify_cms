import type { NewsSeed } from '../../seeds.types'

// Демо-новости: наполняют пустую коллекцию, чтобы серверный API и og-резолвер,
// а после клиентской карточки (C-19) и страницы /news, /news/:id работали с
// живыми данными до того, как редактор заведёт настоящие.
//
// Когда срабатывает (seedNews в seeds.service.ts):
//   UPDATE_PAGES_DATA=false — не делает ничего
//   UPDATE_PAGES_DATA=true  — коллекция очищается и пересобирается по этому файлу
//
// Тексты вымышленные — написаны под демо-сайт ядра: рассказывают про саму CMS,
// конструктор страниц и ролевую модель.
//
// id проставлены явно, транслитерацией из title.ru (common/utils/slugify.ts):
// сид кладёт документы в базу напрямую, resolveNewsId() из сервиса тут
// не работает. Дубль id упадёт на уникальном индексе — это и нужно.

// Даты считаем от сегодняшнего дня, а не константами: сид не должен протухнуть,
// а среди демо-записей нужна и будущая — на ней видно, что отложенная
// публикация работает
const shiftDays = (offset: number): string => {
  const date = new Date()
  date.setDate(date.getDate() + offset)

  const pad = (value: number) => String(value).padStart(2, '0')
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`
}

// images пустые: файлов в хранилище ядра нет, карточка покажет placeholder
export const demoNews: NewsSeed[] = [
  {
    id: 'sayt-rabotaet-na-vfc-cms',
    images: [],
    publishedAt: shiftDays(-2),
    readTime: 1,
    isShow: true,
    title: {
      ru: 'Сайт работает на VFC CMS',
      en: 'The site is running on VFC CMS',
    },
    description: {
      ru: 'Сайт собран на CMS из ядра VFC: страницы живут в конструкторе, новости — в отдельной коллекции с отложенной публикацией.',
      en: 'The site is built on the VFC CMS core: pages live in the page builder, and news live in a dedicated collection with delayed publication.',
    },
    text: {
      ru: '<p>Сайт собран на CMS из ядра VFC. Главные страницы — в конструкторе: секции собираются из типовых блоков и редактируются в админке.</p><p>Новости живут в собственной коллекции: запись можно подготовить заранее, назначить дату публикации — и текст появится на сайте сам, без ручного запуска.</p>',
      en: '<p>The site is built on the VFC CMS core. Key pages live in the page builder: sections are assembled from standard blocks and edited in the admin panel.</p><p>News live in a dedicated collection: an item can be prepared in advance and given a publication date, and it will appear on the site on its own.</p>',
    },
  },
  {
    id: 'zapushchen-razdel-novostey',
    images: [],
    publishedAt: shiftDays(-4),
    readTime: 2,
    isShow: true,
    title: {
      ru: 'Запущен раздел новостей',
      en: 'News section is now live',
    },
    description: {
      ru: 'На сайте появился раздел новостей: анонсы, обновления и материалы будут публиковаться здесь по мере готовности.',
      en: 'A news section has launched on the site: announcements, updates and posts will be published here as they are ready.',
    },
    text: {
      ru: '<p>На сайте открыт раздел новостей. Записи создаёт редактор в админке: заполняет заголовок и анонс на двух языках, выбирает картинки и ставит дату публикации.</p><p>Скрытую запись видно только в админке — так черновик можно готовить, не пряча его от коллег.</p>',
      en: '<p>The news section is now open. The editor creates items in the admin panel: a title and a summary in two languages, images and a publication date.</p><p>A hidden item stays in the admin panel only, so a draft can be prepared without hiding it from colleagues.</p>',
    },
  },
  {
    id: 'stranicy-sobirayutsya-iz-tipovyh-blokov',
    images: [],
    publishedAt: shiftDays(-6),
    readTime: 3,
    isShow: true,
    title: {
      ru: 'Страницы собираются из типовых блоков',
      en: 'Pages are assembled from standard blocks',
    },
    description: {
      ru: 'Обложка, текст, галерея, список персон: страницу не нужно верстать — достаточно выбрать блоки и заполнить их в админке.',
      en: 'A cover, text, a gallery, a person list: a page needs no hand-coding — it is enough to pick blocks and fill them in the admin panel.',
    },
    text: {
      ru: '<p>Страницы сайта собираются в конструкторе из типовых блоков: обложка, текст, галерея, логотипы, список персон и другие.</p><p>Порядок секций задаёт манифест страницы, содержимое правится в админке — кода для этого не требуется.</p>',
      en: '<p>Site pages are assembled in the page builder from standard blocks: a cover, text, a gallery, logos, a person list and more.</p><p>The order of sections comes from the page manifest, and the content is edited in the admin panel — no coding required.</p>',
    },
  },
  {
    id: 'rolevaya-model-dostupa-obnovlena',
    images: [],
    publishedAt: shiftDays(-8),
    readTime: 2,
    isShow: true,
    title: {
      ru: 'Ролевая модель доступа обновлена',
      en: 'The role-based access model has been updated',
    },
    description: {
      ru: 'Права в админке разграничены по именованным ключам: каждая роль видит только свои разделы.',
      en: 'Admin permissions are split into named keys: each role only sees its own sections.',
    },
    text: {
      ru: '<p>Доступ к разделам админки описан единой таблицей прав: у каждого действия — именованный ключ, у каждой роли — свой набор ключей.</p><p>Например, контент-редактор управляет новостями и справочниками, но не заходит в настройки пользователей.</p>',
      en: '<p>Admin access is described in a single permission table: every action has a named key, and every role has its own set of keys.</p><p>A content curator, for example, manages news and reference lists but cannot touch user settings.</p>',
    },
  },
  {
    // Дата в будущем — проверка отложенной публикации: в публичной выдаче
    // этой новости быть не должно, а /news/:id обязан отдать 404
    id: 'anons-novoy-versii-sayta',
    images: [],
    publishedAt: shiftDays(30),
    readTime: 1,
    isShow: true,
    title: {
      ru: 'Анонс новой версии сайта',
      en: 'A preview of the next site version',
    },
    description: {
      ru: 'Эта запись появится на сайте сама: текст готов заранее, а дата публикации назначена на 30 дней вперёд.',
      en: 'This post will appear on the site by itself: the text is ready, and the publication date is set 30 days ahead.',
    },
    text: {
      ru: '<p>Текст готов заранее и появится на сайте в день, указанный в дате публикации.</p><p>До этого запись видна только в админке — публично она неотличима от несуществующей.</p>',
      en: '<p>The text is prepared in advance and will appear on the day set as its publication date.</p><p>Until then the item is visible only in the admin panel — publicly it is indistinguishable from a missing one.</p>',
    },
  },
  {
    // Намеренно скрытая — проверка isShow: дата уже прошла, но публично
    // новости быть не должно
    id: 'chernovik-novosti',
    images: [],
    publishedAt: shiftDays(-1),
    readTime: 1,
    isShow: false,
    title: {
      ru: 'Черновик новости',
      en: 'Draft news item',
    },
    description: {
      ru: 'Дата уже наступила, но галка «Показывать на сайте» снята — запись остаётся только в админке.',
      en: 'The date has passed, but the «Show on site» checkbox is off — the item stays in the admin panel only.',
    },
    text: {
      ru: '<p>Дата уже наступила, но галка «Показывать на сайте» снята.</p>',
      en: '<p>The date has passed, but the «Show on site» checkbox is off.</p>',
    },
  },
]
