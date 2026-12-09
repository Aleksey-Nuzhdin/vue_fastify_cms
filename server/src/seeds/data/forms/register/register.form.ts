import type { I18nFormConfig } from '../../../seeds.types'
import type { Register } from '@shared/types/form/pages'

const initionalValues: Register.InitionalValues = {
  email: "",
  password: "",
  lastName: "",
  firstName: "",
  middleName: "",
  organization: "",
  phone: "",
  city: "",
  website: "",
}

// Порядок полей = порядок в макете: сетка FormGenerator из 12 колонок,
// cols: 6 на каждое поле даёт две колонки, поля идут построчно.
// Пароль в макете не нарисован — он последний, чтобы не ломать пары.
export const registerFormConfig: I18nFormConfig<Register.InitionalValues> = {
  id: "register",
  name: { ru: "Регистрация", en: "Registration" },
  type: "form",
  fields: [
    {
      type: "input",
      label:'',
      placeholder: { ru: "Фамилия", en: "Last name" },
      field: "lastName",
      options: {
        type: "text",
        required: true
      },
      cols: 6,
    },
    {
      type: "input",
      label:'',
      placeholder: { ru: "Имя", en: "First name" },
      field: "firstName",
      options: {
        type: "text",
        required: true
      },
      cols: 6,
    },
    {
      type: "input",
      label:'',
      placeholder: { ru: "Отчество", en: "Middle name" },
      field: "middleName",
      options: {
        type: "text",
      },
      cols: 6,
    },
    {
      type: "input",
      label:'',
      placeholder: { ru: "Организация", en: "Organization" },
      field: "organization",
      options: {
        type: "text",
      },
      cols: 6,
    },
    {
      type: "input",
      label:'',
      placeholder: { ru: "Телефон", en: "Phone" },
      field: "phone",
      options: {
        type: "tel",
        required: true
      },
      cols: 6,
    },
    {
      type: "input",
      label:'',
      placeholder: { ru: "Email", en: "Email" },
      field: "email",
      options: {
        type: "email",
        required: true
      },
      cols: 6,
    },
    {
      type: "input",
      label:'',
      placeholder: { ru: "Город", en: "City" },
      field: "city",
      options: {
        type: "text",
        required: true
      },
      cols: 6,
    },
    {
      type: "input",
      label:'',
      placeholder: { ru: "Сайт", en: "Website" },
      field: "website",
      options: {
        type: "url",
      },
      cols: 6,
    },
    {
      type: "input",
      label:'',
      placeholder: { ru: "Пароль", en: "Password" },
      field: "password",
      options: {
        type: "password",
        required: true
      },
      cols: 6,
    },
  ],
  initionalValues
}
