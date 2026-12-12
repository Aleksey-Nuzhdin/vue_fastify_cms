import { fetcher } from '@/shared/api'
import type { Lang } from '@shared/types/form'
import type { GetNewsQuery, NewsPublic, ResponseNewsList } from '@shared/types'

export const newsApi = {
  fetchList: (query: GetNewsQuery = {}): Promise<ResponseNewsList> =>
    fetcher.get('/news/list', { query }),

  fetchById: (id: string, lang?: Lang): Promise<NewsPublic> =>
    fetcher.get(`/news/item/${id}`, { query: { lang } }),
}
