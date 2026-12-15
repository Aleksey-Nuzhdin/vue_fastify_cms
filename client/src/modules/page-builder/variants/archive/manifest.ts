import type { BlockFormId } from '@shared/types'

// Какие типы блоков разрешены на страницах архива (/archive/ГОД).
//
// В отличие от направлений, список НЕ исчерпывающий: три блока исключены,
// потому что читают живые данные текущего сезона и на архивной странице
// показывали бы ложь:
//   block-voting       — опрашивает живой /api/votes/state
//   block-applications — опрашивает живой /api/applications/state
//   block-nominations  — рендерит живой справочник 'section' (номинации
//                        текущего сезона)
//
// В ядре каталог — 8 типов: block-faq вернётся с продуктом, живые блоки
// сезона — с P-03/P-08 и в этот манифест не попадут. Пока список совпадает с
// DIRECTIONS_BLOCKS и ничего не отсекает — штатно.
//
// Этот манифест — третья линия защиты: до него опции селекта фильтрует
// админка (UX), а сохранение манифеста с запрещённым блоком отклоняет
// сервер (safety). Захочется номинаций на архивной странице — делай
// снапшот-версию блока, не включай живую.
export const ARCHIVE_BLOCKS: readonly BlockFormId[] = [
  'block-hero',
  'block-about',
  'block-logos',
  'block-committee',
  'block-person-list',
  'block-list-strings',
  'block-about-cards',
  'block-gallery',
]
