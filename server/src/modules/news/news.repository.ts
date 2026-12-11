import { Db, Collection, Filter } from 'mongodb'

import type {
  NewsDocument,
  CreateNewsData,
  UpdateNewsData,
  FindNewsParams,
} from './news.types'
import { toObjectId } from '../../common/utils/toObjectId'

export function createNewsRepository(db: Db) {
  const collection: Collection<NewsDocument> = db.collection('news')

  const buildFilter = (params: FindNewsParams): Filter<NewsDocument> => {
    const filter: Filter<NewsDocument> = {}
    if (params.onlyVisible) filter.isShow = true
    return filter
  }

  return {
    // Отдаёт весь срез без сортировки и пагинации — и то и другое считает сервис.
    //
    // Причина: publishedAt лежит строкой в формате DD.MM.YYYY, а такие строки Mongo
    // сравнивает посимвольно, то есть неверно (см. common/utils/publishDate.ts).
    // Поэтому и «дата уже наступила», и порядок ленты считаются в Node, а skip/limit
    // применяются уже после сортировки — иначе страницы поехали бы. Индекс по дате
    // тут не работает, но на объёме новостей это неважно.
    findList: (params: FindNewsParams) =>
      collection.find(buildFilter(params)).toArray(),

    // Публичный доступ — по человекочитаемому id из URL
    findByNewsId: (id: string) => collection.findOne({ id }),

    // Админка — по ObjectId
    findByObjectId: (mongoId: string) =>
      collection.findOne({ _id: toObjectId(mongoId, 'News id') }),

    // exceptMongoId — чтобы новость не конфликтовала сама с собой при обновлении
    isNewsIdTaken: async (id: string, exceptMongoId?: string): Promise<boolean> => {
      const filter: Filter<NewsDocument> = { id }
      if (exceptMongoId) filter._id = { $ne: toObjectId(exceptMongoId, 'News id') }
      return (await collection.countDocuments(filter, { limit: 1 })) > 0
    },

    create: async (data: CreateNewsData) => {
      const document: NewsDocument = {
        ...data,
        createdAt: +new Date(),
        updatedAt: +new Date(),
      }
      const result = await collection.insertOne(document)
      return collection.findOne({ _id: result.insertedId })
    },

    update: async (mongoId: string, data: UpdateNewsData) => {
      const _id = toObjectId(mongoId, 'News id')
      await collection.updateOne({ _id }, { $set: { ...data, updatedAt: +new Date() } })
      return collection.findOne({ _id })
    },

    // Картинки не трогаем: это отдельные сущности в общем хранилище,
    // на них может ссылаться кто угодно ещё
    delete: (mongoId: string) =>
      collection.deleteOne({ _id: toObjectId(mongoId, 'News id') }),
  }
}

export type NewsRepository = ReturnType<typeof createNewsRepository>
