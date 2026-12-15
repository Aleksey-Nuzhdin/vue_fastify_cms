import type { BlockFormId } from '@shared/types'

import { DIRECTIONS_BLOCKS } from './directions/manifest'
import { ARCHIVE_BLOCKS } from './archive/manifest'

// Семейства страниц конструктора: имя из route.meta.variant → его манифест.
// Единственное место, которое знает о существовании семейств; всё остальное
// (BuilderPage, реестр) работает с любым из них одинаково.
//
// Имена совпадают со значениями family в БД (shared PAGE_FAMILIES)
// намеренно: family на сервере = variant на клиенте, один строковый ключ.
export const PAGE_VARIANTS = {
  directions: DIRECTIONS_BLOCKS,
  archive: ARCHIVE_BLOCKS,
} satisfies Record<string, readonly BlockFormId[]>

export type PageVariant = keyof typeof PAGE_VARIANTS

// null — «не фильтровать», а не «ничего не разрешено». Так ведёт себя и роут без
// meta.variant, и незнакомое имя семейства: страница рисует всё, что нашла в
// реестре, то есть ровно то же, что рисовала до появления манифестов.
//
// Выбор в пользу «пропускать всё» намеренный: забытая мета — опечатка в роуте, а
// не сигнал что-то скрыть, и отсекать по ней значило бы отдавать пустую страницу
// вместо рабочей. Отсутствие блока на странице заметить куда труднее, чем лишний.
export function resolveVariantBlocks(variant?: string): readonly BlockFormId[] | null {
  if (!variant) return null

  const blocks = PAGE_VARIANTS[variant as PageVariant]

  if (!blocks && import.meta.env.DEV) {
    console.warn(`[page-builder] Неизвестное семейство страниц "${variant}" — блоки не фильтруются`)
  }

  return blocks ?? null
}
