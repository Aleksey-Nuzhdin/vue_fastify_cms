import type { I18nFormConfig, I18nSelectOption } from '../../../seeds.types'
import {
  blockHeaderFields,
  blockHeaderValues,
  localizedField,
  emptyLocalized,
  type LocalizedValue,
} from './block-fields.helpers.js'

// type: 'form' — форма блока, а не секция CMS. В админский раздел «Данные
// страниц» не попадает (тот тянет type=page), её грузит редактор страниц по
// formId из манифеста.
//
// id формы = ключ каталога блоков (shared/types/pageBuilder.types.shared.ts).
// Данные после схлопывания языка совпадают с Directions.DirectionHeroPageData,
// поэтому блок рисует существующий DirectionHero.

// Подмножество IconName (client/src/shared/ui/BaseIcon.vue), которое осмысленно
// смотрится в плашках hero
const iconOptions: I18nSelectOption[] = [
  { value: 'medal', title: { ru: 'Медаль', en: 'Medal' } },
  { value: 'medal-star', title: { ru: 'Медаль со звездой', en: 'Star medal' } },
  { value: 'book-mark', title: { ru: 'Закладка', en: 'Bookmark' } },
  { value: 'star-outline', title: { ru: 'Звезда', en: 'Star' } },
  { value: 'file', title: { ru: 'Документ', en: 'File' } },
  { value: 'note-line', title: { ru: 'Заметка', en: 'Note' } },
  { value: 'profile', title: { ru: 'Человек', en: 'Person' } },
  { value: 'smile', title: { ru: 'Улыбка', en: 'Smile' } },
  { value: 'calendar', title: { ru: 'Календарь', en: 'Calendar' } },
  { value: 'clock', title: { ru: 'Часы', en: 'Clock' } },
  { value: 'location', title: { ru: 'Точка на карте', en: 'Location' } },
  { value: 'website', title: { ru: 'Сайт', en: 'Website' } },
  { value: 'computer', title: { ru: 'Компьютер', en: 'Computer' } },
]

// Цвета — те же два, что у кнопок баннера главной (page-baner.form.ts): только
// у них в BaseButton описаны оба варианта, и заливка, и рамка
const colorOptions: I18nSelectOption[] = [
  { value: 'primary', title: { ru: 'Оранжевый', en: 'Dark' } },
  { value: 'accent', title: { ru: 'Синий', en: 'Blue' } },
]

const variantOptions: I18nSelectOption[] = [
  { value: 'filled', title: { ru: 'Закрашенная', en: 'Filled' } },
  { value: 'outline', title: { ru: 'Рамка', en: 'Outline' } },
]

const initionalValues = {
  ...blockHeaderValues(),
  eyebrow: emptyLocalized(),
  features: [] as { icon: string; title: LocalizedValue }[],
  buttons: [] as {
    title: LocalizedValue
    url: string
    color: string
    variant: string
    isHide: boolean
  }[],
}

export const blockHeroFormConfig: I18nFormConfig<typeof initionalValues> = {
  id: 'block-hero',
  type: 'form',
  name: { ru: 'Блок: баннер', en: 'Block: hero' },
  fields: [
    ...blockHeaderFields(),
    localizedField('eyebrow', { ru: 'Надпись над заголовком', en: 'Text above the title' }),
    {
      type: 'array',
      label: { ru: 'Плашки', en: 'Highlights' },
      field: 'features',
      arrayItem: [
        {
          type: 'select',
          label: { ru: 'Иконка', en: 'Icon' },
          placeholder: { ru: 'Выберите иконку', en: 'Select an icon' },
          field: 'icon',
          options: { options: iconOptions },
          cols: 12,
        },
        localizedField('title', { ru: 'Подпись', en: 'Label' }),
      ],
    },
    {
      type: 'array',
      label: { ru: 'Кнопки', en: 'Buttons' },
      field: 'buttons',
      arrayItem: [
        localizedField('title', { ru: 'Текст кнопки', en: 'Button text' }),
        {
          type: 'input',
          label: { ru: 'Ссылка', en: 'Link' },
          placeholder: { ru: '#about или /directions/…', en: '#about or /directions/…' },
          field: 'url',
          options: { type: 'text' },
          cols: 4,
        },
        {
          type: 'select',
          label: { ru: 'Цвет', en: 'Color' },
          placeholder: { ru: 'Выберите цвет', en: 'Select color' },
          field: 'color',
          options: { options: colorOptions },
          cols: 3,
        },
        {
          type: 'select',
          label: { ru: 'Тип', en: 'Type' },
          placeholder: { ru: 'Рамка или закрашенная', en: 'Outline or filled' },
          field: 'variant',
          options: { options: variantOptions },
          cols: 3,
        },
        {
          type: 'checkbox',
          label: { ru: 'Скрыть кнопку', en: 'Hide the button' },
          field: 'isHide',
          options: { value: true },
          cols: 2,
        },
      ],
    },
  ],
  initionalValues,
}
