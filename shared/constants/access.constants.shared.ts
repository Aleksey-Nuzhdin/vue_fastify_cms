import type { UserRole } from './user.constants.shared'
import type { PageFamily } from '../types/pageBuilder.types.shared'

// Единственное место, где описано «кто куда допущен». Ключ — именованное действие,
// значение — роли, которым оно разрешено СВЕРХ admin.
//
// Правила чтения таблицы:
//   ['contentCurator'] — куратор контента, а также admin и superAdmin (они проходят всегда)
//   []                 — только admin и superAdmin
//   ['superAdmin']     — только superAdmin; закрыто в том числе для admin
//   ['superAdmin', 'seasonCurator'] — ЗАКРЫТЫЙ список: проходят только роли,
//                        названные в нём; admin закрыт, если не назван явно.
//                        Так выражается «эта роль + superAdmin, но НЕ админ»
//
// admin и superAdmin намеренно не перечисляются в списках: их проход зашит
// в canAccess, иначе каждая строка таблицы начиналась бы с 'admin'.
// Исключение — закрытые списки: в них admin называется явно, когда нужен.
//
// Ключи вида '<раздел>:panel' открывают раздел админки (роут и пункт меню),
// но не дают править в нём всё подряд: что именно доступно внутри, решают
// PAGE_ACCESS / CONTENT_ACCESS ниже и проверки в сервисах
export const ACCESS = {
  // Админка
  'admin:panel': ['contestCurator', 'fairCurator', 'contentCurator', 'seasonCurator'],

  // Пользователи. Куратор конкурса только смотрит — ему нужно видеть, кто
  // подал заявку. Править анкеты и раздавать роли — админ
  'users:read': ['contestCurator'],
  'users:write': [],
  'users:delete': [],
  'users:manageRoles': [],
  // Выдать роль superAdmin может только сам superAdmin — иначе admin поднял бы
  // себе права и запреты вида ['superAdmin'] ничего не значили бы. Тот же ключ
  // защищает и обратное: снять роли с superAdmin или удалить его
  'users:grantSuperAdmin': ['superAdmin'],
  // То же для seasonCurator: роль даёт смену сезона (архивация + очистка
  // данных), выдача — только superAdmin
  'users:grantSeasonCurator': ['superAdmin'],
  // Admin-CRUD пользователей (ядро VFC): /all, /create, /update, /delete
  'users:panel': [],

  // Хранилище. Поля «файл» в формах выбирают файл отсюда, поэтому хранилище
  // нужно всем, кто правит контент с картинками и документами
  'storage:read': ['fairCurator', 'contentCurator'],
  'storage:write': ['fairCurator', 'contentCurator'],
  'storage:panel': ['fairCurator', 'contentCurator'],

  // Контент (коллекция content). Тексты страниц — только админ; справочники
  // открыты куратору контента, но правит он лишь справочники программы
  'pagesData:write': [],
  'lists:panel': ['contentCurator'],
  'lists:write': [],
  'lists:program': ['contentCurator'],

  // Конструктор страниц. Раздел открыт куратору ярмарки, но внутри ему видна
  // только его страница; создавать, удалять страницы и менять slug — админ
  'pages:panel': ['fairCurator'],
  'pages:write': [],
  'pages:fair': ['fairCurator'],

  // Сезон конкурса. Раздел открыт seasonCurator, но кнопки смены года —
  // закрытый список: superAdmin и seasonCurator, admin не проходит (операция
  // архивирует и очищает данные — ошибки админа здесь слишком дороги)
  'season:panel': ['seasonCurator'],
  'season:manage': ['superAdmin', 'seasonCurator'],

  // Сущности программы фестиваля
  'events:write': ['contentCurator'],
  'guests:write': ['contentCurator'],
  'news:write': ['contentCurator'],

  // Заявки. Куратор конкурса правит заявку целиком (анкета, поля публикации,
  // обложки, статус) и удаляет её
  'applications:read': ['contestCurator'],
  'applications:write': ['contestCurator'],
  'applications:delete': ['contestCurator'],

  // Доклады (модуль reports ядра VFC). panel — раздел админки (GET /all),
  // write — правка/удаление чужих докладов, moderate — модерация:
  // видеть чужие доклады и менять их статус
  'reports:panel': [],
  'reports:write': [],
  'reports:moderate': [],

  // Служебные страницы (/test, /guard)
  'dev:sandbox': ['superAdmin'],
} as const satisfies Record<string, readonly UserRole[]>

