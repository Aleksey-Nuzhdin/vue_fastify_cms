import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useQuery } from '@tanstack/vue-query'

import { newsApi } from '../news.api'
import { useLocale } from '@/shared/composables/useLocale'

// Одна новость для подстраницы /news/:id.
// Скрытая и ещё не опубликованная новость публично неотличимы от несуществующей —
// все три дают 404 (news.service.ts → findPublicById), поэтому повторять запрос незачем.
export function useNewsItem(id: MaybeRefOrGetter<string>) {
  const { lang } = useLocale()

  const newsId = computed(() => toValue(id))

  const { data: news, isLoading, error, refetch } = useQuery({
    queryKey: ['news-item', newsId, lang],
    queryFn: () => newsApi.fetchById(newsId.value, lang.value),
    enabled: computed(() => !!newsId.value),
    retry: false,
  })

  return { news, isLoading, error, refetch }
}
