import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/modules/auth'
import { canAccess, canEditPage, canEditContent, type AccessRule } from '@shared/constants'
import type { UserRole } from '@shared/types'

/**
 * Проверка прав в компонентах. Правило — либо ключ таблицы ACCESS
 * (`can('storage:write')`, с автокомплитом), либо сырой список ролей
 * (`can(['contentCurator'])`) для разовых мест, под которые ключ заводить незачем.
 *
 * Кого пускает правило — целиком в canAccess (shared/constants/access):
 * admin проходит всё, кроме помеченного ['superAdmin'].
 */
export function usePermissions() {
  const authStore = useAuthStore()
  if (!authStore.isAuth) authStore.init()

  const { user, isAuth, isLoading } = storeToRefs(authStore)

  const roles = computed<UserRole[]>(() => user.value?.roles ?? [])

  // Функция, а не computed: вызов в шаблоне идёт внутри render-эффекта,
  // который сам подписывается на roles.value — реактивность сохраняется
  const can = (rule: AccessRule) => canAccess(roles.value, rule)

  // Для случаев вне рендера: watch, передача в проп
  const canRef = (rule: MaybeRefOrGetter<AccessRule>) =>
    computed(() => canAccess(roles.value, toValue(rule)))

  const isAdmin = computed(() => canAccess(roles.value, []))
  const isSuperAdmin = computed(() => roles.value.includes('superAdmin'))
  const hasRole = (role: UserRole) => roles.value.includes(role)

  // Права на конкретный документ там, где один раздел админки обслуживает
  // и «свои», и «чужие» документы (PAGE_ACCESS / CONTENT_ACCESS)
  const canPage = (page: string) => canEditPage(roles.value, page)
  const canContent = (id: string, type: string) => canEditContent(roles.value, id, type)

  return { roles, isAuth, isLoading, can, canRef, isAdmin, isSuperAdmin, hasRole, canPage, canContent }
}
