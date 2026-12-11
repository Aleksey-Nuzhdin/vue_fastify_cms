import { ObjectId } from 'mongodb'
import type { NewsBase } from '@shared/types'

export type {
  NewsBase,
  NewsImage,
  NewsPublic,
  GetNewsQuery,
  ResponseNewsList,
  ResponseNewsAdminList,
  CreateNewsDto,
  UpdateNewsDto,
} from '@shared/types'

// Документ как он лежит в коллекции: _id — ObjectId драйвера
export interface News extends Omit<NewsBase<ObjectId>, '_id'> {}

export interface NewsDocument extends News {
  createdAt: number
  updatedAt: number
}

// id считает сервис (транслитерация + разбор коллизий), в репозиторий
// приходит уже готовым
export interface CreateNewsData extends News {}
export interface UpdateNewsData extends Partial<News> {}

export interface FindNewsParams {
  onlyVisible?: boolean
}
