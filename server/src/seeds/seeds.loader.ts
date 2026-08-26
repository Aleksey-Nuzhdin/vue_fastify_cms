import { readdir } from 'fs/promises'
import { join } from 'path'
import type { FormConfig, PageData } from '@shared/types/form'
import type { I18nFormConfig, I18nPageData } from './seeds.types'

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
// Расхождение — почти всегда опечатка в сиде, поэтому о нём предупреждаем явно.
function checkTypeMatchesDir(data: PageData | I18nPageData, expected: string, file: string): void {
  const actual = 'ru' in data ? (data as I18nPageData).ru?.type : (data as PageData).type
  if (actual !== expected) {
    console.warn(`[seeds] ${file}: type="${actual}" не совпадает с каталогом (ожидался "${expected}")`)
  }
}

// ===== Loaders =====

const isProd = process.env.NODE_ENV === 'production'

export async function loadFormConfigs(dirPath: string): Promise<(FormConfig | I18nFormConfig)[]> {
  const files = await readdir(dirPath)
  const tsFiles = files.filter(f => f.endsWith(isProd ? '.form.js' : '.form.ts'))

  const configs: (FormConfig | I18nFormConfig)[] = []

  for (const file of tsFiles) {
    const filePath = join(dirPath, file)
    const module = await import(filePath)

    // Ищем первый экспорт, который подходит
    const exportedValue = module.default ?? Object.values(module)[0]

    if (isI18nFormConfig(exportedValue)) {
      configs.push(exportedValue)
    } else if (isFormConfig(exportedValue)) {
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
export async function loadPageData(
  dirPath: string,
  kind: 'page' | 'content',
): Promise<(PageData | I18nPageData)[]> {
  const files = await readdir(dirPath)
  const suffix = isProd ? `.${kind}.js` : `.${kind}.ts`
  const tsFiles = files.filter(f => f.endsWith(suffix))

  const pages: (PageData | I18nPageData)[] = []

  for (const file of tsFiles) {
    const filePath = join(dirPath, file)
    const module = await import(filePath)

    const exportedValue = module.default ?? Object.values(module)[0]

    if (isI18nPageData(exportedValue)) {
      checkTypeMatchesDir(exportedValue, kind, file)
      pages.push(exportedValue)
    } else if (isPageData(exportedValue)) {
      checkTypeMatchesDir(exportedValue, kind, file)
      pages.push(exportedValue)
    } else {
      console.warn(`[seeds] Invalid page data in ${file}, skipping`)
    }
  }

  return pages
}
