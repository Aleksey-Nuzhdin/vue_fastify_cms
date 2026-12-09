import type { I18nFormConfig } from '../../../seeds.types'
import type { Profile } from '@shared/types/form/pages'

const initionalValues: Profile.InitionalValues = {
  lastName:"",
  firstName:"",
  middleName:"",
  organization:"",
  phone:"",
  email:"",
  city:"",
  website:"",
  _id:'',
  roles:['user'],
}

// Порядок полей — как в макете анкеты:
// Фамилия / Имя, Отчество / Организация, Телефон / Email, Город / Сайт.
// Звёздочку у обязательных рисует BaseInput по options.required.
// Эту же форму админка переиспользует для редактирования пользователя,
// дописывая в рантайме поле roles (AdminUserCard.vue).
export const profileFormConfig: I18nFormConfig<Profile.InitionalValues> = {
  id: "profile",
  name: { ru: "Профиль", en: "Profile" },
  type: "form",
  fields: [
    {
      type: "input",
      label: { ru: "Фамилия", en: "Last name" },
      placeholder: { ru: "Введите фамилию", en: "Enter your last name" },
      field: "lastName",
      cols: 6,
      options: {
        type: "text",
        required: true,
      }
    },
    {
      type: "input",
      label: { ru: "Имя", en: "First name" },
      placeholder: { ru: "Введите имя", en: "Enter your first name" },
      field: "firstName",
      cols: 6,
      options: {
        type: "text",
        required: true,
      }
    },
    {
      type: "input",
      label: { ru: "Отчество", en: "Middle name" },
      placeholder: { ru: "Введите отчество", en: "Enter your middle name" },
      field: "middleName",
      cols: 6,
      options: {
        type: "text",
      }
    },
    {
      type: "input",
      label: { ru: "Организация", en: "Organization" },
      placeholder: { ru: "Введите организацию", en: "Enter your organization" },
      field: "organization",
      cols: 6,
      options: {
        type: "text",
      }
    },
    {
      type: "input",
      label: { ru: "Телефон", en: "Phone" },
      placeholder: { ru: "Введите телефон", en: "Enter your phone" },
      field: "phone",
      cols: 6,
      options: {
        type: "tel",
        required: true,
      }
    },
    {
      type: "input",
      label: "Email",
      placeholder: { ru: "Введите свой email", en: "Enter your email" },
      field: "email",
      cols: 6,
      options: {
        type: "email",
        required: true,
        // Email — логин: меняется только через смену почты, не через профиль
        // (UpdateProfileDto его исключает)
        readonly: true
      }
    },
    {
      type: "input",
      label: { ru: "Город", en: "City" },
      placeholder: { ru: "Введите город", en: "Enter your city" },
      field: "city",
      cols: 6,
      options: {
        type: "text",
        required: true,
      }
    },
    {
      type: "input",
      label: { ru: "Сайт", en: "Website" },
      placeholder: { ru: "Введите адрес сайта", en: "Enter your website" },
      field: "website",
      cols: 6,
      options: {
        type: "url",
      }
    },
  ],
  initionalValues
}
