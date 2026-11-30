// common/auth/auth.types.ts
import type { AuthUser, UserBase } from '@shared/types'
export type {LoginRequest, LoginResponse, RegistrationDto, AuthUser} from '@shared/types'

export interface ResponseRegister {
  accessToken: string
  emailSent: boolean
}

// Имя в токене не носим: права решают только roles, а анкетные поля читаются
// из БД по _id. Что лежит в payload — см. getAccessAndRefreshTokens
export interface PayloadAccess extends Pick<UserBase, 'email' | 'roles' | '_id'> {
  type: 'access'
  uuid: string
}

export interface PayloadRefresh extends Pick<UserBase, '_id'> {
  type: 'refresh'
  uuid: string
  remember: boolean
}

export interface BodyLogin { 
  email: string
  password: string
  rememberMe?: boolean 
}

export type { ChangePasswordDto } from '@shared/types/auth.types.shared'