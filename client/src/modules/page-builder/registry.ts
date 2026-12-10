import type { Component } from 'vue'
import type { BlockFormId } from '@shared/types'

import BlockHero from './section/BlockHero.vue'
import BlockAbout from './section/BlockAbout.vue'
import BlockLogos from './section/BlockLogos.vue'
import BlockPersonList from './section/person-list/BlockPersonList.vue'
import BlockListStrings from './section/BlockListStrings.vue'
import BlockAboutCards from './section/BlockAboutCards.vue'
import BlockGallery from './section/BlockGallery.vue'
import BlockCommittee from './section/BlockCommittee.vue'

// Чем рисуется блок, выбранный редактором. Ключ — formId из каталога
// (shared/types/pageBuilder.types.shared.ts), он же id формы блока в CMS.
//
// Record<BlockFormId, Component> держит реестр полным: добавили тип в каталог —
// компилятор потребует компонент здесь, и в селекте админки не появится блок,
// которому нечем нарисоваться.
//
// Реестр один на все семейства страниц: второй таблицы компонентов нет и не
// нужно — семейство описывается манифестом разрешённых formId (variants/), а
// рисуется теми же компонентами. Данные всем приезжают одинаковые — сервер
// отдаёт блок с уже выбранным языком.
export const BLOCK_COMPONENTS: Record<BlockFormId, Component> = {
  'block-hero': BlockHero,
  'block-about': BlockAbout,
  'block-logos': BlockLogos,
  'block-committee': BlockCommittee,
  'block-person-list': BlockPersonList,
  'block-list-strings': BlockListStrings,
  'block-about-cards': BlockAboutCards,
  'block-gallery': BlockGallery,
}

// Строкой из базы, а не ключом каталога: тип блока мог исчезнуть из кода, пока
// страница на него ссылается. Такой блок пропускается, а не роняет страницу.
export function resolveBlockComponent(formId: string): Component | null {
  const component = BLOCK_COMPONENTS[formId as BlockFormId]

  if (!component && import.meta.env.DEV) {
    console.warn(`[blocks] Неизвестный тип блока "${formId}" — секция не отрисована`)
  }

  return component ?? null
}
