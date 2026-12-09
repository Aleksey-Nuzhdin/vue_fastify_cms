import type { JsonValue, JsonObject } from "./../json.type.shared";

// ===== i18n =====

export type Lang = 'ru' | 'en'
export const SUPPORTED_LANGS: Lang[] = ['ru', 'en']
export const DEFAULT_LANG: Lang = 'ru'

// Локализация по полю, а не блоком: { ru, en } лежит внутри самого поля.
// Так в форме админки RU и EN встают в одну строку (object + fieldsList + cols),
// а не двумя языковыми блоками, между которыми редактор ищет соответствия.
// Та же идея, что у I18nString в server/src/seeds/seeds.types.ts.
export type LocalizedString = Record<Lang, string>

// ===== Тип контента =====

// 'page'    — данные конкретной страницы (редактируются в админке, раздел «Страницы»)
// 'content' — данные, не привязанные к одной странице: списки для селектов,
//             информационные блоки (админка, раздел «Данные»)
// 'form'    — конфиг рабочей формы приложения (login, register, profile, reportCreate);
//             не редактируется в админке и в её списки не попадает
export type ContentType = 'page' | 'content' | 'form'

// ===== Form Configs (конфигурации форм для админки) =====

export type FormFieldType =
  'input' | 'select' | 'multi-select' | 'quill' | 'array' | 'object' | 'checkbox' | 'file' | 'select-file'
  | 'gallery'
export type InputType = 'text' | 'email' | 'password' | 'textarea' | 'number' | 'tel' | 'url'

export interface SelectOption {
  title: string
  value: string
}
export interface CheckboxOption {
  label: string
  value: string
}

// Базовые поля, общие для всех типов
interface BaseFormField {
  // type,
  field: string
  label?: string
  placeholder?: string
  errorText?: string
  cols?: number // для grid-раскладки (1-12) deff 12
}

interface BaseOptions {
  disabled?: boolean
  required?: boolean
  readonly?: boolean
}

// Конкретные типы полей

interface InputOptions extends BaseOptions {
  type: InputType
}
export interface InputFormField extends BaseFormField {
  type: 'input'
  options:InputOptions
}

interface FileOptions extends BaseOptions {
  // typeInputFile: 'select' | 'upload'
}
export interface FileFormField extends BaseFormField {
  type: 'file'
  options:FileOptions
}


interface SelectFileOptions extends BaseOptions {
  // typeInputFile: 'select' | 'upload'
}
export interface SelectFileFormField extends BaseFormField {
  type: 'select-file'
  options:SelectFileOptions
}


// Сетка картинок с превью и плиткой «+»: выбранное видно сразу, лишнее
// снимается крестиком. В отличие от select-file файлы здесь не берутся из
// CMS-хранилища, а загружаются на месте.
//
// Поле остаётся «тупым»: сеть — не его забота. modelValue — массив
// GalleryItem, где image это либо путь /upload/... (уже сохранено), либо
// blob:-ссылка на ещё не отправленный file. Загрузкой занимается страница,
// когда пользователь нажал «Сохранить»
export interface GalleryItem {
  image: string
  file?: File
}

interface GalleryOptions extends BaseOptions {
  max?: number  // сколько картинок влезает; больше — плитка «+» гаснет
}
export interface GalleryFormField extends BaseFormField {
  type: 'gallery'
  options?: GalleryOptions
}


interface SelectOptions extends BaseOptions {
  options: SelectOption[]
}
export interface SelectFormField extends BaseFormField {
  type: 'select'
  options:SelectOptions
}

export interface MultiSelectFormField extends BaseFormField {
  type: 'multi-select'
  options:SelectOptions
}


interface CheckboxOptions extends BaseOptions {
  value: string | boolean
}
export interface CheckboxFormField extends BaseFormField {
  type: 'checkbox'
  options: CheckboxOptions
}

interface QuillOptions extends BaseOptions {
  size:string
  detalis:string
}
export interface QuillFormField extends BaseFormField {
  type: 'quill'
  options?:QuillOptions
}

export interface ArrayFormField extends BaseFormField {
  type: 'array'
  arrayItem: FormField[] // вложенные поля для каждого элемента массива
}

export interface ObjectFormField extends BaseFormField {
  type: 'object'
  fieldsList: FormField[] // вложенные поля объекта
}

export type FormField =
    InputFormField
  | FileFormField
  | SelectFileFormField
  | GalleryFormField
  | SelectFormField
  | MultiSelectFormField
  | QuillFormField
  | CheckboxFormField
  | ArrayFormField
  | ObjectFormField

export interface FormConfig<T = unknown> {
  id: string
  lang?: Lang
  name: string
  type: ContentType
  page?: string     // к какой странице относится конфиг — дублирует PageData.page,
                    // чтобы админка группировала список секций без второго запроса
  initionalValues:T,
  fields: FormField[]
}

// ===== Pages (данные страниц) =====

export interface PageData<T extends JsonValue = JsonObject> {
  id: string
  lang?: Lang
  name: string
  type: ContentType // 'page' — данные страницы, 'content' — данные вне страниц
  page?: string     // к какой странице относится секция (только для type: 'page')
  hide?: boolean
  data: T // свободная структура, зависит от formConfig
}

// Данные списка-справочника (type:'content')
export interface OptionListData {
  items: SelectOption[]
}