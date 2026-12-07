import type { JsonGuard } from '../../json.type.shared'
import type { PageData as Page } from '../form.types.shared'
import type { UserRole } from '../../user.types.shared'

export type ProfilePageData = {
  infoMessage:"Какое-то сообщение для юзера"
}

export type PageData = Page<ProfilePageData>

export interface InitionalValues {
  _id: string
  roles: UserRole[]
  lastName: string
  firstName: string
  middleName: string
  organization: string
  phone: string
  email: string
  city: string
  website: string
}
type _guard = JsonGuard<InitionalValues>