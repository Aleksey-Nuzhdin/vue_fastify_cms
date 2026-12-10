import type { I18nFormConfig } from '../../../seeds.types'
import {
  blockHeaderFields,
  blockHeaderValues,
  localizedField,
  type LocalizedValue,
} from './block-fields.helpers.js'

// Сетка текстовых карточек в две колонки с «Показать ещё» (перечни однотипных
// пунктов без картинок). После схлопывания языка данные совпадают с
// BlockListStringsPageData.

const initionalValues = {
  ...blockHeaderValues(),
  limit: '20',
  list: [] as { title: LocalizedValue; link: string }[],
}

export const blockListStringsFormConfig: I18nFormConfig<typeof initionalValues> = {
  id: 'block-list-strings',
  type: 'form',
  name: { ru: 'Блок: список строк', en: 'Block: list of strings' },
  fields: [
    ...blockHeaderFields(),
    {
      type: 'input',
      label: { ru: 'Показывать до «Показать ещё»', en: 'Shown before «Show more»' },
      placeholder: { ru: '20', en: '20' },
      field: 'limit',
      options: { type: 'number' },
      cols: 6,
    },
    {
      type: 'array',
      label: { ru: 'Строки', en: 'Strings' },
      field: 'list',
      arrayItem: [
        localizedField('title', { ru: 'Текст', en: 'Text' }),
        {
          type: 'input',
          label: { ru: 'Ссылка (необязательно)', en: 'Link (optional)' },
          placeholder: { ru: 'https://example.ru', en: 'https://example.com' },
          field: 'link',
          options: { type: 'url' },
          cols: 12,
        },
      ],
    },
  ],
  initionalValues,
}
