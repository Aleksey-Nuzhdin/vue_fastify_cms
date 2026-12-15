import {
  DEFAULT_LANG,
  ORPHAN_INDEX,
  isBlockFormId,
  isPageFamily,
  ARCHIVE_PAGE_SLUG_RE,
} from '@shared/types'
import type { Lang, LocalizedString, FormConfig } from '@shared/types/form'
import type { JsonObject } from '@shared/types/json.type.shared'

import { PagesRepository } from './pages.repository'
import { canAccess, canEditPage } from '@shared/constants'
import { validationError, notFoundError, conflictError, forbiddenError } from '../../common/errors'
import { slugify } from '../../common/utils/slugify'
import { pickLang, pickLangDeep } from '../../common/utils/i18n.utils'

import type {
  BlockFormId,
  CreatePageDto,
  UpdatePageDto,
  PageFamily,
  PageMainData,
  PageMainDocument,
  PageSectionRef,
  PublicPage,
} from './pages.types'
import type { PayloadAccess } from '../auth/auth.types'

// Начальные значения секции берутся из её же формы — второго описания структуры
// блока в проекте нет. Форма приходит снаружи, чтобы модуль страниц не лез в
// коллекцию formConfigs мимо её репозитория.
type FindFormConfig = (id: string, lang: Lang) => Promise<FormConfig | null>

const emptyLocalized = (): LocalizedString => ({ ru: '', en: '' })

function normalizeLocalized(value: unknown): LocalizedString {
  if (!value || typeof value !== 'object') return emptyLocalized()
  const raw = value as Partial<LocalizedString>
  return {
    ru: typeof raw.ru === 'string' ? raw.ru : '',
    en: typeof raw.en === 'string' ? raw.en : '',
  }
}

// Раздел конструктора открыт не только admin (pages:panel), поэтому каждая
// операция над конкретной страницей проверяет её slug: какие страницы сверх
// pages:write доступны роли, решает canEditPage по карте PAGE_ACCESS — в ядре
// она пуста, кураторов на страницы развесит продуктовая карточка (P-08).
// Архивные страницы (family 'archive') правит каждый, кому открыт раздел
// конструктора
function assertCanEditPage(page: string, family: PageFamily, performedBy: PayloadAccess) {
  if (!canEditPage(performedBy.roles, page, family)) throw forbiddenError('Access denied: page')
}

// family у документов, созданных до фичи, в БД нет — читается как 'directions'
function familyOf(main: PageMainDocument | null | undefined): PageFamily {
  return main?.family ?? 'directions'
}

function resolveLang(lang?: Lang): Lang {
  return lang === 'en' ? 'en' : DEFAULT_LANG
}

// family приходит из формы, то есть из браузера: undefined — дефолт,
// неизвестное значение — ошибка, молчаливый фолбэк спрятал бы опечатку
function normalizeFamily(value: unknown): PageFamily {
  if (value === undefined) return 'directions'
  if (!isPageFamily(value)) throw validationError(`Unknown page family "${String(value)}"`)
  return value
}

// Блоки живого сезона на архивных страницах показывали бы данные текущего
// года. Запрет держит сервер (эта проверка) — первая линия, UX, фильтрует
// опции селекта в админке
//
// В ядре список пуст (в book_sib: 'block-voting', 'block-applications',
// 'block-nominations' — вернутся с P-03/P-08)
const ARCHIVE_FORBIDDEN_BLOCKS: readonly BlockFormId[] = []

// У архивной страницы slug — это год в URL (/archive/2025), свободным текстом
// он быть не может
function assertFamilySlug(family: PageFamily, page: string) {
  if (family === 'archive' && !ARCHIVE_PAGE_SLUG_RE.test(page)) {
    throw validationError('Archive page slug must be a 4-digit year, e.g. 2025')
  }
}

