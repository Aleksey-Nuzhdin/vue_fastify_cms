import type { JsonGuard } from '../../json.type.shared'
import type { PageData as Page } from '../form.types.shared'

export type RegisterPageData = {
  title: string
  description: string
  submitButton: string
  consentLink: string
  isShow: boolean
}
export type PageData = Page<RegisterPageData>

export interface InitionalValues {
  email: string
  password: string
  lastName: string
  firstName: string
  middleName: string
  organization: string
  phone: string
  city: string
  website: string
}
type _guard = JsonGuard<InitionalValues>