export type AccessKey = keyof typeof ACCESS

// Проверять можно как по ключу таблицы, так и сырым списком ролей —
// второе для разовых мест, под которые заводить ключ избыточно.
export type AccessRule = AccessKey | readonly UserRole[]

const resolveRule = (rule: AccessRule): readonly UserRole[] =>
  typeof rule === 'string' ? ACCESS[rule] : rule

export function canAccess(
  userRoles: readonly UserRole[] | undefined | null,
  rule: AccessRule,
): boolean {
  const roles = userRoles ?? []

  if (roles.includes('superAdmin')) return true

  const allowed = resolveRule(rule)

  // Помечено superAdmin — закрытый список: проходят только роли, названные
  // в нём (superAdmin отсечён строкой выше и проходит всегда). admin закрыт,
  // если не назван явно — так выражаются правила вида «эта роль, но не админ»
  if (allowed.includes('superAdmin')) return allowed.some(role => roles.includes(role))

  if (roles.includes('admin')) return true

  return allowed.some(role => roles.includes(role))
}

// Обратная проекция таблицы: «что умеет роль». Нужна, чтобы на вопрос о
// полномочиях роли отвечала одна функция, а не grep по проекту.
export const accessKeysOfRole = (role: UserRole): AccessKey[] =>
  (Object.keys(ACCESS) as AccessKey[]).filter(key => canAccess([role], key))

// ===== Доступ к отдельным документам =====
//
// Конструктор страниц и коллекция content обслуживают одним эндпоинтом все
// документы сразу, поэтому ключа на роуте мало: решение «можно ли этот
// документ» принимается по его slug / id. Привязка строковая — если админ
// переименует slug, привязанная к нему роль потеряет к странице доступ.
//
// Заготовки: пусто в ядре VFC. Карта slug → ключ появится вместе с
// продуктовыми страницами (каскад 2), список id справочников — с тонкой
// раздачей прав в контент-модуле.

// slug страницы конструктора → ключ, дающий её править сверх pages:write
export const PAGE_ACCESS: Partial<Record<string, AccessKey>> = {}

// id документа content → ключ, дающий его править сверх общего правила
export const CONTENT_ACCESS: Partial<Record<string, AccessKey>> = {}

// family — семейство страницы конструктора. Для 'archive' проходит каждый,
// кому открыт раздел конструктора (pages:panel): архивные страницы правят все,
// у кого есть доступ к конструктору страниц (решение владельца), PAGE_ACCESS
// на них не действует. Без аргумента — прежняя логика.
export function canEditPage(
  userRoles: readonly UserRole[] | undefined | null,
  page: string,
  family?: PageFamily,
): boolean {
  if (canAccess(userRoles, 'pages:write')) return true
  if (family === 'archive') return canAccess(userRoles, 'pages:panel')
  const key = PAGE_ACCESS[page]
  return key !== undefined && canAccess(userRoles, key)
}

// type — тип документа content: 'page' (секции страниц) правится по
// pagesData:write, всё прочее (справочники) — по lists:write
export function canEditContent(
  userRoles: readonly UserRole[] | undefined | null,
  id: string,
  type: string,
): boolean {
  if (canAccess(userRoles, type === 'page' ? 'pagesData:write' : 'lists:write')) return true
  const key = CONTENT_ACCESS[id]
  return key !== undefined && canAccess(userRoles, key)
}
