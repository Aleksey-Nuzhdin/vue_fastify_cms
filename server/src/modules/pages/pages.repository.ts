import { Db, Collection, Filter } from 'mongodb'

import { ORPHAN_INDEX } from '@shared/types'
import type { PageFamily } from '@shared/types'
import type {
  PageMainDocument,
  PageSectionDocument,
  PageMainData,
  BlockFormId,
} from './pages.types'
import type { JsonObject } from '@shared/types/json.type.shared'
import { toObjectId } from '../../common/utils/toObjectId'

// Коллекция одна, видов документов два, и они разной формы. Держим два
// типизированных хендла на одно имя: во всех фильтрах type задан литералом,
// так что пересечься они не могут, а union в дженерике драйвера делает
// невыносимыми и фильтры, и $set.
export function createPagesRepository(db: Db) {
  const mains: Collection<PageMainDocument> = db.collection('pages')
  const sections: Collection<PageSectionDocument> = db.collection('pages')

  const now = () => +new Date()

  return {
    // ===== main =====

    findMainList: () => mains.find({ type: 'main' }).sort({ page: 1 }).toArray(),

    findMainByPage: (page: string) => mains.findOne({ type: 'main', page }),

    findMainByObjectId: (mongoId: string) =>
      mains.findOne({ type: 'main', _id: toObjectId(mongoId, 'Page id') }),

    // exceptMongoId — чтобы страница не конфликтовала сама с собой при обновлении
    isPageTaken: async (page: string, exceptMongoId?: string): Promise<boolean> => {
      const filter: Filter<PageMainDocument> = { type: 'main', page }
      if (exceptMongoId) filter._id = { $ne: toObjectId(exceptMongoId, 'Page id') }
      return (await mains.countDocuments(filter, { limit: 1 })) > 0
    },

    createMain: async (page: string, family: PageFamily, data: PageMainData) => {
      const document: PageMainDocument = {
        type: 'main',
        page,
        family,
        data,
        createdAt: now(),
        updatedAt: now(),
      }
      const result = await mains.insertOne(document)
      return mains.findOne({ _id: result.insertedId })
    },

    updateMain: async (mongoId: string, patch: { page?: string; family?: PageFamily; data?: PageMainData }) => {
      const _id = toObjectId(mongoId, 'Page id')
      await mains.updateOne({ _id, type: 'main' }, { $set: { ...patch, updatedAt: now() } })
      return mains.findOne({ _id })
    },

    deleteMain: (mongoId: string) =>
      mains.deleteOne({ type: 'main', _id: toObjectId(mongoId, 'Page id') }),

    // ===== section =====

    // onlyActive — только секции, входящие в манифест (index >= 0).
    // Порядок берётся из index, а не из манифеста: сортировка по индексированному
    // полю дешевле, чем сборка порядка по манифесту на каждый запрос страницы.
    findSectionsByPage: (page: string, options: { onlyActive?: boolean } = {}) => {
      const filter: Filter<PageSectionDocument> = { type: 'section', page }
      if (options.onlyActive) filter.index = { $gte: 0 }
      return sections.find(filter).sort({ index: 1, _id: 1 }).toArray()
    },

    findOrphanSectionsByPage: (page: string) =>
      sections.find({ type: 'section', page, index: ORPHAN_INDEX }).sort({ sectionId: 1 }).toArray(),

    findSectionByKey: (page: string, sectionId: string) =>
      sections.findOne({ type: 'section', page, sectionId }),

    findSectionByObjectId: (mongoId: string) =>
      sections.findOne({ type: 'section', _id: toObjectId(mongoId, 'Section id') }),

    createSection: async (document: Omit<PageSectionDocument, 'createdAt' | 'updatedAt'>) => {
      const result = await sections.insertOne({
        ...document,
        createdAt: now(),
        updatedAt: now(),
      })
      return sections.findOne({ _id: result.insertedId })
    },

    // Тип блока сменился — данные прежнего типа не переносятся: они описаны
    // другой формой и для новой формы это мусор
    resetSection: (sectionMongoId: string, formId: BlockFormId, data: JsonObject, index: number) =>
      sections.updateOne(
        { _id: toObjectId(sectionMongoId, 'Section id'), type: 'section' },
        { $set: { formId, data, index, updatedAt: now() } },
      ),

    setSectionIndex: (sectionMongoId: string, index: number) =>
      sections.updateOne(
        { _id: toObjectId(sectionMongoId, 'Section id'), type: 'section' },
        { $set: { index, updatedAt: now() } },
      ),

    updateSectionData: async (mongoId: string, data: JsonObject) => {
      const _id = toObjectId(mongoId, 'Section id')
      await sections.updateOne({ _id, type: 'section' }, { $set: { data, updatedAt: now() } })
      return sections.findOne({ _id })
    },

    // Секции, выпавшие из манифеста, не удаляются: контент переживает удаление
    // блока и возвращается, если секцию завести снова с тем же sectionId
    markOrphans: (page: string, keepSectionIds: string[]) =>
      sections.updateMany(
        { type: 'section', page, sectionId: { $nin: keepSectionIds }, index: { $ne: ORPHAN_INDEX } },
        { $set: { index: ORPHAN_INDEX, updatedAt: now() } },
      ),

    deleteSection: (mongoId: string) =>
      sections.deleteOne({ type: 'section', _id: toObjectId(mongoId, 'Section id') }),

    deleteSectionsByPage: (page: string) => sections.deleteMany({ type: 'section', page }),

    // Секции связаны со страницей строковым slug — при переименовании связь
    // нужно перенести, иначе страница остаётся без секций, а секции сиротами
    movePageSections: (fromPage: string, toPage: string) =>
      sections.updateMany(
        { type: 'section', page: fromPage },
        { $set: { page: toPage, updatedAt: now() } },
      ),
  }
}

export type PagesRepository = ReturnType<typeof createPagesRepository>
