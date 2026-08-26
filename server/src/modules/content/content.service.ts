import type { Lang, ContentType } from '@shared/types/form'
import { ContentRepository } from "./content.repository"
import type { PageDataDto } from "./content.types"

export function createContentService(repo: ContentRepository) {
  return {
    getPageDataList: (query: { lang: Lang }) => repo.getPageDataList(query),
    getPageDataById: (id: string, lang: Lang) => repo.getPageDataById(id, lang),
    getPageDataByPage: (page: string, lang: Lang) => repo.getPageDataByPage(page, lang),
    getFormConfigList: (lang: Lang, type?: ContentType) => repo.getConfigList(lang, type),
    getFormConfigById: (id: string, lang: Lang, type?: ContentType) => repo.getConfigById(id, lang, type),
    updatePageData: (id: string, data: PageDataDto) => repo.updatePageData(id, data),
  }
}

export type ContentService = ReturnType<typeof createContentService>
