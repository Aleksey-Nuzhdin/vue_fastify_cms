import type { I18nFormConfig } from '../../../seeds.types'
import {
  blockHeaderFields,
  blockHeaderValues,
  localizedField,
  localizedTextareaField,
  type LocalizedValue,
} from './block-fields.helpers.js'

// Слайдер с карточками людей.

const initionalValues = {
  ...blockHeaderValues(),
  members: [] as {
    name: { last: LocalizedValue; first: LocalizedValue; middle: LocalizedValue }
    description: LocalizedValue
    image: string
  }[],
}

export const blockPersonListFormConfig: I18nFormConfig<typeof initionalValues> = {
  id: 'block-person-list',
  type: 'form',
  name: { ru: 'Блок: слайдер персон', en: 'Block: people slider' },
  fields: [
    ...blockHeaderFields(),
    {
      type: 'array',
      label: { ru: 'Участники', en: 'Members' },
      field: 'members',
      arrayItem: [
        {
          type: 'select-file',
          label: { ru: 'Фото', en: 'Photo' },
          placeholder: { ru: 'Выберите изображение', en: 'Select an image' },
          field: 'image',
          options: {},
          cols: 12,
        },
        {
          type: 'object',
          field: 'name',
          label: { ru: 'ФИО', en: 'Full name' },
          fieldsList: [
            localizedField('last', { ru: 'Фамилия', en: 'Last name' }),
            localizedField('first', { ru: 'Имя', en: 'First name' }),
            localizedField('middle', { ru: 'Отчество', en: 'Middle name' }),
          ],
        },
        // Показывается поверх фото при наведении
        localizedTextareaField('description', { ru: 'Описание', en: 'Description' }),
      ],
    },
  ],
  initionalValues,
}
