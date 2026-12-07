// Тип ролей живёт рядом с рантайм-значением USER_ROLES в shared/constants.
// Здесь — реэкспорт, чтобы UserRole оставался доступен из @shared/types.
import type { UserRole } from '../constants/user.constants.shared'
export type { UserRole }

export interface UserBase<IdType = string> {
  _id: IdType
  email: string
  password: string
  // Набор ролей, а не одна: права суммируются. Пустой массив = обычный
  // пользователь. Что даёт каждая роль — в ACCESS (shared/constants)
  roles: UserRole[]
  avatar:string
  // Анкета участника. Набор и порядок полей — из макета формы регистрации;
  // та же форма показывается в профиле и в админке. ФИО хранится тремя
  // полями, а не одной строкой: где нужно целиком — склеивается на месте
  // (см. fullName в users.service.ts).
  lastName: string       // обязательное, input text
  firstName: string      // обязательное, input text
  middleName: string     // input text
  organization: string   // input text
  phone: string          // обязательное, input tel (маска)
  city: string           // обязательное, input text
  website: string        // input url
}

// Для создания (без служебных полей)
export interface CreateUserDto extends Omit<UserBase, '_id'> {}

// Для обновления (все поля опциональны)
export type UpdateUserDto = Omit<Partial<CreateUserDto>, '_id' | 'email'>

export type UsersSort = 'newest' | 'oldest'

export type GetUsersQuery = Partial<{
  // Поиск по ФИО: хранимого поля name нет, строка матчится на любую из
  // трёх частей имени (см. findList в users.repository.ts)
  name: string,
  email: string,
  phone: string,
  organization: string,
  // Год регистрации (по createdAt, UTC)
  year: number,
  // Порядок по дате регистрации; по умолчанию — newest
  sort: UsersSort,
  skip: number,
  limit: number,
}>

export type ReturnUser<T = string> = Omit<UserBase<T>, 'password'>

export type ReturnUserList<T> = {
  list: T[],
  count: number
}
