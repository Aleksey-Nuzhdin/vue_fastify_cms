import { ObjectId, WithId } from 'mongodb'

import { DEFAULT_LANG } from '@shared/types/form'
import type { Lang, LocalizedString } from '@shared/types/form'

import { NewsRepository } from './news.repository'
import { validationError, notFoundError, conflictError } from '../../common/errors'
import { slugify } from '../../common/utils/slugify'
import { pickLang } from '../../common/utils/i18n.utils'
import { comparePublishDate, isPublished } from '../../common/utils/publishDate'

import type {
  NewsDocument,
  NewsImage,
  NewsPublic,
  GetNewsQuery,
  ResponseNewsList,
  ResponseNewsAdminList,
  CreateNewsDto,
  UpdateNewsDto,
  CreateNewsData,
  UpdateNewsData,
} from './news.types'

// Интерфейса пагинации на клиенте пока нет — потолок нужен только чтобы
// выдача не могла стать неограниченной
const MAX_LIMIT = 10000

const emptyLocalized = (): LocalizedString => ({ ru: '', en: '' })

// Из формы может прийти что угодно — приводим к { ru, en } со строками,
// чтобы в базе не оседали частичные объекты и null
function normalizeLocalized(value: unknown): LocalizedString {
  if (!value || typeof value !== 'object') return emptyLocalized()
  const raw = value as Partial<LocalizedString>
  return {
    ru: typeof raw.ru === 'string' ? raw.ru : '',
    en: typeof raw.en === 'string' ? raw.en : '',
  }
}

// Пустые строки массива (редактор добавил слайд и не выбрал файл) выкидываем:
// images[0] — обложка карточки, дыркой она быть не должна
function normalizeImages(value: unknown): NewsImage[] {
  if (!Array.isArray(value)) return []
  return value
    .map(item => {
      const image = (item as Partial<NewsImage>)?.image
      return { image: typeof image === 'string' ? image.trim() : '' }
    })
    .filter(item => !!item.image)
}

function resolveLang(lang?: Lang): Lang {
  return lang === 'en' ? 'en' : DEFAULT_LANG
}

// Порядок ленты: новые сверху. Тай-брейк по _id обязателен — при одинаковой
// дате порядок иначе не гарантирован и страницы «Показать ещё» начнут
// дублировать записи
function byNewestFirst(a: WithId<NewsDocument>, b: WithId<NewsDocument>): number {
  const byDate = comparePublishDate(b.publishedAt, a.publishedAt)
  if (byDate !== 0) return byDate
  return b._id.toString().localeCompare(a._id.toString())
}

// Публичная выдача: язык уже выбран, служебные поля отброшены
function toPublic(news: WithId<NewsDocument>, lang: Lang): NewsPublic {
  return {
    id: news.id,
    images: news.images ?? [],
    publishedAt: news.publishedAt,
    readTime: news.readTime,
    title: pickLang(news.title, lang),
    description: pickLang(news.description, lang),
    text: pickLang(news.text, lang),
  }
}

