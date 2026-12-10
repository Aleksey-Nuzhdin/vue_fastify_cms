import type { I18nFormConfig } from '../../../seeds.types'

// Поле называется items, а не sections: так его читает OptionListData
// (shared/types/form/form.types.shared.ts) и композабл useOptionList — тот же
// контракт у всех справочников. В сиде section.content.ts лежит ровно items.
const initionalValues = {
  items: [] as { value: string; title: string }[]
}

export const pageSectionFormConfig: I18nFormConfig<typeof initionalValues> = {
  id: "section",
  type: "content",
  // group в сайдбаре админки: все справочники живут в одной группе
  page: "lists",
  name: { ru: "Секции", en: "Sections" },
  fields: [
    {
      type: "array",
      label: { ru: "Секции", en: "Sections" },
      field: "items",
      arrayItem: [
        {
          type: "input",
          label: { ru: "Заголовок", en: "Title" },
          placeholder: { ru: "Введите заголовок", en: "Enter title" },
          field: "title",
          options: { type: "text" },
          cols: 8,
        },{
          type: "input",
          label: { ru: "Уникальный id", en: "Id" },
          placeholder: { ru: "Укажите уникальный id", en: "Enter id" },
          field: "value",
          options: { type: "text", required: true },
          cols: 4
        }
      ]
    }
  ],
  initionalValues
}
