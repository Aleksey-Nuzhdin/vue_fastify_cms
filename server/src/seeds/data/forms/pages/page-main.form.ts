import type { I18nFormConfig, I18nSelectOption, I18nString } from '../../../seeds.types'
import type { BlockFormId } from '@shared/types'
import { localizedField, emptyLocalized } from '../blocks/block-fields.helpers.js'

// Форма самой страницы-конструктора: slug, подпись и манифест секций.
// Содержимое секций правится своими формами (block-*), сюда не приходит.
//
// Каталог типов блоков объявлен в shared/types/pageBuilder.types.shared.ts, но
// импортировать его значением сюда нельзя: каталог data собирается поштучно
// build-seeds.mjs, спецификаторы не переписываются, и '@shared/...' в проде не
// разрешится. Поэтому берём отсюда только тип — он стирается при сборке, — а
// Record<BlockFormId, …> заставляет компилятор потребовать подпись для каждого
// типа из каталога: забыть новый блок здесь не выйдет.
const blockTitles: Record<BlockFormId, I18nString> = {
  'block-hero': { ru: 'Баннер', en: 'Hero' },
  'block-about': { ru: 'О разделе', en: 'About' },
  'block-logos': { ru: 'Логотипы', en: 'Logos' },
  'block-committee': { ru: 'Слайдер персон (с фоном)', en: 'People slider (bg)' },
  'block-person-list': { ru: 'Слайдер персон (без фона)', en: 'People slider (no bg)' },
  'block-list-strings': { ru: 'Список строк', en: 'List of strings' },
  'block-about-cards': { ru: 'О разделе с цифрами', en: 'About with figures' },
  'block-gallery': { ru: 'Галерея', en: 'Gallery' },
}

const blockOptions: I18nSelectOption[] = Object.entries(blockTitles).map(([value, title]) => ({
  value,
  title,
}))

// Семейство страницы: направление (/directions/...) или архив прошедшего
// сезона (/archive/ГОД). Меняет смысл поля page: у архива slug — это год
const familyOptions: I18nSelectOption[] = [
  { value: 'directions', title: { ru: 'Направление (/directions/…)', en: 'Direction (/directions/…)' } },
  { value: 'archive', title: { ru: 'Архив (/archive/ГОД)', en: 'Archive (/archive/YEAR)' } },
]

const initionalValues = {
  family: 'directions',
  page: '',
  name: emptyLocalized(),
  isShow: true,
  sections: [] as { sectionId: string; name: { ru: string; en: string }; formId: string }[],
}

export const pageMainFormConfig: I18nFormConfig<typeof initionalValues> = {
  id: 'page-main',
  type: 'form',
  name: { ru: 'Страница', en: 'Page' },
  fields: [
    {
      type: 'select',
      label: { ru: 'Раздел сайта', en: 'Site section' },
      placeholder: { ru: 'Выберите раздел', en: 'Select a section' },
      field: 'family',
      options: { options: familyOptions },
      cols: 6,
    },
    {
      type: 'input',
      label: { ru: 'Адрес страницы (slug)', en: 'Page address (slug)' },
      placeholder: {
        ru: 'about — это /directions/about; для архива — год, например 2025',
        en: 'about — that is /directions/about; for archive — a year, e.g. 2025',
      },
      field: 'page',
      options: { type: 'text' },
      cols: 6,
    },
    {
      type: 'checkbox',
      label: { ru: 'Опубликована', en: 'Published' },
      field: 'isShow',
      options: { value: true },
      cols: 6,
    },
    localizedField('name', { ru: 'Название (для меню админки)', en: 'Name (for the admin menu)' }, true),
    {
      type: 'array',
      label: { ru: 'Секции страницы', en: 'Page sections' },
      field: 'sections',
      arrayItem: [
        localizedField('name', { ru: 'Название секции (для меню)', en: 'Section name (for the menu)' }),
        {
          type: 'select',
          label: { ru: 'Тип блока', en: 'Block type' },
          placeholder: { ru: 'Выберите тип', en: 'Select a type' },
          field: 'formId',
          options: { options: blockOptions },
          cols: 6,
        },
        {
          // Ключ секции. Пустой соберётся из названия при сохранении; менять его
          // у сохранённой секции нельзя — сервер видит только итоговый манифест
          // и примет переименование за «удалил одну секцию, добавил другую»,
          // уведя содержимое в неиспользуемые
          type: 'input',
          label: { ru: 'Ключ секции (не менять)', en: 'Section key (do not change)' },
          placeholder: { ru: 'Заполнится сам', en: 'Filled automatically' },
          field: 'sectionId',
          options: { type: 'text' },
          cols: 6,
        },
      ],
    },
  ],
  initionalValues,
}
