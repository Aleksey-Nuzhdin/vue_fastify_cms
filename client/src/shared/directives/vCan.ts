import { watchEffect, type Directive, type WatchStopHandle } from 'vue'
import { useAuthStore } from '@/modules/auth'
import { canAccess, type AccessRule } from '@shared/constants'

/**
 * v-can="'storage:write'" — ключ таблицы ACCESS
 * v-can="['contentCurator']"   — сырой список ролей
 *
 * ВАЖНО, чем директива отличается от v-if:
 *
 * 1. Она СКРЫВАЕТ элемент, а не убирает из DOM. Вынуть узел из-под патчинга
 *    Vue директива корректно не может: vnode остаётся, и повторный показ
 *    ломается. Поэтому содержимое монтируется — его onMounted и useQuery
 *    отработают, запросы уйдут.
 * 2. Отсюда правило: v-can — для дешёвых элементов интерфейса (кнопки,
 *    ссылки, пункты меню). Для блоков, которые не должны монтироваться и
 *    ходить в сеть, берите v-if="can('key')" из usePermissions.
 * 3. Это про UX, а не про безопасность: скрытый элемент остаётся в разметке.
 *    Настоящая проверка — на сервере, в authRoleGuard.
 */

// Стопы эффектов держим в WeakMap, а не полем на элементе: DOM-узел не
// мусорится служебными свойствами и подбирается сборщиком вместе с записью
const stops = new WeakMap<HTMLElement, WatchStopHandle>()

function apply(el: HTMLElement, allowed: boolean) {
  if (allowed) {
    el.style.removeProperty('display')
    el.removeAttribute('aria-hidden')
    el.removeAttribute('inert')
  } else {
    el.style.setProperty('display', 'none', 'important')
    el.setAttribute('aria-hidden', 'true')
    // inert убирает скрытое из таба и из дерева доступности
    el.setAttribute('inert', '')
  }
}

function bind(el: HTMLElement, rule: AccessRule) {
  stops.get(el)?.()

  const authStore = useAuthStore()

  // Собственный эффект нужен потому, что хуки директивы вызываются только при
  // рендере родителя: без него меню не обновится после логина, пока что-нибудь
  // не заставит AdminLayout перерисоваться
  const stop = watchEffect(() => apply(el, canAccess(authStore.roles, rule)))

  stops.set(el, stop)
}

export const vCan: Directive<HTMLElement, AccessRule> = {
  mounted: (el, binding) => bind(el, binding.value),
  updated: (el, binding) => {
    if (binding.value !== binding.oldValue) bind(el, binding.value)
  },
  unmounted: (el) => {
    stops.get(el)?.()
    stops.delete(el)
  },
}

// Типизация глобальной директивы, чтобы vue-tsc понимал v-can в шаблонах
declare module 'vue' {
  interface GlobalDirectives {
    vCan: typeof vCan
  }
}
