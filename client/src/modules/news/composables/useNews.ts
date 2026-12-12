import { computed, ref } from 'vue'
import { useQuery, keepPreviousData } from '@tanstack/vue-query'

import { newsApi } from '../news.api'
import { useLocale } from '@/shared/composables/useLocale'
import type { GetNewsQuery } from '@shared/types'

// Лента новостей: страница /news целиком и первые limit карточек на главной.
// Сервер уже отдаёт только опубликованные (isShow + дата наступила) и
// отсортированные — новые сверху.
export function useNews(query?: GetNewsQuery) {
  const { lang } = useLocale()

  // «Показать ещё» растит limit шагом в стартовое значение: 8 → 16 → 24.
  // Перезапрашиваем срез целиком, а не склеиваем страницы руками: у каждого
  // размера свой кэш, и после F5 или смены языка список сходится сам.
  // Без limit (весь список) догружать нечего — шаг 0, кнопки не будет.
  const pageSize = Number(query?.limit) > 0 ? Number(query?.limit) : 0
  const limit = ref(pageSize)

  const params = computed<GetNewsQuery>(() => ({
    ...query,
    lang: lang.value,
    ...(limit.value > 0 && { limit: limit.value }),
  }))

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['news', params],
    queryFn: () => newsApi.fetchList(params.value),
    // Уже показанные карточки остаются на экране, пока грузится следующая порция
    placeholderData: keepPreviousData,
  })

  const news = computed(() => data.value?.news ?? [])
  // Всего опубликованных, а не длина выдачи — по нему и считаем «Показать ещё»
  const count = computed(() => data.value?.count ?? 0)

  // Приехало меньше, чем есть всего, — значит есть что догружать
  const hasMore = computed(() => pageSize > 0 && news.value.length < count.value)
  // Первая загрузка — это isLoading со скелетоном, здесь только догрузка порции
  const isLoadingMore = computed(() => isFetching.value && !isLoading.value)

  const loadMore = () => {
    if (!hasMore.value || isLoadingMore.value) return
    limit.value += pageSize
  }

  return { news, count, isLoading, isLoadingMore, hasMore, loadMore, error, refetch }
}
