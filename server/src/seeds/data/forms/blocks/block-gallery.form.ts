import type { I18nFormConfig } from '../../../seeds.types'
import {
  blockHeaderFields,
  blockHeaderValues,
  localizedField,
  type LocalizedValue,
} from './block-fields.helpers.js'

// Данные после схлопывания языка совпадают с BlockGalleryPageData.
// Раскладка задана вёрсткой (циклом по 6 картинок), редактор управляет только
// набором и порядком. Заголовок необязателен.

const initionalValues = {
  ...blockHeaderValues(),
  images: [] as { url: string; alt: LocalizedValue }[],
}

export const blockGalleryFormConfig: I18nFormConfig<typeof initionalValues> = {
  id: 'block-gallery',
  type: 'form',
  name: { ru: 'Блок: галерея', en: 'Block: gallery' },
  fields: [
    ...blockHeaderFields(),
    {
      type: 'array',
      label: { ru: 'Картинки', en: 'Images' },
      field: 'images',
      arrayItem: [
        {
          type: 'select-file',
          label: { ru: 'Картинка', en: 'Image' },
          placeholder: { ru: 'Выберите изображение', en: 'Select an image' },
          field: 'url',
          options: {},
          cols: 12,
        },
        localizedField('alt', { ru: 'Описание картинки (alt)', en: 'Image description (alt)' }),
      ],
    },
  ],
  initionalValues,
}
