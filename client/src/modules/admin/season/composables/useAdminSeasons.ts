import { useI18n } from 'vue-i18n'
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query'

import { adminSeasonsApi } from '../admin.seasons.api'
import { useShowPopup } from '@/shared/components/Popup/useShowPopup'
import { isFetcherError, isConflict } from '@/shared/api'

const LIST_KEY = ['admin-seasons']

export function useAdminSeasons() {
  const queryClient = useQueryClient()
  const { t } = useI18n()
  const { addSuccessPopup, addErrorPopup } = useShowPopup()

  const { data: state, isLoading } = useQuery({
    queryKey: LIST_KEY,
    queryFn: () => adminSeasonsApi.fetchState(),
  })

  const invalidate = () => queryClient.invalidateQueries({ queryKey: LIST_KEY })

  // 409 — единственная понятная оператору ошибка (смена уже идёт);
  // остальные показываем общим текстом. Повтор того же targetYear
  // безвреден — операция на сервере идемпотентна
  const { mutate: changeSeason, isPending } = useMutation({
    mutationFn: (targetYear: number) => adminSeasonsApi.change(targetYear),
    onSuccess: (result) => {
      invalidate()
      addSuccessPopup(t('admin.seasons.changeSuccess', { year: result.currentYear }))
    },
    onError: (err: unknown) => {
      if (isFetcherError(err) && isConflict(err)) addErrorPopup(t('admin.seasons.busyPopup'))
      else addErrorPopup(t('admin.seasons.changeError'))
    },
  })

  return { state, isLoading, changeSeason, isPending }
}
