import type { Lang, ContentType } from '@shared/types/form'
import { ContentRepository } from "./content.repository"
import type { PageDataDto } from "./content.types"
import type { PayloadAccess } from '../auth/auth.types'
import { canEditContent } from '@shared/constants'
import { notFoundError, forbiddenError, validationError } from '../../common/errors'

export function createContentService(repo: ContentRepository) {
  return {
    getPageDataList: (query: { lang: Lang }) => repo.getPageDataList(query),
    getPageDataById: (id: string, lang: Lang) => repo.getPageDataById(id, lang),
    getPageDataByPage: (page: string, lang: Lang) => repo.getPageDataByPage(page, lang),
    getFormConfigList: (lang: Lang, type?: ContentType) => repo.getConfigList(lang, type),
    getFormConfigById: (id: string, lang: Lang, type?: ContentType) => repo.getConfigById(id, lang, type),
    // Эндпоинт один на все документы content, поэтому доступ решается по
    // самому документу: куратору контента открыты справочники программы,
    // остальное — админу (см. CONTENT_ACCESS)
    updatePageData: async (id: string, dto: PageDataDto, performedBy: PayloadAccess) => {
      const existing = await repo.getPageDataByObjectId(id)
      if (!existing) throw notFoundError('Page', id)

      if (!canEditContent(performedBy.roles, existing.id, existing.type)) {
        throw forbiddenError('Access denied: content')
      }

      const data = dto?.data
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw validationError('Content data must be an object')
      }

      return repo.updatePageData(id, data)
    },
  }
}

export type ContentService = ReturnType<typeof createContentService>
