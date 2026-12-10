import type { I18nFormConfig } from '../../../seeds.types'
import {
  blockHeaderFields,
  blockHeaderValues,
  localizedField,
  type LocalizedValue,
} from './block-fields.helpers.js'

// Слайдер с карточками людей. Данные после схлопывания языка совпадают с
// Home.CommitteePageData — блок рисует BlockCommittee карточками CommitteeCard.
//
// ФИО разложено на три поля, и каждое переводится отдельно: порядок частей
// собирает компонент, склеенная строка в форме тут не годится.

const initionalValues = {
  ...blockHeaderValues(),
  members: [] as {
    name: { last: LocalizedValue; first: LocalizedValue; middle: LocalizedValue }
    description: LocalizedValue
    image: string
    link: string
  }[],
}

export const blockCommitteeFormConfig: I18nFormConfig<typeof initionalValues> = {
  id: 'block-committee',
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
        localizedField('description', { ru: 'Описание', en: 'Description' }),
        {
          type: 'select-file',
          label: { ru: 'Фото', en: 'Photo' },
          placeholder: { ru: 'Выберите изображение', en: 'Select an image' },
          field: 'image',
          options: {},
          cols: 12,
        },
        // Кнопка поверх фото. 'text', а не 'url' — годится и внутренний путь
        {
          type: 'input',
          label: { ru: 'Ссылка (необязательно)', en: 'Link (optional)' },
          placeholder: { ru: 'https://example.ru или /directions/...', en: 'https://example.com or /directions/...' },
          field: 'link',
          options: { type: 'text' },
          cols: 12,
        },
      ],
    },
  ],
  initionalValues,
}
