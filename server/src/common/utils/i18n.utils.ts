import { DEFAULT_LANG, SUPPORTED_LANGS } from '@shared/types/form'
import type { Lang, LocalizedString } from '@shared/types/form'

// Достаёт нужный язык из локализованного поля.
// Пустой перевод откатывается на DEFAULT_LANG: наполовину переведённый гость
// показывает русский текст, а не дырку в вёрстке.
export function pickLang(value: LocalizedString | undefined, lang: Lang): string {
  if (!value) return ''
  return value[lang] || value[DEFAULT_LANG] || ''
}

// Локализованное поле — объект РОВНО с ключами ru и en, оба значения строки.
// Условие намеренно строгое: по данным блока гуляет что угодно, и объект,
// случайно похожий на перевод, схлопывать нельзя.
function isLocalizedString(value: object): value is LocalizedString {
  const keys = Object.keys(value)
  if (keys.length !== SUPPORTED_LANGS.length) return false
  return SUPPORTED_LANGS.every(
    lang => keys.includes(lang) && typeof (value as Record<string, unknown>)[lang] === 'string',
  )
}

// Неполный перевод: часть языков из SUPPORTED_LANGS, чужих ключей нет.
// Так выглядит пункт массива в форме блока — FormGenerator добавляет его
// пустым объектом, и ключ языка появляется, только когда редактор в нём
// что-то ввёл: заполнен один RU — в базе { ru: '…' } без en.
//
// Недостающие языки заполняются первым непустым из имеющихся, после чего
// объект — обычный LocalizedString. Не перевод — null.
function completeLocalizedString(value: object): LocalizedString | null {
  const entries = Object.entries(value)
  if (entries.length === 0) return null

  const isPartial = entries.every(([key, item]) =>
    (SUPPORTED_LANGS as readonly string[]).includes(key) && typeof item === 'string',
  )
  if (!isPartial) return null

  const source = value as Partial<LocalizedString>
  const fallback = SUPPORTED_LANGS.map(lang => source[lang]).find(Boolean) ?? ''

  const result = {} as LocalizedString
  for (const lang of SUPPORTED_LANGS) {
    result[lang] = source[lang] || fallback
  }
  return result
}

// Схлопывает языки во всём дереве: каждое { ru, en } заменяется строкой.
//
// Нужен блочным страницам (коллекция pages): там языки лежат внутри полей и на
// любой глубине — в массивах, во вложенных объектах. Плоского pickLang не
// хватает, а обходить структуру поимённо нельзя: она задаётся формой блока и
// серверу неизвестна.
//
// Список языков фиксирован конфигурацией проекта, поэтому проверка опирается на
// SUPPORTED_LANGS: добавится язык — правится он, а не эта функция.
export function pickLangDeep<T>(value: T, lang: Lang): T {
  if (Array.isArray(value)) {
    return value.map(item => pickLangDeep(item, lang)) as unknown as T
  }

  if (value !== null && typeof value === 'object') {
    if (isLocalizedString(value)) return pickLang(value, lang) as unknown as T

    const completed = completeLocalizedString(value)
    if (completed) return pickLang(completed, lang) as unknown as T

    const result: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value)) {
      result[key] = pickLangDeep(item, lang)
    }
    return result as T
  }

  return value
}
