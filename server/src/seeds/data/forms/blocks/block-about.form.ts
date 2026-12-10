import type { I18nFormConfig } from '../../../seeds.types'
import {
  blockHeaderFields,
  blockHeaderValues,
  localizedField,
  localizedHtmlField,
  emptyLocalized,
  type LocalizedValue,
} from './block-fields.helpers.js'

// Данные после схлопывания языка совпадают с Directions.DirectionAboutPageData —
// блок рисует существующий DirectionAbout.
//
// Внутри блока каждая из трёх частей необязательна: пустой массив документов или
// контактов просто не рисуется. Один блок закрывает и страницу с документами,
// и страницу без них.

const initionalValues = {
  ...blockHeaderValues(),
  description: emptyLocalized(),
  image: {
    text: emptyLocalized(),
    url: '',
    scale: '100',
    top: 0,
    right: 0,
  },
  documents: [] as { title: LocalizedValue; file: string }[],
  contactsTitle: emptyLocalized(),
  contacts: [] as {
    role: LocalizedValue
    name: LocalizedValue
    phone: string
    email: string
  }[],
}

export const blockAboutFormConfig: I18nFormConfig<typeof initionalValues> = {
  id: 'block-about',
  type: 'form',
  name: { ru: 'Блок: о разделе', en: 'Block: about' },
  fields: [
    ...blockHeaderFields(),
    localizedHtmlField('description', { ru: 'Описание', en: 'Description' }),
    {
      type: 'object',
      label: { ru: 'Плашка справа', en: 'Panel on the right' },
      field: 'image',
      fieldsList: [
        // Картинка выступает за границы плашки, поэтому положение и масштаб
        // лежат в контенте: под каждую картинку они свои
        localizedField('text', { ru: 'Надпись на плашке', en: 'Panel text' }),
        {
          type: 'select-file',
          label: { ru: 'Картинка', en: 'Image' },
          placeholder: { ru: 'Выберите изображение', en: 'Select an image' },
          field: 'url',
          options: {},
          cols: 12,
        },
        {
          type: 'input',
          label: { ru: 'Размер, %', en: 'Size, %' },
          placeholder: { ru: 'Масштаб картинки в %', en: 'Image scale in %' },
          field: 'scale',
          options: { type: 'text' },
          cols: 4,
        },
        {
          type: 'input',
          label: { ru: 'Y положение, px', en: 'Y position, px' },
          placeholder: { ru: 'Положение вверх-вниз', en: 'Position top-bottom' },
          field: 'top',
          options: { type: 'text' },
          cols: 4,
        },
        {
          type: 'input',
          label: { ru: 'X положение, px', en: 'X position, px' },
          placeholder: { ru: 'Положение влево-вправо', en: 'Position left-right' },
          field: 'right',
          options: { type: 'text' },
          cols: 4,
        },
      ],
    },
    {
      type: 'array',
      label: { ru: 'Документы', en: 'Documents' },
      field: 'documents',
      arrayItem: [
        localizedField('title', { ru: 'Название', en: 'Title' }),
        {
          type: 'select-file',
          label: { ru: 'Файл', en: 'File' },
          placeholder: { ru: 'Выберите файл', en: 'Select a file' },
          field: 'file',
          options: {},
          cols: 12,
        },
      ],
    },
    localizedField('contactsTitle', { ru: 'Заголовок блока контактов', en: 'Contacts block title' }),
    {
      type: 'array',
      label: { ru: 'Контакты', en: 'Contacts' },
      field: 'contacts',
      arrayItem: [
        localizedField('role', { ru: 'Должность', en: 'Role' }),
        localizedField('name', { ru: 'Имя', en: 'Name' }),
        {
          type: 'input',
          label: { ru: 'Телефон', en: 'Phone' },
          placeholder: { ru: '+7 900 000-00-00', en: '+7 900 000-00-00' },
          field: 'phone',
          options: { type: 'tel' },
          cols: 6,
        },
        {
          type: 'input',
          label: { ru: 'Почта', en: 'Email' },
          placeholder: { ru: 'mail@example.com', en: 'mail@example.com' },
          field: 'email',
          options: { type: 'email' },
          cols: 6,
        },
      ],
    },
  ],
  initionalValues,
}
