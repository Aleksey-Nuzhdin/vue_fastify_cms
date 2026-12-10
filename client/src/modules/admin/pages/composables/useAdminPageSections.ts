import { computed, type Ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query'

import { adminPagesApi } from '../admin.pages.api'
import { useShowPopup } from '@/shared/components/Popup/useShowPopup'
import type { JsonObject } from '@shared/types/json.type.shared'

// Содержимое одной секции. Секция рождается на сервере при сохранении страницы,
// поэтому запрос включается только когда в манифесте уже есть её ключ.
export function useAdminPageSection(page: Ref<string>, sectionId: Ref<string | null>) {
  const queryClient = useQueryClient()
  const { t } = useI18n()
  const { addSuccessPopup, addErrorPopup } = useShowPopup()

  const isSelected = computed(() => !!page.value && !!sectionId.value)

  const { data: section, isLoading } = useQuery({
    queryKey: ['admin-page-section', page, sectionId],
    queryFn: () => adminPagesApi.fetchSection(page.value, sectionId.value!),
    enabled: isSelected,
  })

  const { mutate: saveSection, isPending: isSaving } = useMutation({
    mutationFn: ({ mongoId, data }: { mongoId: string; data: JsonObject }) =>
      adminPagesApi.updateSection(mongoId, { data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-page-section', page, sectionId] })
      // Публичную страницу читает usePageBuilder — без сброса правка не появилась
      // бы до перезагрузки
      queryClient.invalidateQueries({ queryKey: ['pageBuilder'] })
      addSuccessPopup(t('admin.pages.saveSuccess'))
    },
    onError: () => addErrorPopup(t('admin.pages.saveError')),
  })

  return { section, isLoading, saveSection, isSaving }
}

// Секции, выпавшие из манифеста. Не удаляются вместе с блоком: вернул секцию с
// тем же ключом — содержимое на месте. Здесь их можно убрать насовсем.
export function useAdminPageOrphans(page: Ref<string>) {
  const queryClient = useQueryClient()
  const { t } = useI18n()
  const { addSuccessPopup, addErrorPopup } = useShowPopup()

  const { data, isLoading } = useQuery({
    queryKey: ['admin-page-orphans', page],
    queryFn: () => adminPagesApi.fetchOrphans(page.value),
    enabled: computed(() => !!page.value),
  })

  const orphans = computed(() => data.value ?? [])

  const { mutate: deleteOrphan, isPending: isDeleting } = useMutation({
    mutationFn: (mongoId: string) => adminPagesApi.deleteSection(mongoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-page-orphans', page] })
      addSuccessPopup(t('admin.pages.deleteSuccess'))
    },
    onError: () => addErrorPopup(t('admin.pages.deleteError')),
  })

  return { orphans, isLoading, deleteOrphan, isDeleting }
}