export function createPagesService(repo: PagesRepository, findFormConfig: FindFormConfig) {

  // Структуру блока знает только его форма, поэтому пустая секция рождается из
  // её initionalValues. Формы засеиваются при каждом старте, так что отсутствие
  // формы — это опечатка в манифесте, а не гонка.
  async function initialSectionData(formId: BlockFormId): Promise<JsonObject> {
    const config = await findFormConfig(formId, DEFAULT_LANG)
    if (!config) throw validationError(`Block form "${formId}" not found`)
    return structuredClone((config.initionalValues ?? {}) as JsonObject)
  }

  // sectionId — внутренний ключ секции и единственная связь манифеста с её
  // документом. Пустой собираем из названия: редактор про этот ключ думать не
  // должен, а менять его после создания нельзя — переименование неотличимо от
  // «удалил одну секцию, добавил другую» и уводит контент в сироты.
  function resolveSectionId(requested: unknown, fallbackSource: string, taken: Set<string>): string {
    const explicit = typeof requested === 'string' ? slugify(requested) : ''
    if (explicit) {
      if (taken.has(explicit)) throw conflictError(`Section id "${explicit}" is duplicated on the page`)
      return explicit
    }

    const base = slugify(fallbackSource) || 'section'
    let candidate = base
    let suffix = 2
    while (taken.has(candidate)) candidate = `${base}-${suffix++}`
    return candidate
  }

  // Манифест приходит из формы, то есть из браузера: приводим к нужной форме и
  // отбраковываем всё, чего не бывает
  function normalizeManifest(value: unknown, family: PageFamily): PageSectionRef[] {
    if (!Array.isArray(value)) return []

    // Для архива перечень запрещённых — весь сразу: так в ошибке перечислены
    // все проблемные блоки, а не первый попавшийся
    if (family === 'archive') {
      const forbidden = value
        .map(raw => String((raw as Record<string, unknown> | null)?.formId))
        .filter(formId => (ARCHIVE_FORBIDDEN_BLOCKS as readonly string[]).includes(formId))
      if (forbidden.length) {
        throw validationError(`Archive pages do not allow blocks: ${[...new Set(forbidden)].join(', ')}`)
      }
    }

    const taken = new Set<string>()

    return value.map((raw, position) => {
      const item = (raw ?? {}) as Record<string, unknown>

      if (!isBlockFormId(item.formId)) {
        throw validationError(`Section #${position + 1}: unknown block type "${String(item.formId)}"`)
      }

      const name = normalizeLocalized(item.name)
      const sectionId = resolveSectionId(item.sectionId, name.ru || item.formId, taken)
      taken.add(sectionId)

      return { sectionId, name, formId: item.formId }
    })
  }

  function normalizeMainData(value: unknown, family: PageFamily): PageMainData {
    const raw = (value ?? {}) as Record<string, unknown>
    const name = normalizeLocalized(raw.name)
    if (!name.ru.trim()) throw validationError('Page name (ru) is required')

    return {
      name,
      isShow: raw.isShow !== false,
      sections: normalizeManifest(raw.sections, family),
    }
  }

  async function resolvePageSlug(requested: unknown, fallbackSource: string, exceptMongoId?: string): Promise<string> {
    const explicit = typeof requested === 'string' ? slugify(requested) : ''

    // Вписанный вручную slug — это публичная ссылка, занятый отдаём конфликтом,
    // а не подменяем молча
    if (explicit) {
      if (await repo.isPageTaken(explicit, exceptMongoId)) {
        throw conflictError(`Page "${explicit}" is already taken`)
      }
      return explicit
    }

    const base = slugify(fallbackSource) || 'page'
    let candidate = base
    let suffix = 2
    while (await repo.isPageTaken(candidate, exceptMongoId)) candidate = `${base}-${suffix++}`
    return candidate
  }

  // Приводит документы секций к манифесту. Вызывается на каждом сохранении
  // страницы и идемпотентен: повторный прогон с тем же манифестом ничего не
  // меняет, поэтому прерванное на середине сохранение чинится пересохранением.
  async function syncSections(page: string, manifest: PageSectionRef[]): Promise<void> {
    for (const [index, ref] of manifest.entries()) {
      const existing = await repo.findSectionByKey(page, ref.sectionId)

      // Секции нет — заводим пустую по форме блока. Сюда же попадает случай
      // «редактор вернул удалённый блок»: документ-сирота нашёлся выше и
      // вернулся в страницу вместе со своим содержимым.
      if (!existing) {
        await repo.createSection({
          type: 'section',
          page,
          sectionId: ref.sectionId,
          formId: ref.formId,
          index,
          data: await initialSectionData(ref.formId),
        })
        continue
      }

      // Сменился тип блока — прежнее содержимое описано другой формой,
      // переносить его некуда
      if (existing.formId !== ref.formId) {
        await repo.resetSection(
          existing._id.toString(),
          ref.formId,
          await initialSectionData(ref.formId),
          index,
        )
        continue
      }

      if (existing.index !== index) await repo.setSectionIndex(existing._id.toString(), index)
    }

    await repo.markOrphans(page, manifest.map(ref => ref.sectionId))
  }

  // Секции адресуются slug'ом страницы, а family документа известна только из
  // его main — читаем main по уникальному индексу (дёшево) и проверяем доступ
  // уже с семейством
  async function assertCanEditPageBySlug(page: string, performedBy: PayloadAccess) {
    const main = await repo.findMainByPage(page)
    if (!main) throw notFoundError('Page', page)
    assertCanEditPage(page, familyOf(main), performedBy)
  }

  return {
    // ===== Публичное =====

    findPublicByPage: async (page: string, lang?: Lang, family?: PageFamily): Promise<PublicPage> => {
      const main = await repo.findMainByPage(page)
      // Снятая с публикации страница неотличима от несуществующей
      if (!main || !main.data.isShow) throw notFoundError('Page', page)

      // Страница другого семейства по этому URL не существует: /archive/2025 не
      // покажет страницу directions с таким slug, и наоборот
      if (family !== undefined && familyOf(main) !== family) throw notFoundError('Page', page)

      const resolvedLang = resolveLang(lang)
      const sections = await repo.findSectionsByPage(page, { onlyActive: true })

      return {
        page: main.page,
        name: pickLang(main.data.name, resolvedLang),
        sections: sections
          // Тумблер показа лежит внутри данных блока, рядом с остальными его
          // полями: так же, как у секций коллекции content
          .filter(section => section.data?.isShow !== false)
          .map(section => ({
            sectionId: section.sectionId,
            formId: section.formId,
            data: pickLangDeep(section.data, resolvedLang),
          })),
      }
    },

    // ===== Админка =====

    // Список сразу без чужих страниц — куратор не должен их даже видеть.
    // Архивные страницы видны всем, кому открыт раздел конструктора
    findAdminList: async (performedBy: PayloadAccess) => {
      const list = await repo.findMainList()
      return list.filter(main => canEditPage(performedBy.roles, main.page, familyOf(main)))
    },

    findAdminById: async (mongoId: string, performedBy: PayloadAccess) => {
      const main = await repo.findMainByObjectId(mongoId)
      if (!main) throw notFoundError('Page', mongoId)
      assertCanEditPage(main.page, familyOf(main), performedBy)
      return main
    },

    create: async (dto: CreatePageDto) => {
      const family = normalizeFamily(dto.family)
      const data = normalizeMainData(dto.data, family)
      const page = await resolvePageSlug(dto.page, data.name.ru)
      assertFamilySlug(family, page)

      const created = await repo.createMain(page, family, data)
      if (!created) throw validationError('Error creating page')

      await syncSections(page, data.sections)
      return created
    },

    update: async (mongoId: string, dto: UpdatePageDto, performedBy: PayloadAccess) => {
      const existing = await repo.findMainByObjectId(mongoId)
      if (!existing) throw notFoundError('Page', mongoId)
      const existingFamily = familyOf(existing)
      assertCanEditPage(existing.page, existingFamily, performedBy)

      const family = dto.family !== undefined ? normalizeFamily(dto.family) : existingFamily

      // Смена семейства меняет публичный URL страницы — структурная операция,
      // зеркало проверки смены slug
      const familyChanged = family !== existingFamily
      if (familyChanged && !canAccess(performedBy.roles, 'pages:write')) {
        throw forbiddenError('Access denied: page family')
      }

      // Манифест проверяем против целевого семейства: если семейство сменилось
      // на archive, запрещённые блоки отклоняются и у уже собранной страницы
      const data = dto.data !== undefined
        ? normalizeMainData(dto.data, family)
        : familyChanged
          ? normalizeMainData(existing.data, family)
          : existing.data
      const patch: { page?: string; family?: PageFamily; data?: PageMainData } = { data }

      // Секции связаны со страницей строковым slug — перенос обязан случиться
      // до синхронизации, иначе она не найдёт существующие документы и заведёт
      // вторые, а прежние останутся сиротами под старым slug
      let nextPage = existing.page
      if (dto.page !== undefined) {
        const page = await resolvePageSlug(dto.page, data.name.ru, mongoId)
        if (page !== existing.page) {
          // slug — публичная ссылка и ключ PAGE_ACCESS: сменив его, куратор
          // вывел бы страницу из-под своего же доступа. Только pages:write
          if (!canAccess(performedBy.roles, 'pages:write')) {
            throw forbiddenError('Access denied: page slug')
          }
          await repo.movePageSections(existing.page, page)
          patch.page = page
          nextPage = page
        }
      }

      // Новый slug и смена семейства на archive: slug обязан быть годом
      if (familyChanged || patch.page !== undefined) assertFamilySlug(family, nextPage)

      if (familyChanged) patch.family = family

      const updated = await repo.updateMain(mongoId, patch)
      if (!updated) throw notFoundError('Page', mongoId)

      await syncSections(updated.page, data.sections)
      return updated
    },

    // Удаление страницы уносит и её секции, включая сирот: без страницы они
    // недостижимы ниоткуда
    delete: async (mongoId: string) => {
      const existing = await repo.findMainByObjectId(mongoId)
      if (!existing) throw notFoundError('Page', mongoId)

      await repo.deleteSectionsByPage(existing.page)
      return repo.deleteMain(mongoId)
    },

    findSection: async (page: string, sectionId: string, performedBy: PayloadAccess) => {
      await assertCanEditPageBySlug(page, performedBy)
      const section = await repo.findSectionByKey(page, sectionId)
      if (!section) throw notFoundError('Section', `${page}/${sectionId}`)
      return section
    },

    // Секции, выпавшие из манифеста. Живут сколько угодно — данные возвращаются,
    // если блок завести снова с тем же sectionId, — но копиться им незачем,
    // поэтому админка показывает их отдельным списком с удалением
    findOrphans: async (page: string, performedBy: PayloadAccess) => {
      await assertCanEditPageBySlug(page, performedBy)
      return repo.findOrphanSectionsByPage(page)
    },

    updateSection: async (mongoId: string, data: unknown, performedBy: PayloadAccess) => {
      const existing = await repo.findSectionByObjectId(mongoId)
      if (!existing) throw notFoundError('Section', mongoId)
      await assertCanEditPageBySlug(existing.page, performedBy)

      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw validationError('Section data must be an object')
      }

      const updated = await repo.updateSectionData(mongoId, data as JsonObject)
      if (!updated) throw notFoundError('Section', mongoId)
      return updated
    },

    deleteSection: async (mongoId: string, performedBy: PayloadAccess) => {
      const existing = await repo.findSectionByObjectId(mongoId)
      if (!existing) throw notFoundError('Section', mongoId)
      await assertCanEditPageBySlug(existing.page, performedBy)

      // Живую секцию удаляют из манифеста страницы, а не этой ручкой: иначе
      // страница осталась бы со ссылкой в никуда
      if (existing.index !== ORPHAN_INDEX) {
        throw validationError('Section is still used on the page, remove it from the page first')
      }

      return repo.deleteSection(mongoId)
    },
  }
}

export type PagesService = ReturnType<typeof createPagesService>
