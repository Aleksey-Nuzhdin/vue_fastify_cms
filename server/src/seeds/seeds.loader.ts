import { readdir } from 'fs/promises'
import { join } from 'path'
import type { FormConfig, PageData } from '@shared/types/form'
import { isPageFamily } from '@shared/types'
import type { I18nFormConfig, I18nPageData, PageBuilderSeed, NewsSeed } from './seeds.types'

// ===== Type Guards =====

// type обязателен во всех сидах — гварды его требуют, дефолта нет
const CONTENT_TYPES = ['page', 'content', 'form']

function isContentType(value: unknown): boolean {
  return typeof value === 'string' && CONTENT_TYPES.includes(value)
}

function isI18nFormConfig(data: unknown): data is I18nFormConfig {
  if (typeof data !== 'object' || data === null) return false
  const obj = data as Record<string, unknown>
  return (
    typeof obj.id === 'string' &&
    typeof obj.name === 'object' && obj.name !== null && 'ru' in (obj.name as object) &&
    isContentType(obj.type) &&
    Array.isArray(obj.fields)
  )

}

function isFormConfig(data: unknown): data is FormConfig {
  if (typeof data !== 'object' || data === null) return false
  const obj = data as Record<string, unknown>
  return (
    typeof obj.id === 'string' &&
    typeof obj.name === 'string' &&
    isContentType(obj.type) &&
    Array.isArray(obj.fields)
  )
}

function isI18nPageData(data: unknown): data is I18nPageData {
  if (typeof data !== 'object' || data === null) return false
  const obj = data as Record<string, unknown>
  if (!obj.ru || typeof obj.ru !== 'object') return false
  const ru = obj.ru as Record<string, unknown>
  return typeof ru.id === 'string' && isContentType(ru.type) && typeof ru.data === 'object' && ru.data !== null
}

function isPageData(data: unknown): data is PageData {
  if (typeof data !== 'object' || data === null) return false
  const obj = data as Record<string, unknown>
  return (
    typeof obj.id === 'string' &&
    typeof obj.name === 'string' &&
    isContentType(obj.type) &&
    typeof obj.data === 'object' &&
    obj.data !== null
  )
}

// Каталог задаёт ожидаемый type: data/pages → 'page', data/content → 'content'.
// Расхождение — почти всегда опечатка в сида, поэтому о нём предупреждаем явно.
function checkTypeMatchesDir(data: PageData | I18nPageData, expected: string, file: string): void {
  const actual = 'ru' in data ? (data as I18nPageData).ru?.type : (data as PageData).type
  if (actual !== expected) {
    console.warn(`[seeds] ${file}: type="${actual}" не совпадает с каталогом (ожидался "${expected}")`)
  }
}

// ===== Обход каталогов =====

// Сиды разложены по подпапкам (data/pages/home, data/forms/directions/fair),
// вложенность не ограничена. Каталог — только способ разложить файлы: на
// документ он не влияет, поэтому обход рекурсивный, а результат — плоский
// список путей относительно корня сидов.
//
// Каталога может не быть: пересборка dist, ещё не доехавший в контейнер файл,
// категория сидов, которую в этой сборке не заводили. Отсутствие каталога — это
// «сидов такого вида нет», а не повод уронить старт сервера: без обработки
// ENOENT отсюда всплывает до плагина сидов и валит весь запуск.
async function collectSeedFiles(dirPath: string, suffix: string, prefix = ''): Promise<string[]> {
  const entries = await readdir(dirPath, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error
    console.warn(`[seeds] каталог ${dirPath} не найден, пропускаем`)
    return []
  })
  // Порядок readdir зависит от ФС, а от него зависит, чей сид ляжет последним
  // при совпадении id — сортируем, чтобы результат не плавал между машинами
  const sorted = entries.sort((a, b) => a.name.localeCompare(b.name))

  const files: string[] = []

  for (const entry of sorted) {
    // Относительный путь он же метка в логах ('home/about.page.ts'): по голому
    // имени файла одинаковые имена в разных папках не различить
    const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name

    if (entry.isDirectory()) {
      files.push(...(await collectSeedFiles(join(dirPath, entry.name), suffix, relativePath)))
    } else if (entry.name.endsWith(suffix)) {
      files.push(relativePath)
    }
  }

  return files
}

