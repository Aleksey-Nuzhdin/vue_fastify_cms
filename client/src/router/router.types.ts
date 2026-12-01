import 'vue-router'
import type { RouteLocationRaw } from 'vue-router'
import type { AccessRule } from '@shared/constants'

declare module 'vue-router' {
  interface RouteMeta {
    auth?: boolean
    guest?: boolean
    // Правило доступа: ключ таблицы ACCESS ('admin:panel') либо сырой список
    // ролей (['contentCurator']). Ключ отсутствует — роль не важна, достаточно
    // авторизации. Пустой массив значит «только admin и superAdmin»: admin
    // проходит любое правило, а закрыть что-то и от него можно лишь пометкой
    // ['superAdmin'] — см. canAccess в shared/constants/access
    access?: AccessRule
    // Куда уводить того, кто не прошёл по access. Наследуется из родительской meta,
    // если у роута нет своего. Без ключа — popup и возврат на предыдущую страницу.
    roleRedirect?: RouteLocationRaw
    title?: string
    theme?: 'primary' | 'accent'
  }
}
