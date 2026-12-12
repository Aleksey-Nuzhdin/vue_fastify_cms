import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query'

import { adminNewsApi } from '../admin.news.api'
import { useShowPopup } from '@/shared/components/Popup/useShowPopup'
import { isFetcherError, isConflict } from '@/shared/api'
import type { CreateNewsDto, UpdateNewsDto } from '@shared/types'

const LIST_KEY = ['admin-news']

export function useAdminNews() {
  const queryClient = useQueryClient()
  const { t } = useI18n()
  const { addSuccessPopup, addErrorPopup } = useShowPopup()

  const { data, isLoading, error } = useQuery({
    queryKey: LIST_KEY,
    queryFn: () => adminNewsApi.fetchList(),
  })

  const news = computed(() => data.value?.news ?? [])

  const invalidate = () => queryClient.invalidateQueries({ queryKey: LIST_KEY })

  // Занятый id — единственная ошибка, которую редактор может исправить сам,
  // поэтому показываем её отдельным текстом, а не общим «не удалось сохранить»
  const reportError = (err: unknown) => {
    if (isFetcherError(err) && isConflict(err)) return addErrorPopup(t('admin.news.idTaken'))
    addErrorPopup(t('admin.news.saveError'))
  }

  const { mutate: createNews, isPending: isCreating } = useMutation({
    mutationFn: (payload: CreateNewsDto) => adminNewsApi.create(payload),
    onSuccess: () => {
      invalidate()
      addSuccessPopup(t('admin.news.saveSuccess'))
    },
    onError: reportError,
  })

  const { mutate: updateNews, isPending: isUpdating } = useMutation({
    mutationFn: ({ mongoId, payload }: { mongoId: string; payload: UpdateNewsDto }) =>
      adminNewsApi.update(mongoId, payload),
    onSuccess: () => {
      invalidate()
      addSuccessPopup(t('admin.news.saveSuccess'))
    },
    onError: reportError,
  })

  const { mutate: deleteNews, isPending: isDeleting } = useMutation({
    mutationFn: (mongoId: string) => adminNewsApi.delete(mongoId),
    onSuccess: () => {
      invalidate()
      addSuccessPopup(t('admin.news.deleteSuccess'))
    },
    onError: () => addErrorPopup(t('admin.news.deleteError')),
  })

  return {
    news,
    isLoading,
    error,
    createNews,
    updateNews,
    deleteNews,
    isSaving: computed(() => isCreating.value || isUpdating.value),
    isDeleting,
  }
}
