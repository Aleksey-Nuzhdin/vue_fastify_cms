import fs from 'fs/promises'
import path from 'path'

import type { FastifyRequest } from 'fastify'

import { DEFAULT_LANG } from '@shared/types/form'
import type { Lang } from '@shared/types/form'

import type { NewsService } from '../modules/news/news.service'

// Отдача index.html с подставленными og-метатегами.
//
// Зачем: превью ссылки в Telegram, VK и MAX рисуют серверные краулеры —
// обычные HTTP-фетчеры без браузера. JS они не исполняют, поэтому теги,
// проставленные из Vue после монтирования, для них не существуют. SSR ради
// этого не нужен: в проде index.html отдаёт этот же Fastify (SPA-фолбэк в
// routes/index.ts), так что достаточно вписать теги в HTML на лету.
//
// Отдаём всем одинаково, без разбора User-Agent: теги никому не мешают,
// а за разный контент ботам и людям Google наказывает как за клоакинг.

const INDEX_PATH = path.join(process.cwd(), 'public', 'index.html')

const SITE_NAME = process.env.PUBLIC_SITE_NAME || 'VFC CMS'
const DEFAULT_DESCRIPTION = 'CMS on Vue + Fastify'

// Картинка для страниц без своей обложки. Положите файл в client/public
// (jpg или png, ~1200×630) и впишите путь — пустая строка просто отключает тег.
const DEFAULT_IMAGE = ''

// Соцсети всё равно обрезают описание примерно на этой длине
const DESCRIPTION_LIMIT = 200

// Обложку не отдаём в оригинале: /upload/images отдаст ближайший
// заготовленный размер, а соцсетям больше 1200px и не нужно
const OG_IMAGE_WIDTH = 1200

const OG_LOCALE: Record<Lang, string> = { ru: 'ru_RU', en: 'en_US' }

// Страницы за авторизацией: их никто не шарит, превью им не нужно.
// Совпадение по префиксу — вложенные пути вроде /profile/reports тоже сюда.
const PRIVATE_PATHS = [
  '/admin',
  '/profile',
  '/login',
  '/register',
  '/forgot-password',
  '/test',
  '/guard',
]

/** Чем страница представляется соцсетям. Пустые поля добираются дефолтами сайта */
interface MetaEntry {
  /** Уходит в title как «Сайт - Заголовок»; пусто — только имя сайта */
  title?: string
  description?: string
  /** Относительный путь картинки, как он лежит в БД */
  image?: string
  type?: PageMeta['type']
}

// Статические страницы. Правится здесь: в CMS для них секции нет, а
// заголовки из вёрстки капсом в превью не годятся.
// Ключ — путь без хвостового слэша. Ядро несёт корень и '/news' (модуль news,
// C-18); карточку /news/:id обслуживает резолвер ниже, продуктовые пути
// (/guests и т.п.) добавят карточки вместе с самими страницами.
const STATIC_META: Record<string, Record<Lang, MetaEntry>> = {
  '/': {
    ru: { description: DEFAULT_DESCRIPTION },
    en: { description: 'CMS on Vue + Fastify' },
  },
  '/news': {
    ru: {
      title: 'Новости',
      description: 'Новости сайта: анонсы, обновления и публикации.',
    },
    en: {
      title: 'News',
      description: 'Site news: announcements, updates and publications.',
    },
  },
}

export interface PageMeta {
  title: string
  description: string
  url: string
  image?: string
  lang: Lang
  /** og:type — 'article' у новости, 'profile' у карточки персоны, 'website' у остальных */
  type: 'website' | 'article' | 'profile'
}

/** Экранирование значения перед вставкой в HTML-атрибут */
const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

// Тексты из визуального редактора (quill) приезжают с тегами — их надо снять.
// Потребитель приедет с карточками персон (P-01): биография приезжает из quill,
// тогда как description новости — уже чистый текст.
// Теги меняются на пробел (иначе слипнутся соседние абзацы), поэтому следом
// убираем пробел, повисший перед знаком препинания
const stripHtml = (value: string): string =>
  value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+([.,;:!?…»)])/g, '$1')

// Режем по границе слова, если она не слишком близко к началу
function truncate(text: string, limit = DESCRIPTION_LIMIT): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= limit) return clean

  const cut = clean.slice(0, limit)
  const lastSpace = cut.lastIndexOf(' ')
  const result = lastSpace > limit * 0.6 ? cut.slice(0, lastSpace) : cut

  return `${result.replace(/[\s.,;:!?—-]+$/, '')}…`
}

// Ключи STATIC_META и шаблоны резолверов пишутся без хвостового слэша —
// приводим путь к тому же виду, чтобы /directions/about/ и /directions/about
// были одной страницей
const normalizePath = (pathname: string): string =>
  pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname

const isPrivatePath = (pathname: string): boolean =>
  PRIVATE_PATHS.some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`))

// Оригинал соцсетям не нужен: /upload/images по width отдаёт ближайший
// заготовленный размер
function toImageUrl(image: string, origin: string): string {
  const url = new URL(image, origin)
  url.searchParams.set('width', String(OG_IMAGE_WIDTH))
  return url.href
}

// og:url и og:image должны быть абсолютными. За прокси Host подделывается,
// поэтому боевой домен берём из PUBLIC_SITE_URL; без него (локальный запуск)
// собираем из запроса.
function resolveOrigin(request: FastifyRequest): string {
  const configured = process.env.PUBLIC_SITE_URL?.trim().replace(/\/+$/, '')
  if (configured) return configured

  const forwarded = String(request.headers['x-forwarded-proto'] ?? '').split(',')[0].trim()
  const protocol = forwarded || request.protocol

  return `${protocol}://${request.headers.host ?? 'localhost'}`
}

