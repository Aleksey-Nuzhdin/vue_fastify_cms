
import { UsersRepository } from './users.repository'
import { notFoundError, conflictError, validationError, forbiddenError } from '../../common/errors'
import { canAccess, USER_ROLES } from '@shared/constants'
import type { AccessKey, UserRole } from '@shared/constants'
import { buildUpdate } from '../../common/utils/buildUpdate'
import { normalizePhone, normalizeWebsite } from '../../common/utils/user.normalize'
import type { ObjectId } from 'mongodb'
import type { FastifyRedis } from '@fastify/redis'
import { revokeUserTokens } from '../../common/utils/revokeUserTokens'

import bcrypt from 'bcrypt'

import type { 
  CreateUserPayload,
  CreateUserData,
  UpdateUserPayload, 
  UpdateUserData, 
  ReturnUser, 
  GetUsersQuery 
} from './users.types'
import type { PayloadAccess } from '../auth/auth.types'


export function toPublicUser(u: ReturnUser<ObjectId | string>): ReturnUser<string> {
  return {
    _id: u._id.toString(),
    email: u.email,
    roles: u.roles,
    avatar: u.avatar,
    lastName: u.lastName,
    firstName: u.firstName,
    middleName: u.middleName,
    organization: u.organization,
    phone: u.phone,
    city: u.city,
    website: u.website,
  }
}

// ФИО одной строкой. Хранимого поля name нет — склеиваем там, где имя нужно
// целиком (письма, карточки, автозаполнение автора доклада)
export function fullName(u: Pick<ReturnUser, 'lastName' | 'firstName' | 'middleName'>): string {
  return [u.lastName, u.firstName, u.middleName].filter(Boolean).join(' ')
}


const normalizeEmail = (email?:string) => (email ?? '').trim().toLowerCase()

// Назначать роли вправе только admin/superAdmin ('users:manageRoles'), но
// защищённые роли «над admin» выдаёт исключительно superAdmin: иначе админ
// выписал бы себе роль, которая по семантике canAccess стоит над ним, и
// запреты вида ['superAdmin', 'seasonCurator'] перестали бы что-либо значить.
// Возвращает null = «роли не меняем» (buildUpdate такое поле отбрасывает).

// Роль → ключ, дающий её выдать. Тот же ключ защищает и обратное: снять
// защищённую роль или удалить её обладателя (см. assertCanTouchProtectedRoles)
const PROTECTED_ROLES: Partial<Record<UserRole, AccessKey>> = {
  superAdmin: 'users:grantSuperAdmin',
  seasonCurator: 'users:grantSeasonCurator',
}

function sanitizeRoles(requested: UserRole[] | undefined, performedBy: PayloadAccess): UserRole[] | null {
  if( !requested || !canAccess(performedBy.roles, 'users:manageRoles') ) return null

  for (const [role, grantKey] of Object.entries(PROTECTED_ROLES)) {
    if( requested.includes(role as UserRole) && !canAccess(performedBy.roles, grantKey) ){
      throw forbiddenError(`Access denied: ${role} role`)
    }
  }

  const roles = [...new Set(requested)]
    .filter((role): role is UserRole => (USER_ROLES as readonly string[]).includes(role))

  return roles.length ? roles : null
}

// Пользователя с защищённой ролью трогает только обладатель её ключа:
// без этого admin не мог бы выдать роль, но мог бы снять её или удалить
// такого пользователя — и «только superAdmin» опустело бы задним числом
function assertCanTouchProtectedRoles(target: { roles: UserRole[] }, performedBy: PayloadAccess) {
  for (const [role, grantKey] of Object.entries(PROTECTED_ROLES)) {
    if( target.roles.includes(role as UserRole) && !canAccess(performedBy.roles, grantKey) ){
      throw forbiddenError(`Access denied: ${role} user`)
    }
  }
}

const sameRoles = (a: UserRole[], b: UserRole[]) =>
  a.length === b.length && a.every(role => b.includes(role))

export function createUsersService(repo: UsersRepository, redis: FastifyRedis) {
  return {
    getAll: async () =>{

      const list = await repo.findAll()

      return list.map( el => toPublicUser(el) )

    },

    getById: async (id: string) => {
      const user = await repo.findById(id)
      if( !user ) throw notFoundError('User', id)

      return toPublicUser(user)
    },

    findList: async (params: GetUsersQuery)=>{
      const {list, count} = (await repo.findList(params))[0]
      return { 
        count,
        list: list.map( el => toPublicUser(el) ),
      }
    },

    getRegistrationYears: () => repo.findRegistrationYears(),

    create: async (data: CreateUserPayload, performedBy: PayloadAccess ) => {
      const email = normalizeEmail(data.email)

      if( !email ) throw validationError('Invalid email')
      if( !data.password ) throw validationError('Password is required')

      const existing = await repo.findByEmail(email)
      if( existing ) throw conflictError('Email already exists')

      const hashPassword = await bcrypt.hash(data.password, 12)

      const roles = sanitizeRoles(data.roles, performedBy) ?? ['user']

      const createUser:CreateUserData = {
        ...data,
        email,
        roles,
        password: hashPassword,
        phone: normalizePhone(data.phone),
        website: normalizeWebsite(data.website),
      }

      const createdUser = await repo.create(createUser)

      if( !createdUser ) throw conflictError('User not created')
    
      return toPublicUser(createdUser)
    },

    update: async (id: string, data: UpdateUserPayload, performedBy: PayloadAccess) => {
      const user = await repo.findById(id)
      if( !user ) throw notFoundError('User', id)

      //Проверяем, достаточно ли прав для редактирования
      const roles = sanitizeRoles(data.roles, performedBy)
      const rolesChanged = roles !== null && !sameRoles(roles, user.roles)
      if( rolesChanged ) assertCanTouchProtectedRoles(user, performedBy)

      //Если хватает прав на чужие профили или редактирует сам себя, то можно поменять
      if( !(canAccess(performedBy.roles, 'users:write') || performedBy._id === id) ){
        throw forbiddenError('Access denied')
      }

      // null — «поле не меняем», поэтому нормализуем только присланное
      const res = buildUpdate<UpdateUserData>({
        roles: roles ?? null,
        lastName: data.lastName?.trim() ?? null,
        firstName: data.firstName?.trim() ?? null,
        middleName: data.middleName?.trim() ?? null,
        organization: data.organization?.trim() ?? null,
        phone: data.phone === undefined ? null : normalizePhone(data.phone),
        city: data.city?.trim() ?? null,
        website: data.website === undefined ? null : normalizeWebsite(data.website),
      })

      const userUpdated = await repo.update(id, res)

      if( !userUpdated ) throw conflictError('User not updated')

      // Роли зашиты в JWT: без отзыва пользователь жил бы со старыми правами
      // до истечения токена. Выкидываем все его сессии — войдёт заново уже
      // с новыми ролями
      if( rolesChanged ) await revokeUserTokens(redis, id)
      
      return toPublicUser(userUpdated)
    },

    delete: async (id: string, performedBy: PayloadAccess) => {
      const user = await repo.findById(id)
      if( !user ) throw notFoundError('User', id)

      assertCanTouchProtectedRoles(user, performedBy)
      await revokeUserTokens(redis, id)

      return repo.delete(id)
    },
  }
}

export type UsersService = ReturnType<typeof createUsersService>