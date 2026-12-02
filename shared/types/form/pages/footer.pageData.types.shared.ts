import type { JsonGuard } from '../../json.type.shared'
import type { PageData as Page } from '../form.types.shared'

// blank — открывать ссылку в новой вкладке. Поле обязательное, а не
// опциональное: JsonGuard требует, чтобы каждое значение было JsonValue,
// а `boolean | undefined` под это не подходит
export type FooterNavLink = {
  title: string
  url: string
  blank: boolean
}

// Колонка ссылок подвала: заголовок + список. Одинаковая для всех трёх
// блоков (навигация, фестиваль, информация)
export type FooterLinkColumn = {
  title: string
  links: FooterNavLink[]
}

type FooterSocialItemIcon = 'tg' | 'vk' | 'didya_maior'

export type FooterSocialItem = {
  icon: FooterSocialItemIcon
  url: string
  blank: boolean
}

// Нижняя строка («Дизайн и разработка • ГПНТБ СО РАН» и год) в данные не входит:
// она зашита в AppFooter.vue — текст в локалях, год берётся из системной даты
export type FooterData = {
  nav: FooterLinkColumn
  festival: FooterLinkColumn
  info: FooterLinkColumn
  social: FooterSocialItem[]
}

export type PageData = Page<FooterData>

export interface InitionalValues {
  nav: FooterLinkColumn
  festival: FooterLinkColumn
  info: FooterLinkColumn
  social: FooterSocialItem[]
}

type _guard = JsonGuard<InitionalValues>
