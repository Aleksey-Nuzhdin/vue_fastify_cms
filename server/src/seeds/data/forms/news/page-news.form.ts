import type { I18nFormConfig } from '../../../seeds.types'

// Форма страницы «Новости» в /admin/pages-data. Списка новостей здесь нет —
// он в коллекции news и редактируется в /admin/news (news.form.ts).
const initionalValues = {
  title: "",
  id: "",
}

export const pageNewsFormConfig: I18nFormConfig<typeof initionalValues> = {
  id: "news",
  type: "page",
  page: "news",
  name: { ru: "Новости", en: "News" },
  fields: [
    {
      type: "input",
      label: { ru: "Заголовок", en: "Title" },
      placeholder: { ru: "Введите заголовок", en: "Enter title" },
      field: "title",
      options: { type: "text" },
      cols: 6
    },
    {
      type: "input",
      label: { ru: "Якорь секции (id)", en: "Section anchor (id)" },
      placeholder: { ru: "Введите id", en: "Enter id" },
      field: "id",
      options: { type: "text" },
      cols: 6
    },
  ],
  initionalValues
}
