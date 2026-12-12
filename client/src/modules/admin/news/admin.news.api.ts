import { fetcher } from '@/shared/api'
import type {
  NewsBase,
  GetNewsQuery,
  ResponseNewsAdminList,
  CreateNewsDto,
  UpdateNewsDto,
} from '@shared/types'

// Админка адресует новость по _id (ObjectId), публичные страницы — по id из URL
export const adminNewsApi = {
  fetchList: (query: GetNewsQuery = {}): Promise<ResponseNewsAdminList> =>
    fetcher.get('/news/admin/list', { query }),

  fetchById: (mongoId: string): Promise<NewsBase> =>
    fetcher.get(`/news/admin/item/${mongoId}`),

  create: (data: CreateNewsDto): Promise<NewsBase> =>
    fetcher.post('/news/admin/create', data),

  update: (mongoId: string, data: UpdateNewsDto): Promise<NewsBase> =>
    fetcher.patch(`/news/admin/update/${mongoId}`, data),

  delete: (mongoId: string): Promise<void> =>
    fetcher.delete(`/news/admin/delete/${mongoId}`),
}
