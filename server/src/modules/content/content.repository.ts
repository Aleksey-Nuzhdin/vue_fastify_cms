import { Db, Collection } from 'mongodb'

import type { Lang, ContentType } from '@shared/types/form'
import type { PageDataDto, PageDataMongoDB, FormConfigMongoDB } from './content.types'
import { toObjectId } from '../../common/utils/toObjectId'



export function createContentRepository(db: Db) {
  const collectionPages: Collection<PageDataMongoDB> = db.collection('content')
  const collectionConfigs: Collection<FormConfigMongoDB> = db.collection('formConfigs')

  return {
    getPageDataList: (query: { lang: Lang }) => {
      const filter: any = { lang: query.lang }
      filter.hide = { $ne: true } // showHidden убран как admin-only параметр (SEC-9) — при необходимости вернуть см. историю
      return collectionPages.find(filter).toArray()
    },
    getPageDataById: (id: string, lang: Lang) => collectionPages.findOne({ id, lang }),
    // В рендер секций страницы идут только данные страниц; 'content' и 'form' — не контент страницы
    getPageDataByPage: (page: string, lang: Lang) =>
      collectionPages.find({ page, lang, type: 'page' }).toArray(),
    getConfigList: (lang: Lang, type?: ContentType) => {
      const filter: any = { lang }
      if (type != null) filter.type = type
      return collectionConfigs.find(filter).toArray()
    },
    getConfigById: (id: string, lang: Lang, type?: ContentType) => {
      const filter: any = { id, lang }
      if (type != null) filter.type = type
      return collectionConfigs.findOne(filter)
    },
    getPageDataByObjectId: (id: string) =>
      collectionPages.findOne({ _id: toObjectId(id, 'Page id') }),
    // Пишется только data: id, type, page, lang — служебные поля, по id и type
    // решается, кому документ доступен, их из админки менять нельзя
    updatePageData: async (id: string, data: PageDataDto['data']) => {
      return collectionPages.findOneAndUpdate(
        { _id: toObjectId(id, 'Page id') },
        { $set: { data, updatedAt: +new Date } },
        { returnDocument: 'after' }
      )
    }
  }
}

export type ContentRepository = ReturnType<typeof createContentRepository>