// Один id — один документ в коллекции: повторный id молча перетрёт предыдущий
// сид. С подпапками промахнуться проще, поэтому проверяем явно.
// Реестр приходит снаружи, когда каталогов несколько, а коллекция одна
// (data/pages + data/content → content). Реестры коллекций не пересекаются:
// у формы и страницы один id — норма (форма "about" и секция "about").
function checkDuplicateId(id: string, file: string, seen: Map<string, string>): void {
  const previous = seen.get(id)
  if (previous) {
    console.warn(`[seeds] дубль id "${id}": ${file} перетирает ${previous}`)
  }
  seen.set(id, file)
}

function pageId(data: PageData | I18nPageData): string {
  return 'ru' in data ? (data as I18nPageData).ru.id : (data as PageData).id
}

// ===== Loaders =====

const isProd = process.env.NODE_ENV === 'production'

export async function loadFormConfigs(dirPath: string): Promise<(FormConfig | I18nFormConfig)[]> {
  const files = await collectSeedFiles(dirPath, isProd ? '.form.js' : '.form.ts')

  const configs: (FormConfig | I18nFormConfig)[] = []
  const seenIds = new Map<string, string>()

  for (const file of files) {
    const filePath = join(dirPath, file)
    const module = await import(filePath)

    // Ищем первый экспорт, который подходит
    const exportedValue = module.default ?? Object.values(module)[0]

    if (isI18nFormConfig(exportedValue) || isFormConfig(exportedValue)) {
      checkDuplicateId(exportedValue.id, file, seenIds)
      configs.push(exportedValue)
    } else {
      console.warn(`[seeds] Invalid form config in ${file}, skipping`)
    }
  }

  return configs
}

// Одна коллекция content, но два каталога сидов: data/pages (.page) и data/content (.content).
// Суффикс сохранён сознательно: файл без него загрузчик игнорирует — рядом можно
// держать вспомогательный модуль, не поймав его как сид.
// seenIds — общий реестр на обе директории: коллекция-то одна, дубль id между
// data/pages и data/content иначе прошёл бы незамеченным
export async function loadPageData(
  dirPath: string,
  kind: 'page' | 'content',
  seenIds: Map<string, string> = new Map(),
): Promise<(PageData | I18nPageData)[]> {
  const files = await collectSeedFiles(dirPath, isProd ? `.${kind}.js` : `.${kind}.ts`)

  const pages: (PageData | I18nPageData)[] = []

  for (const file of files) {
    const filePath = join(dirPath, file)
    const module = await import(filePath)

    const exportedValue = module.default ?? Object.values(module)[0]

    if (isI18nPageData(exportedValue) || isPageData(exportedValue)) {
      checkTypeMatchesDir(exportedValue, kind, file)
      checkDuplicateId(pageId(exportedValue), file, seenIds)
      pages.push(exportedValue)
    } else {
      console.warn(`[seeds] Invalid page data in ${file}, skipping`)
    }
  }

  return pages
}

// Страницы-конструкторы: data/pagesBuilder/*.builder.ts. В файле и манифест, и
// содержимое всех секций сразу — в базе они разъедутся по документам, но
// проверить их согласованность можно только вместе.
function isPageBuilderSeed(data: unknown): data is PageBuilderSeed {
  if (typeof data !== 'object' || data === null) return false
  const obj = data as Record<string, unknown>
  if (typeof obj.page !== 'string' || obj.page.length === 0) return false
  if (typeof obj.sections !== 'object' || obj.sections === null) return false
  // family опциональна (нет — 'directions'), но если есть, то из каталога
  if (obj.family !== undefined && !isPageFamily(obj.family)) return false

  const main = obj.data as Record<string, unknown> | undefined
  if (!main || typeof main !== 'object') return false
  return Array.isArray(main.sections)
}

// Манифест и содержимое лежат в одном файле, но связаны только строковым
// ключом — рассинхрон здесь не поймает ни компилятор, ни база: секция без
// данных приедет пустой, данные без секции не приедут вообще
//
// Сид пишется в коллекцию напрямую, мимо валидации pages.service, поэтому
// запрет живых блоков на архивных страницах (голосование, приём заявок,
// список номинаций) продублирован здесь предупреждением
//
// В ядре список пуст (в book_sib: 'block-voting', 'block-applications',
// 'block-nominations' — вернутся с P-03/P-08). Аннотация обязательна: без
// неё литерал [] вывелся бы в never[] и сломал бы .includes(formId)
const ARCHIVE_FORBIDDEN_BLOCKS: readonly string[] = []