export function createSpaHtmlService(newsService: NewsService) {
  // Страницы, собирающие мету из БД. Первое совпадение выигрывает; резолвер
  // получает публичный id из пути. Бросил (скрыт, не наступил, не найден) —
  // отдадим теги сайта: 404 всё равно рисует клиент.
  //
  // Резолвер /news/:id — первая запись точки расширения из C-17; карточки
  // остальных редакторских коллекций (гости — P-01) добавляются по её образцу
  const dynamicMeta: [RegExp, (id: string, lang: Lang) => Promise<MetaEntry>][] = [
    [/^\/news\/([^/]+)$/, async (id, lang) => {
      const news = await newsService.findPublicById(id, lang)
      return {
        title: news.title,
        description: news.description,
        image: news.images[0]?.image,
        type: 'article',
      }
    }],
  ]

  // index.html за время жизни процесса не меняется — читаем один раз
  let template: string | null = null

  async function getTemplate(): Promise<string | false> {
    if (template !== null) return template

    // Файла может не быть в dev, где index.html отдаёт Vite, — тогда
    // вызывающий откатывается на sendFile. Кэшируем только успех, чтобы
    // разовый сбой чтения не отключил теги до перезапуска
    const html = await fs.readFile(INDEX_PATH, 'utf8').catch(() => false as const)
    if (html !== false) template = html

    return html
  }

  // Сначала статическая карта, затем резолверы. Ничего не подошло — пустая
  // запись, дефолты сайта проставит сборка PageMeta
  async function resolveEntry(pathname: string, lang: Lang): Promise<MetaEntry> {
    const staticEntry = STATIC_META[pathname]?.[lang]
    if (staticEntry) return staticEntry

    for (const [pattern, resolve] of dynamicMeta) {
      const id = pattern.exec(pathname)?.[1]
      if (!id) continue

      return await resolve(decodeURIComponent(id), lang).catch(() => ({}))
    }

    return {}
  }

  async function resolveMeta(request: FastifyRequest, origin: string): Promise<PageMeta> {
    const [rawPath, search = ''] = request.url.split('?')
    const pathname = normalizePath(rawPath)

    // Язык краулеру неоткуда взять — на клиенте он живёт в localStorage.
    // Английское превью получится только по ссылке с ?lang=en
    const lang: Lang = new URLSearchParams(search).get('lang') === 'en' ? 'en' : DEFAULT_LANG

    // Остальные query-параметры в og:url не тащим, но язык обязан остаться:
    // иначе переход из превью откроет страницу на другом языке
    const canonical = new URL(pathname, origin)
    if (lang !== DEFAULT_LANG) canonical.searchParams.set('lang', lang)

    const entry = await resolveEntry(pathname, lang)
    const image = entry.image || DEFAULT_IMAGE

    return {
      title: entry.title ? `${SITE_NAME} - ${entry.title}` : SITE_NAME,
      description: truncate(entry.description || '') || DEFAULT_DESCRIPTION,
      url: canonical.href,
      image: image ? toImageUrl(image, origin) : undefined,
      lang,
      type: entry.type ?? 'website',
    }
  }

  function injectMeta(html: string, meta: PageMeta): string {
    const tags = [
      `<title>${escapeHtml(meta.title)}</title>`,
      `<meta name="description" content="${escapeHtml(meta.description)}">`,
      `<meta property="og:type" content="${meta.type}">`,
      `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}">`,
      `<meta property="og:title" content="${escapeHtml(meta.title)}">`,
      `<meta property="og:description" content="${escapeHtml(meta.description)}">`,
      `<meta property="og:url" content="${escapeHtml(meta.url)}">`,
      `<meta property="og:locale" content="${OG_LOCALE[meta.lang]}">`,
      meta.image ? `<meta property="og:image" content="${escapeHtml(meta.image)}">` : '',
      `<meta name="twitter:card" content="${meta.image ? 'summary_large_image' : 'summary'}">`,
    ].filter(Boolean).join('\n    ')

    // Свой <title> из index.html убираем: иначе краулер увидит два и возьмёт первый
    return html
      .replace(/[ \t]*<title>[\s\S]*?<\/title>\s*\n?/i, '')
      .replace('</head>', `    ${tags}\n  </head>`)
  }

  return {
    /** HTML страницы с метатегами; null — index.html недоступен */
    async render(request: FastifyRequest): Promise<string | null> {
      const html = await getTemplate()
      if (!html) return null

      // Приватные страницы отдаём как есть: и лишнего запроса в БД, и тегов
      // им не нужно
      if (isPrivatePath(normalizePath(request.url.split('?')[0]))) return html

      return injectMeta(html, await resolveMeta(request, resolveOrigin(request)))
    },
  }
}

export type SpaHtmlService = ReturnType<typeof createSpaHtmlService>
