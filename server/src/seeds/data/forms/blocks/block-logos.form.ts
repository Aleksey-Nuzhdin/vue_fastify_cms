import type { I18nFormConfig } from '../../../seeds.types'
import {
  blockHeaderFields,
  blockHeaderValues,
  localizedField,
  type LocalizedValue,
} from './block-fields.helpers.js'

// Сетка логотипов с «Показать ещё». Данные после схлопывания языка совпадают
// с Directions.DirectionLogosPageData.

const initionalValues = {
  ...blockHeaderValues(),
  limit: '12',
  list: [] as { link: string; image: string; scale: string; name: LocalizedValue }[],
}

export const blockLogosFormConfig: I18nFormConfig<typeof initionalValues> = {
  id: 'block-logos',
  type: 'form',
  name: { ru: 'Блок: логотипы', en: 'Block: logos' },
  fields: [
    ...blockHeaderFields(),
    {
      type: 'input',
      label: { ru: 'Показывать до «Показать ещё»', en: 'Shown before «Show more»' },
      placeholder: { ru: '12', en: '12' },
      field: 'limit',
      options: { type: 'number' },
      cols: 6,
    },
    {
      type: 'array',
      label: { ru: 'Логотипы', en: 'Logos' },
      field: 'list',
      arrayItem: [
        {
          type: 'input',
          label: { ru: 'Ссылка на сайт', en: 'Website link' },
          placeholder: { ru: 'https://example.ru', en: 'https://example.com' },
          field: 'link',
          options: { type: 'url' },
          cols: 6,
        },
        {
          type: 'select-file',
          label: { ru: 'Логотип', en: 'Logo' },
          placeholder: { ru: 'Выберите логотип', en: 'Select logo' },
          field: 'image',
          options: {},
          cols: 4,
        },
        {
          type: 'input',
          label: { ru: 'Размер, %', en: 'Size, %' },
          placeholder: { ru: 'Масштаб в %', en: 'Scale in %' },
          field: 'scale',
          options: { type: 'text' },
          cols: 2,
        },
        localizedField('name', { ru: 'Название', en: 'Name' }),
      ],
    },
  ],
  initionalValues,
}
