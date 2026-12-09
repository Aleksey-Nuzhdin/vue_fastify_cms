import { ObjectId } from 'mongodb'
import type { PageMainBase, PageSectionBase } from '@shared/types'

export type {
  PageMainBase,
  PageSectionBase,
  PageMainData,
  PageFamily,
  PageSectionRef,
  PublicPage,
  PublicPageSection,
  BlockFormId,
  CreatePageDto,
  UpdatePageDto,
  UpdateSectionDto,
  GetPageQuery,
} from '@shared/types'

// Документы как они лежат в коллекции: _id — ObjectId драйвера.
// createdAt/updatedAt проставляет репозиторий, поэтому в тип на запись не входят.
export interface PageMainDocument extends Omit<PageMainBase<ObjectId>, '_id'> {}
export interface PageSectionDocument extends Omit<PageSectionBase<ObjectId>, '_id'> {}

// Оба вида документов лежат в одной коллекции, различаются полем type
export type PageDocument = PageMainDocument | PageSectionDocument
