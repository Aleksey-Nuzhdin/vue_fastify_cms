import type { I18nFormField } from '../../../seeds.types'

// Поля блоков для страниц-конструкторов (коллекция pages).
//
// Отличие от форм секций коллекции content: там документ на язык, и поле —
// обычный input. Здесь документ один, а перевод лежит внутри поля объектом
// { ru, en } — как у гостей и новостей. Рассинхронизировать состав страницы
// между языками при таком хранении физически нельзя.
//
// Файл намеренно НЕ заканчивается на .form.ts — загрузчик берёт только этот
// суффикс, поэтому вспомогательный модуль лежит рядом с сидами. Импортируется
// с расширением ('./block-fields.helpers.js'): каталог data собирается
// поштучно build-seeds.mjs, спецификаторы не переписываются, сервер ESM.

export type LocalizedValue = { ru: string; en: string }

export const emptyLocalized = (): LocalizedValue => ({ ru: '', en: '' })

// RU и EN по 6 колонок — встают в одну строку, редактор переводит на месте,
// а не заполняет два языковых блока подряд
const localizedInput = (
  type: 'text' | 'textarea' = 'text',
  required = false,
): I18nFormField[] => [
  { type: 'input', field: 'ru', label: 'RU', cols: 6, options: { type, required } },
  { type: 'input', field: 'en', label: 'EN', cols: 6, options: { type } },
]

const localizedQuill = (): I18nFormField[] => [
  { type: 'quill', field: 'ru', label: 'RU', cols: 12 },
  { type: 'quill', field: 'en', label: 'EN', cols: 12 },
]

// Локализованная строка одним полем формы
export const localizedField = (
  field: string,
  label: { ru: string; en: string },
  required = false,
): I18nFormField => ({
  type: 'object',
  field,
  label,
  fieldsList: localizedInput('text', required),
})

// Локализованный многострочный текст без разметки: длинное описание, которому
// не нужен quill, но одной строки input мало
export const localizedTextareaField = (
  field: string,
  label: { ru: string; en: string },
  required = false,
): I18nFormField => ({
  type: 'object',
  field,
  label,
  fieldsList: localizedInput('textarea', required),
})

// Локализованный HTML из quill
export const localizedHtmlField = (
  field: string,
  label: { ru: string; en: string },
): I18nFormField => ({
  type: 'object',
  field,
  label,
  fieldsList: localizedQuill(),
})

// Шапка блока: заголовок переводится, якорь и тумблер показа — нет.
// Оба непереводимых поля лежат внутри data, как у секций коллекции content:
// блок-компоненты читают якорь из data.id, и менять их ради конструктора не
// пришлось.
export const blockHeaderFields = (
  titleLabel: { ru: string; en: string } = { ru: 'Заголовок', en: 'Title' },
): I18nFormField[] => [
  localizedField('title', titleLabel),
  {
    type: 'input',
    label: { ru: 'Якорь секции (id)', en: 'Section anchor (id)' },
    placeholder: { ru: 'Введите id', en: 'Enter id' },
    field: 'id',
    options: { type: 'text' },
    cols: 6,
  },
  {
    type: 'checkbox',
    label: { ru: 'Показывать блок', en: 'Show block' },
    field: 'isShow',
    options: { value: true },
    cols: 6,
  },
]

export const blockHeaderValues = () => ({
  title: emptyLocalized(),
  id: '',
  isShow: true,
})
