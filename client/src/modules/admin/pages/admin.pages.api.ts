import { fetcher } from '@/shared/api'
import type {
  PageMainBase,
  PageSectionBase,
  CreatePageDto,
  UpdatePageDto,
  UpdateSectionDto,
} from '@shared/types'

// Страница адресуется по _id, секция — парой page + sectionId: её _id админке
// взять неоткуда, в манифесте лежит только ключ. Обновление секции идёт уже по
// _id — он приезжает вместе с самим документом.
export const adminPagesApi = {
  fetchList: (): Promise<PageMainBase[]> =>
    fetcher.get('/pages/admin/list'),

  fetchById: (mongoId: string): Promise<PageMainBase> =>
    fetcher.get(`/pages/admin/item/${mongoId}`),

  create: (data: CreatePageDto): Promise<PageMainBase> =>
    fetcher.post('/pages/admin/create', data),

  update: (mongoId: string, data: UpdatePageDto): Promise<PageMainBase> =>
    fetcher.patch(`/pages/admin/update/${mongoId}`, data),

  delete: (mongoId: string): Promise<void> =>
    fetcher.delete(`/pages/admin/delete/${mongoId}`),

  fetchSection: (page: string, sectionId: string): Promise<PageSectionBase> =>
    fetcher.get(`/pages/admin/section/${page}/${sectionId}`),

  updateSection: (mongoId: string, data: UpdateSectionDto): Promise<PageSectionBase> =>
    fetcher.patch(`/pages/admin/section/update/${mongoId}`, data),

  deleteSection: (mongoId: string): Promise<void> =>
    fetcher.delete(`/pages/admin/section/delete/${mongoId}`),

  fetchOrphans: (page: string): Promise<PageSectionBase[]> =>
    fetcher.get(`/pages/admin/orphans/${page}`),
}
