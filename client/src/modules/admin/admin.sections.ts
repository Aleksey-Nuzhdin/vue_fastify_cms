import type { AccessKey } from '@shared/constants'

// Разделы админки в порядке меню. Один список на меню (AdminLayout) и на
// вход в /admin: туда пускаем в первый раздел, доступный пользователю, —
// у кураторов он у каждого свой, и фиксированный редирект уводил бы их
// в чужой раздел и обратно по цепочке roleRedirect.
//
// access здесь и в meta роута обязан совпадать: меню показывает пункт по
// тому же ключу, по которому роутер пустит в раздел
export interface AdminSection {
  name: string
  path: string
  titleKey: string
  access: AccessKey
}

export const ADMIN_SECTIONS: readonly AdminSection[] = [
  { name: 'admin-pages-data', path: '/admin/pages-data', titleKey: 'nav.pagesData', access: 'pagesData:write' },
  { name: 'admin-pages', path: '/admin/pages', titleKey: 'nav.pages', access: 'pages:panel' },
  { name: 'admin-lists', path: '/admin/lists', titleKey: 'nav.lists', access: 'lists:panel' },
  { name: 'admin-news', path: '/admin/news', titleKey: 'nav.news', access: 'news:write' },
  { name: 'admin-files', path: '/admin/files', titleKey: 'nav.files', access: 'storage:read' },
  { name: 'admin-reports', path: '/admin/reports', titleKey: 'nav.reports', access: 'reports:panel' },
  // users:read, а не users:panel: раздел грузит список reader-роутом
  // (/users/list), а запись сервер отсекает сам — куратор конкурса видит анкеты
  { name: 'admin-users', path: '/admin/users', titleKey: 'nav.users', access: 'users:read' },
  // Сезон — редкая и опасная операция (архивация данных), поэтому в конце
  // меню. Раздел открыт admin+ (season:panel), кнопки — закрытый список
  // season:manage (superAdmin и seasonCurator)
  { name: 'admin-season', path: '/admin/season', titleKey: 'nav.season', access: 'season:panel' },
]
