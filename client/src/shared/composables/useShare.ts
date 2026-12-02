import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import { useShowPopup } from '@/shared/components/Popup/useShowPopup'
import type { IconName } from '@/shared/ui/BaseIcon.vue'

/** Соцсети, у которых есть готовая share-ссылка */
export type ShareTarget = 'vk' | 'tg' | 'max'

/** Всё, что рисуется в блоке «Поделиться»: соцсети + копирование ссылки */
export type ShareAction = 'copy' | ShareTarget

/**
 * Что шарим. Все поля опциональны — без них уедет только ссылка на страницу.
 * image и path приходят относительными (как лежат в БД и в роутере),
 * абсолютными их делает сам композабл: соцсети принимают только полные URL.
 */
export interface ShareContent {
  title?: string
  description?: string
  image?: string
  path?: string // по умолчанию — адрес текущей страницы
}

/**
 * Пункт блока «Поделиться». href и action взаимоисключающие:
 * соцсети — обычная ссылка в новой вкладке, копирование — обработчик клика.
 * По наличию href шаблон и выбирает тег: <a> или <button>.
 */
export interface ShareLink {
  target: ShareAction
  label: string
  icon: 'share' | 'vk_outline' |  'tg_outline' |  'didya_maior_outline'
  href?: string
  action?: () => void
}

/** Относительный путь → абсолютный URL текущего домена */
const toAbsoluteUrl = (path: string) => new URL(path, window.location.origin).href

/**
 * Готовые share-ссылки соцсетей. Открывать обычным <a target="_blank">.
 * Значения кодируются автоматически.
 *
 * vk  — noparse=true: VK берёт превью из параметров ссылки, а не парсит
 *       страницу. Пока у SPA нет своих og-тегов, это единственный способ
 *       отдать правильный заголовок и картинку.
 * tg  — url + подпись перед ним.
 * max — параметр всего один (text), поэтому ссылку кладём внутрь сообщения.
 *       Экран шеринга есть на iOS, Android и в вебе; в десктопном
 *       приложении MAX не поддерживается.
 */
export function buildShareLink(
  target: ShareTarget,
  url: string,
  content: ShareContent = {},
): string {
  const { title = '', description = '', image } = content

  switch (target) {
    case 'vk': {
      const params = new URLSearchParams({ url, noparse: 'true' })
      if (title) params.set('title', title)
      if (description) params.set('description', description)
      if (image) params.set('image', toAbsoluteUrl(image))
      return `https://vk.com/share.php?${params.toString()}`
    }
    case 'tg':
      return `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`
    case 'max':
      return `https://max.ru/:share?text=${encodeURIComponent(title ? `${title}\n${url}` : url)}`
  }
}

/**
 * Блок «Поделиться» одним списком: копирование ссылки + соцсети.
 * Копирование показывает попап само, отдельный обработчик в странице не нужен.
 *
 * @example
 * const { shareLinks } = useShare(() => ({
 *   title: news.value?.title,
 *   description: news.value?.description,
 *   image: news.value?.images?.[0]?.image,
 * }))
 *
 * <component v-for="link in shareLinks" :key="link.target"
 *   :is="link.href ? 'a' : 'button'"
 *   :href="link.href" :target="link.href && '_blank'"
 *   :rel="link.href && 'noopener noreferrer'"
 *   :aria-label="link.label" @click="link.action?.()"
 * >
 *   <BaseIcon :name="link.icon" color="primary" />
 * </component>
 */
export function useShare(content: MaybeRefOrGetter<ShareContent> = {}) {
  const route = useRoute()
  const { t } = useI18n()
  const { addSuccessPopup, addErrorPopup } = useShowPopup()

  // path, а не fullPath: язык живёт в localStorage, и тащить в шаринг
  // случайные query/hash текущей вкладки незачем
  const shareUrl = computed(() => toAbsoluteUrl(toValue(content).path ?? route.path))

  // Сайт под https, поэтому navigator.clipboard есть всегда — ловим только
  // отказ браузера в разрешении на запись в буфер
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl.value)
      addSuccessPopup(t('common.share.copied'))
    } catch {
      addErrorPopup(t('common.share.copyError'))
    }
  }

  const shareLinks = computed<ShareLink[]>(() => {
    const data = toValue(content)
    return [
      { target: 'copy', label: t('common.share.copy'), icon: 'share', action: copyLink },
      { target: 'vk', label: 'VK', icon: 'vk_outline', href: buildShareLink('vk', shareUrl.value, data) },
      { target: 'tg', label: 'Telegram', icon: 'tg_outline', href: buildShareLink('tg', shareUrl.value, data) },
      { target: 'max', label: 'MAX', icon: 'didya_maior_outline', href: buildShareLink('max', shareUrl.value, data) },
    ]
  })

  return { shareUrl, shareLinks, copyLink }
}
