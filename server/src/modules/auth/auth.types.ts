// common/auth/auth.types.ts
import { UserRole } from '../users/users.types'
import type { AuthUser, UserBase } from '@shared/types'
export type {LoginRequest, LoginResponse, RegistrationDto, AuthUser} from '@shared/types'

export interface ResponseRegister {
  accessToken: string
  emailSent: boolean
}

export interface PayloadAccess extends Pick<UserBase, 'name' | 'email' | 'role' | '_id'> {
  type: 'access'
  uuid: string
  // TODO(C-02): при многоролевости payload перейдёт на roles[], role исчезнет;
  // до этого guard собирает массив из единственной role (см. authRole.guard.ts)
  roles?: UserRole[]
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