export function createNewsService(repo: NewsRepository) {

  // exceptMongoId — чтобы новость при обновлении не конфликтовала сама с собой
  async function resolveNewsId(
    requested: string | undefined,
    fallbackSource: string,
    exceptMongoId?: string,
  ): Promise<string> {
    // Редактор вписал id вручную — занятый отдаём конфликтом, молча не подменяем:
    // id это публичная ссылка, её подмена должна быть заметной
    if (requested) {
      const explicit = slugify(requested)
      if (!explicit) throw validationError('News id is empty after transliteration')
      if (await repo.isNewsIdTaken(explicit, exceptMongoId)) {
        throw conflictError(`News id "${explicit}" is already taken`)
      }
      return explicit
    }

    // Автогенерация — редактора не блокируем, разводим суффиксом
    const base = slugify(fallbackSource) || 'news'
    let candidate = base
    let suffix = 2
    while (await repo.isNewsIdTaken(candidate, exceptMongoId)) {
      candidate = `${base}-${suffix++}`
    }
    return candidate
  }

  const range = (query: GetNewsQuery) => ({
    skip: Number(query.skip) > 0 ? Number(query.skip) : 0,
    limit: Number(query.limit) > 0 ? Math.min(Number(query.limit), MAX_LIMIT) : MAX_LIMIT,
  })

  return {
    // ===== Публичное =====

    findList: async (query: GetNewsQuery): Promise<ResponseNewsList> => {
      const lang = resolveLang(query.lang)
      const { skip, limit } = range(query)

      // Отбор по дате и сортировка — в Node: строку DD.MM.YYYY Mongo сравнивает
      // неверно (common/utils/publishDate.ts). Поэтому skip/limit применяются
      // здесь, уже после сортировки, а count считается по отфильтрованному
      // срезу — иначе «Показать ещё» упёрлось бы в неверное число
      const all = await repo.findList({ onlyVisible: true })
      const published = all.filter(item => isPublished(item.publishedAt)).sort(byNewestFirst)

      return {
        news: published.slice(skip, skip + limit).map(item => toPublic(item, lang)),
        count: published.length,
      }
    },

    findPublicById: async (id: string, lang?: Lang): Promise<NewsPublic> => {
      const news = await repo.findByNewsId(id)
      // Скрытая и ещё не наступившая новость публично неотличимы от несуществующей
      if (!news || !news.isShow || !isPublished(news.publishedAt)) throw notFoundError('News', id)
      return toPublic(news, resolveLang(lang))
    },

    // ===== Админка: полный документ, оба языка, дата не фильтрует =====

    findAdminList: async (query: GetNewsQuery): Promise<ResponseNewsAdminList<ObjectId>> => {
      const { skip, limit } = range(query)

      const all = await repo.findList({ onlyVisible: false })
      const sorted = all.sort(byNewestFirst)

      return { news: sorted.slice(skip, skip + limit), count: sorted.length }
    },

    findAdminById: async (mongoId: string) => {
      const news = await repo.findByObjectId(mongoId)
      if (!news) throw notFoundError('News', mongoId)
      return news
    },

    create: async (dto: CreateNewsDto) => {
      const title = normalizeLocalized(dto.title)
      if (!title.ru.trim()) throw validationError('News title (ru) is required')

      const data: CreateNewsData = {
        id: await resolveNewsId(dto.id, title.ru),
        images: normalizeImages(dto.images),
        publishedAt: (dto.publishedAt || '').trim(),
        readTime: Number(dto.readTime) > 0 ? Number(dto.readTime) : 0,
        isShow: dto.isShow !== false,
        title,
        description: normalizeLocalized(dto.description),
        text: normalizeLocalized(dto.text),
      }

      const created = await repo.create(data)
      if (!created) throw validationError('Error creating news')
      return created
    },

    update: async (mongoId: string, dto: UpdateNewsDto) => {
      const existing = await repo.findByObjectId(mongoId)
      if (!existing) throw notFoundError('News', mongoId)

      const data: UpdateNewsData = {}

      if (dto.title !== undefined) {
        const title = normalizeLocalized(dto.title)
        if (!title.ru.trim()) throw validationError('News title (ru) is required')
        data.title = title
      }
      if (dto.description !== undefined) data.description = normalizeLocalized(dto.description)
      if (dto.text !== undefined) data.text = normalizeLocalized(dto.text)
      if (dto.images !== undefined) data.images = normalizeImages(dto.images)
      if (dto.publishedAt !== undefined) data.publishedAt = (dto.publishedAt || '').trim()
      if (dto.readTime !== undefined) data.readTime = Number(dto.readTime) > 0 ? Number(dto.readTime) : 0
      if (dto.isShow !== undefined) data.isShow = !!dto.isShow

      // id пересобирается только по явной просьбе. Правка заголовка его не трогает —
      // иначе переименование новости тихо ломало бы уже расшаренные ссылки
      if (dto.id !== undefined && slugify(dto.id) !== existing.id) {
        data.id = await resolveNewsId(dto.id, existing.title.ru, mongoId)
      }

      const updated = await repo.update(mongoId, data)
      if (!updated) throw notFoundError('News', mongoId)
      return updated
    },

    delete: async (mongoId: string) => {
      const news = await repo.findByObjectId(mongoId)
      if (!news) throw notFoundError('News', mongoId)

      // Картинки не удаляем: они не заливаются вместе с записью, а выбираются
      // из общего хранилища — на них могут ссылаться другие сущности
      return repo.delete(mongoId)
    },
  }
}

export type NewsService = ReturnType<typeof createNewsService>
