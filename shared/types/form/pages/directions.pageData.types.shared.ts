import type { PageData } from '../form.types.shared'
import type { AchievementItem } from './home.pageData.types.shared'

// Типы данных блоков конструктора страниц (коллекция pages, семейство
// 'directions'). Форма каждого блока (seeds data/forms/blocks/*.form.ts)
// после схлопывания языка отдаёт объект этих типов — его блок-компонент читает
// из data секции. Состав и порядок блоков на странице задаёт редактор
// в админке конструктора; здесь описана только форма данных одного блока.

// ===== hero =====

export type DirectionFeature = {
  icon: string          // имя из IconName (client/src/shared/ui/BaseIcon.vue)
  title: string
}

// Кнопка баннера направления. Поля оформления необязательны: редактор
// добавляет пункт массива пустым объектом (FormGenerator), цвет и вариант в нём
// появляются только после выбора в селекте — компонент подставляет умолчание.
export type DirectionHeroButton = {
  title: string
  url: string
  color?: 'primary' | 'accent'
  variant?: 'filled' | 'outline'
  isHide?: boolean
}

export type DirectionHeroPageData = {
  title: string
  isShow: boolean
  id: string
  eyebrow: string       // надпись над заголовком
  features: DirectionFeature[]
  buttons: DirectionHeroButton[]
}

export type DirectionHeroData = PageData<DirectionHeroPageData>

// ===== about =====

export type DirectionDocument = {
  title: string
  file: string
}

export type DirectionContact = {
  role: string
  name: string
  phone: string
  email: string
}

// Плашка справа: картинка выступает за её границы, поэтому положение и масштаб
// вынесены в контент — под каждую картинку они свои. text — надпись поверх
// плашки, рисуется через v-dompurify-html, так что в нём допустим <br>.
export type DirectionAboutImage = {
  text: string
  url: string
  scale: string         // масштаб картинки в %; строка — так отдаёт форма
  top: number           // сдвиг сверху, px
  right: number         // сдвиг справа, px
}

export type DirectionAboutPageData = {
  title: string
  isShow: boolean
  id: string
  description: string   // HTML из quill
  image: DirectionAboutImage
  documents: DirectionDocument[]  // пусто — блок документов не рисуется
  contactsTitle: string
  contacts: DirectionContact[]    // пусто — блок контактов не рисуется
}

export type DirectionAboutData = PageData<DirectionAboutPageData>

// ===== logos =====

// Карточка логотипа: имя, картинка, ссылка, масштаб. В book_sib тип алиасил
// тип карточки организаторов (один компонент на обе сетки); в ядре страницы
// организаторов нет — тип инлайнен, алиас вернётся с продуктовыми страницами (P-09).
export type DirectionLogoItem = {
  name: string
  image: string
  link: string
  scale: string
}

export type DirectionLogosPageData = {
  title: string
  isShow: boolean
  id: string
  limit: string         // сколько показать до «Показать ещё»; строка — так отдаёт форма
  list: DirectionLogoItem[]
}

export type DirectionLogosData = PageData<DirectionLogosPageData>

// ===== PersonList =====


export type PersonListMember = {
  image: string
  name: {
    last: { ru: string, en: string},
    first: { ru: string, en: string},
    middle: { ru: string,en: string }
  }
  description: { ru: string, en: string}
}
export type DirectionPersonListPageData = {
  title: string
  isShow: boolean
  id: string
  members: PersonListMember[]
}


export type DirectionPersonListData = PageData<DirectionPersonListPageData>

// ===== ListStrings =====

// Сетка текстовых карточек в две колонки с «Показать ещё»: перечни однотипных
// пунктов без картинок. Элемент — объект, а не строка: массив формы состоит из
// объектов с полями, title после схлопывания языка приходит строкой.
export type ListStringsItem = {
  title: string
  link?: string         // пусто — карточка просто текст, без ссылки
}

export type BlockListStringsPageData = {
  title: string
  isShow: boolean
  id: string
  limit: string         // сколько показать до «Показать ещё»; строка — так отдаёт форма
  list: ListStringsItem[]
}

export type BlockListStringsData = PageData<BlockListStringsPageData>

// ===== AboutCards =====

// Текст слева, справа сетка карточек-цифр (AchievementItem): карточка
// AchievementCard и её тип переиспользуются из главной.
export type BlockAboutCardsPageData = {
  title: string
  isShow: boolean
  id: string
  description: string   // HTML из quill; пусто — колонка текста не рисуется
  cards: AchievementItem[]
}

export type BlockAboutCardsData = PageData<BlockAboutCardsPageData>

// ===== Gallery =====

export type GalleryImage = {
  url: string
  alt: string
}

// Раскладка задана вёрсткой (циклом по 6: 6-3-3 / 3-3-6 из 12 колонок),
// редактор задаёт только набор и порядок картинок.
export type BlockGalleryPageData = {
  title: string         // необязателен — без него секция рисуется без шапки
  isShow: boolean
  id: string
  images: GalleryImage[]
}

export type BlockGalleryData = PageData<BlockGalleryPageData>
