import type { I18nFormConfig, I18nFormField } from '../../seeds.types'
import type { Footer } from '@shared/types/form/pages'

const emptyColumn = (): Footer.FooterLinkColumn => ({ title: "", links: [] })

const initionalValues: Footer.InitionalValues = {
  nav: emptyColumn(),
  festival: emptyColumn(),
  info: emptyColumn(),
  social: []
}

// Галочка «в новой вкладке» стоит у каждой ссылки: часть пунктов ведёт наружу
// (соцсети, документы), часть — внутрь сайта, и решает это редактор, а не код
const blankField: I18nFormField = {
  type: "checkbox",
  label: { ru: "В новой вкладке", en: "New tab" },
  field: "blank",
  options: { value: true },
  cols: 3
}

const navLinkItem: I18nFormField[] = [
  {
    type: "input",
    label: { ru: "Название", en: "Title" },
    placeholder: { ru: "Введите название", en: "Enter title" },
    field: "title",
    options: { type: "text", required: true },
    cols: 4
  },
  {
    type: "input",
    label: { ru: "Ссылка", en: "Link" },
    placeholder: { ru: "Введите ссылку", en: "Enter link" },
    field: "url",
    options: { type: "text", required: true },
    cols: 5
  },
  blankField
]

// Три колонки ссылок отличаются только полем и подписью — состав полей один
const linkColumn = (field: string, label: { ru: string; en: string }): I18nFormField => ({
  type: "object",
  label,
  field,
  fieldsList: [
    {
      type: "input",
      label: { ru: "Заголовок", en: "Title" },
      placeholder: { ru: "Введите заголовок", en: "Enter title" },
      field: "title",
      options: { type: "text" }
    },
    {
      type: "array",
      label: { ru: "Ссылки", en: "Links" },
      field: "links",
      arrayItem: navLinkItem
    }
  ]
})

const socialItem: I18nFormField[] = [
  {
    type: "select",
    label: { ru: "Иконка", en: "Icon" },
    placeholder: { ru: "Выберите иконку", en: "Select icon" },
    field: "icon",
    options: {
      options: [
        { value: "vk", title: "VK" },
        { value: "tg", title: "Telegram" },
        { value: "didya_maior", title: "MAX" }
      ]
    },
    cols: 4
  },
  {
    type: "input",
    label: { ru: "Ссылка", en: "Link" },
    placeholder: { ru: "Введите URL", en: "Enter URL" },
    field: "url",
    options: { type: "url", required: true },
    cols: 5
  },
  blankField
]

export const footerFormConfig: I18nFormConfig<Footer.InitionalValues> = {
  id: "footer",
  type: "page",
  name: { ru: "Подвал", en: "Footer" },
  fields: [
    linkColumn("nav", { ru: "Навигация", en: "Navigation" }),
    linkColumn("festival", { ru: "Фестиваль", en: "Festival" }),
    linkColumn("info", { ru: "Информация", en: "Information" }),
    {
      type: "array",
      label: { ru: "Социальные сети", en: "Social networks" },
      field: "social",
      arrayItem: socialItem
    }
  ],
  initionalValues
}
