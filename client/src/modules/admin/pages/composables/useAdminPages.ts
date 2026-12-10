import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query'

import { adminPagesApi } from '../admin.pages.api'
import { useShowPopup } from '@/shared/components/Popup/useShowPopup'
import { isFetcherError, isConflict } from '@/shared/api'
import type { CreatePageDto, UpdatePageDto } from '@shared/types'

const LIST_KEY = ['admin-pages']

export function useAdminPages() {
  const queryClient = useQueryClient()
  const { t } = useI18n()
  const { addSuccessPopup, addErrorPopup } = useShowPopup()

  // Список отдаёт полные документы страниц — манифест секций приезжает вместе
  // с ними, поэтому боковое меню строится без дополнительных запросов
  const { data, isLoading, error } = useQuery({
    queryKey: LIST_KEY,
    queryFn: () => adminPagesApi.fetchList(),
  })

  const pages = computed(() => data.value ?? [])

  // Сохранение страницы меняет и её секции (сервер приводит документы к
  // манифесту), поэтому сбрасываем и их кеш, и кеш публичной страницы
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: LIST_KEY })
    queryClient.invalidateQueries({ queryKey: ['admin-page-section'] })
    queryClient.invalidateQueries({ queryKey: ['admin-page-orphans'] })
    queryClient.invalidateQueries({ queryKey: ['pageBuilder'] })
  }

  // Занятый slug — единственная ошибка, которую редактор исправит сам
  const reportError = (err: unknown) => {
    if (isFetcherError(err) && isConflict(err)) return addErrorPopup(t('admin.pages.slugTaken'))
    addErrorPopup(t('admin.pages.saveError'))
  }

  const { mutate: createPage, isPending: isCreating } = useMutation({
    mutationFn: (payload: CreatePageDto) => adminPagesApi.create(payload),
    onSuccess: () => {
      invalidate()
      addSuccessPopup(t('admin.pages.saveSuccess'))
    },
    onError: reportError,
  })

  const { mutate: updatePage, isPending: isUpdating } = useMutation({
    mutationFn: ({ mongoId, payload }: { mongoId: string; payload: UpdatePageDto }) =>
      adminPagesApi.update(mongoId, payload),
    onSuccess: () => {
      invalidate()
      addSuccessPopup(t('admin.pages.saveSuccess'))
    },
    onError: reportError,
  })

  const { mutate: deletePage, isPending: isDeleting } = useMutation({
    mutationFn: (mongoId: string) => adminPagesApi.delete(mongoId),
    onSuccess: () => {
      invalidate()
      addSuccessPopup(t('admin.pages.deleteSuccess'))
    },
    onError: () => addErrorPopup(t('admin.pages.deleteError')),
  })

  return {
    pages,
    isLoading,
    error,
    createPage,
    updatePage,
    deletePage,
    isSaving: computed(() => isCreating.value || isUpdating.value),
    isDeleting,
  }
}
