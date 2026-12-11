import type { I18nFormConfig, I18nFormField } from '../../../seeds.types'

// type: 'form' — рабочая форма приложения, а не секция CMS.
// В админский раздел «Данные страниц» не попадает (тот тянет type=page);
// рендерит её редактор новостей админки — карточка C-19 (/admin/news).
//
// id = 'news-item', а не 'news': id конфигов уникальны по всей коллекции, а
// 'news' будет занят секцией страницы /news (CMS-обвязка ленты — тоже C-19).

// Локализованное поле: RU и EN по 6 колонок — встают в одну строку.
// Так редактор переводит на месте, а не заполняет два языковых блока подряд.
const localizedInput = (
  type: 'text' | 'textarea' = 'text',
  required = false,
): I18nFormField[] => [
  { type: 'input', field: 'ru', label: 'RU', cols: 6, options: { type, required } },
  { type: 'input', field: 'en', label: 'EN', cols: 6, options: { type } },
]

// publishedAt пустой: дату проставляет редактор при создании (сегодняшняя
// подставляется в AdminNewsPage). Формат строгий — DD.MM.YYYY, по нему считаются
// и порядок ленты, и «дата уже наступила» (server/src/common/utils/publishDate.ts)
const initionalValues = {
  id: '',
  images: [] as { image: string }[],
  publishedAt: '',
  readTime: 0,
  isShow: true,
  title: { ru: '', en: '' },
  description: { ru: '', en: '' },
  text: { ru: '', en: '' },
}

export const newsFormConfig: I18nFormConfig<typeof initionalValues> = {
  id: 'news-item',
  type: 'form',
  name: { ru: 'Новость', en: 'News item' },
  fields: [
    {
      type: 'object',
      field: 'title',
      label: { ru: 'Заголовок', en: 'Title' },
      fieldsList: localizedInput('text', true),
    },
    {
      // анонс: показывается в карточке списка и на главной, в тело не попадает
      type: 'object',
      field: 'description',
      label: { ru: 'Анонс для карточки', en: 'Card summary' },
      fieldsList: localizedInput('textarea'),
    },
    {
      type: 'input',
      field: 'id',
      label: { ru: 'Идентификатор в URL', en: 'URL id' },
      placeholder: {
        ru: 'Пусто — соберётся из заголовка',
        en: 'Leave empty — generated from the title',
      },
      cols: 6,
      options: { type: 'text' },
    },
    {
      // Отдельного виджета-календаря в проекте нет, поэтому обычная строка.
      // Формат обязателен: по нему считается сортировка и отложенная публикация
      type: 'input',
      field: 'publishedAt',
      label: { ru: 'Дата публикации', en: 'Publication date' },
      placeholder: { ru: 'ДД.ММ.ГГГГ', en: 'DD.MM.YYYY' },
      cols: 3,
      options: { type: 'text', required: true },
    },
    {
      type: 'input',
      field: 'readTime',
      label: { ru: 'Время чтения, мин.', en: 'Read time, min' },
      cols: 3,
      options: { type: 'number' },
    },
    {
      // Гасит новость независимо от даты: снятая галка прячет уже
      // опубликованную запись
      type: 'checkbox',
      field: 'isShow',
      label: { ru: 'Показывать на сайте', en: 'Show on site' },
      cols: 3,
      options: { value: true },
    },
    {
      // Первая картинка — обложка карточки, весь массив — слайдер на подстранице
      type: 'array',
      field: 'images',
      label: { ru: 'Изображения', en: 'Images' },
      arrayItem: [
        {
          type: 'select-file',
          field: 'image',
          label: { ru: 'Изображение', en: 'Image' },
          placeholder: { ru: 'Выберите изображение', en: 'Select an image' },
          options: {},
        },
      ],
    },
    {
      // quill занимает всю ширину независимо от cols — для тела новости это и нужно
      type: 'object',
      field: 'text',
      label: { ru: 'Текст новости', en: 'News text' },
      fieldsList: [
        { type: 'quill', field: 'ru', label: 'RU' },
        { type: 'quill', field: 'en', label: 'EN' },
      ],
    },
  ],
  initionalValues,
}