function checkBuilderSections(seed: PageBuilderSeed, file: string): void {
  const manifestIds = seed.data.sections.map(section => section.sectionId)
  const dataIds = Object.keys(seed.sections)

  for (const id of manifestIds) {
    if (!dataIds.includes(id)) {
      console.warn(`[seeds] ${file}: секция "${id}" есть в манифесте, но данных для неё нет`)
    }
  }
  for (const id of dataIds) {
    if (!manifestIds.includes(id)) {
      console.warn(`[seeds] ${file}: данные секции "${id}" есть, но в манифесте её нет`)
    }
  }

  const duplicates = manifestIds.filter((id, index) => manifestIds.indexOf(id) !== index)
  for (const id of new Set(duplicates)) {
    console.warn(`[seeds] ${file}: sectionId "${id}" встречается в манифесте дважды`)
  }

  if (seed.family === 'archive') {
    const forbidden = seed.data.sections
      .map(section => section.formId)
      .filter(formId => ARCHIVE_FORBIDDEN_BLOCKS.includes(formId))
    for (const formId of new Set(forbidden)) {
      console.warn(`[seeds] ${file}: блок "${formId}" нельзя использовать на архивной странице`)
    }
  }
}

export async function loadPageBuilders(dirPath: string): Promise<PageBuilderSeed[]> {
  const files = await collectSeedFiles(dirPath, isProd ? '.builder.js' : '.builder.ts')

  const pages: PageBuilderSeed[] = []
  const seenIds = new Map<string, string>()

  for (const file of files) {
    const filePath = join(dirPath, file)
    const module = await import(filePath)

    const exportedValue = module.default ?? Object.values(module)[0]

    if (!isPageBuilderSeed(exportedValue)) {
      console.warn(`[seeds] Invalid page builder seed in ${file}, skipping`)
      continue
    }

    checkDuplicateId(exportedValue.page, file, seenIds)
    checkBuilderSections(exportedValue, file)
    pages.push(exportedValue)
  }

  return pages
}

// Новости — редакторская коллекция, не content: свой каталог data/news и
// суффикс .news.ts/.js (конвенция C-12: прод-лоадер ищет файлы по суффиксу,
// как и .form.js из C-15). Файл экспортирует массив документов

// Элемент массива — готовый документ: id обязателен, потому что
// resolveNewsId() из сервиса сюда не подключён — сид пишет в коллекцию напрямую
function isNewsSeed(data: unknown): data is NewsSeed {
  if (typeof data !== 'object' || data === null) return false
  const obj = data as Record<string, unknown>
  return (
    typeof obj.id === 'string' && obj.id.length > 0 &&
    typeof obj.title === 'object' && obj.title !== null && 'ru' in (obj.title as object)
  )
}

export async function loadNews(dirPath: string): Promise<NewsSeed[]> {
  const files = await collectSeedFiles(dirPath, isProd ? '.news.js' : '.news.ts')

  const news: NewsSeed[] = []
  const seenIds = new Map<string, string>()

  for (const file of files) {
    const filePath = join(dirPath, file)
    const module = await import(filePath)

    const exportedValue = module.default ?? Object.values(module)[0]

    if (!Array.isArray(exportedValue)) {
      console.warn(`[seeds] Invalid news seed in ${file}: expected an array, skipping`)
      continue
    }

    const valid = exportedValue.filter(isNewsSeed)
    if (valid.length !== exportedValue.length) {
      console.warn(`[seeds] ${file}: ${exportedValue.length - valid.length} news item(s) without id or title.ru, skipping them`)
    }

    // Новости лежат в файле массивом — дубль возможен и внутри файла
    for (const item of valid) {
      checkDuplicateId(item.id, file, seenIds)
    }

    news.push(...valid)
  }

  return news
}

// Загрузчики остальных редакторских коллекций (loadGuests/loadEvents) принесут
// доменные карточки каскада 2 (P-01/P-11) вместе с типами GuestSeed/EventSeed.
