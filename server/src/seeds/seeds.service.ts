import { Db } from 'mongodb'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import type { FormConfig, PageData } from '@shared/types/form'
import type { I18nFormConfig, I18nPageData } from './seeds.types'
import { loadFormConfigs, loadPageData, loadPageBuilders } from './seeds.loader'
import { expandFormConfig, expandPageData } from './seeds.expander'

// ES modules замена для __dirname
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

interface SeedsServiceOptions {
  updatePages: boolean // флаг из env — обновлять ли существующие страницы
}

function isI18nFormConfig(data: unknown): data is I18nFormConfig {
  if (typeof data !== 'object' || data === null) return false
  const obj = data as Record<string, unknown>
  return typeof obj.name === 'object' && obj.name !== null && 'ru' in (obj.name as object)
}

function isI18nPageData(data: unknown): data is I18nPageData {
  if (typeof data !== 'object' || data === null) return false
  const obj = data as Record<string, unknown>
  return typeof obj.ru === 'object' && obj.ru !== null
}

export function createSeedsService(db: Db, options: SeedsServiceOptions) {
  const formsCollection = db.collection<FormConfig>('formConfigs')
  const pagesCollection = db.collection<PageData>('content')
  // Без дженерика намеренно: в коллекции два вида документов разной формы,
  // и сиду проще писать их как есть, чем разводить два типизированных хендла
  const pagesBuilderCollection = db.collection('pages')

  const now = () => +new Date()

  const formsDir = join(__dirname, 'data/forms')
  // Одна коллекция content, два каталога сидов
  const pagesDir = join(__dirname, 'data/pages')
  const contentDir = join(__dirname, 'data/content')
  // Страницы-конструкторы: манифест и секции одного файла едут в коллекцию pages.
  // Каталога в ядре может не быть (демо-страницы — продуктовые сиды, P-08/P-11):
  // загрузчик переживает отсутствие каталога штатно, seedPages тогда пуст
  const pagesBuilderDir = join(__dirname, 'data/pagesBuilder')

  return {
    // Миграция: добавляем lang: "ru" к старым документам без lang
    async migrateExistingDocuments(): Promise<void> {
      const formResult = await formsCollection.updateMany(
        { lang: { $exists: false } },
        { $set: { lang: 'ru' } as any }
      )
      const pageResult = await pagesCollection.updateMany(
        { lang: { $exists: false } },
        { $set: { lang: 'ru' } as any }
      )
      if (formResult.modifiedCount > 0 || pageResult.modifiedCount > 0) {
        console.log(`[seeds] Migration: ${formResult.modifiedCount} forms, ${pageResult.modifiedCount} pages → lang="ru"`)
      }
    },

    // Формы — обновляем всегда
    async seedFormConfigs(): Promise<void> {
      const rawConfigs = await loadFormConfigs(formsDir)
      let count = 0

      for (const raw of rawConfigs) {
        const expanded: FormConfig[] = isI18nFormConfig(raw)
          ? expandFormConfig(raw as I18nFormConfig)
          : [{ ...(raw as FormConfig), lang: 'ru' as const }]

        for (const config of expanded) {
          await formsCollection.updateOne(
            { id: config.id, lang: config.lang },
            { $set: config },
            { upsert: true }
          )
          count++
        }
      }

      console.log(`[seeds] Form configs: ${count} synced`)
    },

    // Контент (страницы + данные вне страниц) — обновляем только если флаг или записи нет
    async seedContent(): Promise<void> {
      // Каталога два, коллекция одна — реестр id общий на оба,
      // иначе дубль между data/pages и data/content прошёл бы молча
      const contentIds = new Map<string, string>()
      const rawPages = [
        ...await loadPageData(pagesDir, 'page', contentIds),
        ...await loadPageData(contentDir, 'content', contentIds),
      ]

      let inserted = 0
      let updated = 0
      let skipped = 0

      for (const raw of rawPages) {
        const expanded: PageData[] = isI18nPageData(raw)
          ? expandPageData(raw as I18nPageData)
          : [{ ...(raw as PageData), lang: 'ru' as const }]

        for (const page of expanded) {
          const existing = await pagesCollection.findOne({ id: page.id, lang: page.lang })

          if (!existing) {
            await pagesCollection.insertOne(page)
            inserted++
          } else if (options.updatePages) {
            await pagesCollection.updateOne(
              { id: page.id, lang: page.lang },
              { $set: page }
            )
            updated++
          } else {
            skipped++
          }
        }
      }

      console.log(`[seeds] Content: ${inserted} inserted, ${updated} updated, ${skipped} skipped`)
    },

    // Страницы-конструкторы — структура сайта, а не редакторские данные,
    // поэтому семантика та же, что у seedContent, и НЕ та, что у гостей:
    // недостающее вставляется всегда, существующее обновляется только под
    // флагом, ничего не удаляется. Страницы, заведённые в админке, сидов не
    // имеют и не трогаются никогда — иначе включённый на деве флаг сносил бы
    // ровно ту работу, ради которой конструктор и сделан.
    async seedPages(): Promise<void> {
      const seeds = await loadPageBuilders(pagesBuilderDir)

      let inserted = 0
      let updated = 0
      let skipped = 0

      for (const seed of seeds) {
        const existing = await pagesBuilderCollection.findOne({ type: 'main', page: seed.page })

        if (existing && !options.updatePages) {
          skipped++
          continue
        }

        await pagesBuilderCollection.updateOne(
          { type: 'main', page: seed.page },
          {
            $set: {
              type: 'main',
              page: seed.page,
              family: seed.family ?? 'directions',
              data: seed.data,
              updatedAt: now(),
            },
            $setOnInsert: { createdAt: now() },
          },
          { upsert: true },
        )

        // Порядок секций задан манифестом, index — его копия в документе
        // секции: страница сортируется по индексированному полю, без чтения
        // манифеста на каждый запрос
        for (const [index, ref] of seed.data.sections.entries()) {
          const data = seed.sections[ref.sectionId] ?? {}

          await pagesBuilderCollection.updateOne(
            { type: 'section', page: seed.page, sectionId: ref.sectionId },
            {
              $set: {
                type: 'section',
                page: seed.page,
                sectionId: ref.sectionId,
                formId: ref.formId,
                index,
                data,
                updatedAt: now(),
              },
              $setOnInsert: { createdAt: now() },
            },
            { upsert: true },
          )
        }

        if (existing) updated++
        else inserted++
      }

      console.log(`[seeds] Pages: ${inserted} inserted, ${updated} updated, ${skipped} skipped`)
    },

    // Запуск всех сидов
    async runAll(): Promise<void> {
      await this.migrateExistingDocuments()
      await this.seedFormConfigs()
      await this.seedContent()
      await this.seedPages()
    }
  }
}

export type SeedsService = ReturnType<typeof createSeedsService>

// ПРИМЕНОСЕ ИЗ book_sib (C-12): методы редакторских коллекций
// (seedGuests/seedNews/seedEvents и их каталоги data/{guests,news,events})
// здесь намеренно нет — их принесут карточки доменных модулей (C-18 news,
// P-01 events, P-11 guests) вместе с типами документов. Семантика тех сидов
// иная: полное пересевание под флагом UPDATE_PAGES_DATA (deleteMany +
// insertMany), файл читается до удаления.
