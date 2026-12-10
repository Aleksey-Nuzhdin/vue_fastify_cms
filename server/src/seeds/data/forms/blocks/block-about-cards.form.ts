import type { I18nFormConfig } from '../../../seeds.types'
import {
  blockHeaderFields,
  blockHeaderValues,
  localizedField,
  localizedHtmlField,
  emptyLocalized,
  type LocalizedValue,
} from './block-fields.helpers.js'

// Данные после схлопывания языка совпадают с BlockAboutCardsPageData:
// слева текст, справа сетка карточек-цифр (AchievementItem). Число
// не переводится, подпись — да.

const initionalValues = {
  ...blockHeaderValues(),
  description: emptyLocalized(),
  cards: [] as { value: string; label: LocalizedValue; theme: string }[],
}

export const blockAboutCardsFormConfig: I18nFormConfig<typeof initionalValues> = {
  id: 'block-about-cards',
  type: 'form',
  name: { ru: 'Блок: о разделе с цифрами', en: 'Block: about with figures' },
  fields: [
    ...blockHeaderFields(),
    localizedHtmlField('description', { ru: 'Описание', en: 'Description' }),
    {
      type: 'array',
      label: { ru: 'Карточки', en: 'Cards' },
      field: 'cards',
      arrayItem: [
        {
          type: 'input',
          label: { ru: 'Число', en: 'Value' },
          placeholder: { ru: 'Например: 100+', en: 'For example: 100+' },
          field: 'value',
          options: { type: 'text' },
          cols: 6,
        },
        {
          type: 'select',
          label: { ru: 'Тема карточки', en: 'Card theme' },
          placeholder: { ru: 'Выберите тему', en: 'Select theme' },
          field: 'theme',
          options: { options: [
            { value: 'default', title: { ru: 'Обычная', en: 'Default' } },
            { value: 'primary', title: { ru: 'Красная', en: 'Primary' } },
          ]},
          cols: 6,
        },
        localizedField('label', { ru: 'Подпись', en: 'Label' }),
      ],
    },
  ],
  initionalValues,
}
