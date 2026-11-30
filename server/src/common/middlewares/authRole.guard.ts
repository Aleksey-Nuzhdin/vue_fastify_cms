import { FastifyRequest } from 'fastify'
import { unauthorizedError, forbiddenError } from './../../common/errors'
import { canAccess, type AccessKey, type AccessRule } from '@shared/constants'

// rule: ключ таблицы ACCESS, сырой список ролей или undefined (просто авторизация).
// Семантика доступа целиком в canAccess — здесь только аутентификация и отзыв токена.
export function authRoleGuard(rule?: AccessRule) {
  return async function (request: FastifyRequest) {
    try {
      await request.jwtVerify()
    } catch {
      throw unauthorizedError('JWT invalid or missing')
    }

    const user = request.user

    // Проверяем что это access токен, а не refresh
    if (user.type !== 'access') throw unauthorizedError('Invalid token')

    // TODO(C-02): до многоролевости JWT-поле — единственная role; после
    // перевода users на roles[] мост убрать, оставив только user.roles
    const roles = user.roles ?? (user.role ? [user.role] : [])

    // если что-то поменяли в sign()
    if (!user._id || !user.email || !roles.length || !user.uuid) throw unauthorizedError('Invalid token')

    // Отзыв: нет ключа в Redis → токен отозван (logout / logoutAll / смена пароля)
    const key = `user:${user._id}:token:access:${user.uuid}`
    if (!(await request.server.redis.exists(key))) throw unauthorizedError('Invalid token')

    // Правило не задано — достаточно авторизации. Проверяем именно на undefined:
    // пустой массив теперь значит «только admin», а не «всем авторизованным»
    if (rule === undefined) return

    if (!canAccess(roles, rule)) throw forbiddenError('Access denied: insufficient role')
  }
}

// Гард по именованному ключу — предпочтительный способ для новых мест
export const requireAccess = (key: AccessKey) => authRoleGuard(key)

// admin и superAdmin проходят любое правило, поэтому в списках их не пишем:
// [] — только они. Для кураторов и прочих ролей — requireAccess('ключ'),
// гардов «по роли» намеренно нет: права роли описывает таблица ACCESS
export const requireAuth = authRoleGuard()
export const requireAdmin = authRoleGuard([])

export const guardAuth = { preHandler: [requireAuth] }
export const guardAdmin = { preHandler: [requireAdmin] }
