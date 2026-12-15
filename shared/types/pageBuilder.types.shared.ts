import type { JsonObject } from './json.type.shared'
import type { Lang, LocalizedString } from './form'

// Коллекция pages — страницы, которые редактор собирает из блоков.
//
// Отличия от коллекции content, из-за которых заведена отдельная коллекция:
//   - состав и порядок секций задаёт редактор, а не вёрстка страницы;
//   - языки лежат внутри полей ({ ru, en }), а не двумя документами на секцию,
//     поэтому структуру физически нельзя рассинхронизировать между ru и en.
//
// В коллекции два вида документов, различаются полем type:
//   'main'    — сама страница: slug, подпись, манифест секций (их состав и порядок);
//   'section' — содержимое одной секции, документ на секцию.
//
// Манифест хранит только ссылки, данные лежат в документах секций. Так правка
// одной секции не трогает соседние, а состав страницы виден одним документом.
//
// ПЕРЕНОСЕ ИЗ book_sib (C-12): каталог блоков сокращён до 8 типов ядра —
// block-faq/block-voting/block-applications/block-nominations вернутся с
// продуктовыми карточками (P-03/P-08/P-09). Семейство 'archive' и
// ARCHIVE_PAGE_SLUG_RE перенесены карточкой C-24 (Q-C12-2: архивы — ядро).

// ===== Каталог типов блоков =====

// Единственный список типов блоков. Из него растут три вещи:
//   - опции селекта в форме страницы (server/src/seeds/data/forms/pages/page-main.form.ts),
//   - реестр компонентов на клиенте (client/src/modules/page-builder/registry.ts),
//   - id формы блока в коллекции formConfigs (сид block-<тип>.form.ts).
//
// Ключ каталога и есть formId: второго имени у типа блока намеренно нет — иначе
// пришлось бы держать соответствие «тип ↔ форма» ещё где-то. Оба потребителя
// объявлены как Record<BlockFormId, …>, поэтому забытый тип — ошибка компиляции,
// а не пустое место в интерфейсе.
export const BLOCK_FORM_IDS = [
  'block-hero',
  'block-about',
  'block-logos',
  'block-committee',
  'block-person-list',
  'block-list-strings',
  'block-about-cards',
  'block-gallery',
] as const

export type BlockFormId = (typeof BLOCK_FORM_IDS)[number]

export function isBlockFormId(value: unknown): value is BlockFormId {
  return typeof value === 'string' && (BLOCK_FORM_IDS as readonly string[]).includes(value)
}

// ===== Семейства страниц =====

// Семейство — к какому разделу сайта относится страница. До этой фичи
// конструктор обслуживал только направления, поэтому у старых документов поля
// family нет: оно читается как 'directions' (?? 'directions' на каждом месте
// чтения, миграция не нужна — поле допишется при первом пересохранении).
//
// Строковые значения совпадают с клиентскими variant-метами (meta.variant,
// PAGE_VARIANTS) намеренно: family (БД, сервер) = variant (роутер, клиент) —
// один и тот же строковый ключ.
export const PAGE_FAMILIES = ['directions', 'archive'] as const

export type PageFamily = (typeof PAGE_FAMILIES)[number]

export function isPageFamily(value: unknown): value is PageFamily {
  return typeof value === 'string' && (PAGE_FAMILIES as readonly string[]).includes(value)
}

// Для family 'archive' slug обязан быть 4-значным годом (/^\d{4}$/): адрес
// архивной страницы — /archive/ГОД. Проверяет сервис модуля pages.
export const ARCHIVE_PAGE_SLUG_RE = /^\d{4}$/

// ===== Документ 'main' =====

// Ссылка на секцию в манифесте. Содержимого здесь нет — только чем секция
// является (formId) и как называется в боковом меню админки.
export interface PageSectionRef {
  sectionId: string       // ключ секции внутри страницы, задаёт редактор при создании
  name: LocalizedString   // подпись в боковом меню, на публичную страницу не идёт
  formId: BlockFormId
}

export interface PageMainData {
  name: LocalizedString   // подпись страницы в боковом меню
  isShow: boolean         // false — страница есть в админке, но публично 404
  sections: PageSectionRef[]
}

// page вынесен из data наверх: это ключ, по которому ищутся секции, часть URL
// и уникальный индекс. Остальное редактируемое лежит в data и целиком
// описывается формой page-main.
export interface PageMainBase<IdType = string> {
  _id: IdType
  type: 'main'
  page: string
  family: PageFamily    // у документов, созданных до фичи, поля нет — читается как 'directions'
  data: PageMainData
  createdAt: number
  updatedAt: number
}

// ===== Документ 'section' =====

// Секция, выпавшая из манифеста, не удаляется, а помечается этим индексом.
// Данные переживают удаление блока: вернул секцию с тем же sectionId — контент
// на месте. Публичная выдача такие секции не отдаёт, админка показывает их
// отдельным списком «неиспользуемые».
export const ORPHAN_INDEX = -1

export interface PageSectionBase<IdType = string> {
  _id: IdType
  type: 'section'
  page: string
  sectionId: string
  // Дублирует formId из манифеста. Нужен именно здесь: когда секция вернулась в
  // манифест после удаления, старого манифеста уже нет, и сравнить тип
  // воскрешаемого документа больше не с чем.
  formId: BlockFormId
  index: number
  data: JsonObject        // структура задана формой блока, языки внутри полей
  createdAt: number
  updatedAt: number
}

// ===== Публичная выдача =====

// Язык уже выбран: сервер прошёл по data и заменил каждое { ru, en } строкой.
// Поэтому блок-компоненту приезжает ровно тот же плоский объект, что и у секций
// из коллекции content, и один компонент работает в обоих механизмах.
export interface PublicPageSection {
  sectionId: string
  formId: BlockFormId
  data: JsonObject
}

export interface PublicPage {
  page: string
  name: string
  sections: PublicPageSection[]
}

export interface GetPageQuery {
  lang?: Lang
  family?: PageFamily    // страница ищется по slug как раньше, но при несовпадении семейства — 404
}

// ===== DTO админки =====

export interface CreatePageDto {
  page: string
  family?: PageFamily    // не задано — 'directions'
  data: PageMainData
}

export interface UpdatePageDto {
  page?: string
  family?: PageFamily    // смена семейства — структурная операция (как смена slug), только pages:write
  data?: PageMainData
}

export interface UpdateSectionDto {
  data: JsonObject
}
