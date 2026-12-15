import { MongoClient, ObjectId, Db } from 'mongodb'
import type { FastifyBaseLogger } from 'fastify'

const COLLECTIONS: { name: string, indexes?: any[] }[] = [
  { name: 'users', indexes: [{ key: { email: 1 }, unique: true }] },
  { name: 'folders', indexes: [{ key: { parentId: 1 } }] },
  { name: 'files', indexes: [{ key: { folderId: 1 } }] },
  { name: 'reports', indexes: [{ key: { userId:1 } }] },
  { name: 'formConfigs', indexes: [{ key: { id: 1, lang: 1 } }] },
  { name: 'content', indexes: [{ key: { id: 1, lang: 1, type: 1, page: 1 } }] },
  { name: 'pages', indexes: [
    // Одним индексом закрыты обе уникальности: у документа страницы (type: 'main')
    // поля sectionId нет, и Mongo считает его null — значит пара (main, page)
    // может существовать только одна. У секций тот же индекс держит sectionId
    // уникальным в пределах страницы: синхронизация манифеста ищет секцию именно
    // этой парой и вторую такую же найти не должна
    { key: { type: 1, page: 1, sectionId: 1 }, unique: true },
    // Сборка страницы: секции одной страницы в порядке манифеста
    { key: { type: 1, page: 1, index: 1 } },
  ] },
  { name: 'news', indexes: [
    // id — публичная ссылка /news/:id, дубликаты недопустимы. Индекса по
    // publishedAt нет намеренно: дата лежит строкой DD.MM.YYYY, Mongo сравнивает
    // её неверно — отбор и сортировку делает сервис (модуль news)
    { key: { id: 1 }, unique: true },
  ] },
  { name: 'seasons', indexes: [
    { key: { year: 1 }, unique: true },
    // Активный сезон всегда один — держит частичный unique-индекс: полная
    // уникальность status потребовала бы разных значений и у архивов
    { key: { status: 1 }, unique: true, partialFilterExpression: { status: 'active' } },
  ] },
]

//Создаём коллекции, прописываем индексы
async function initCollections(db: Db) {
  const existing = await db.listCollections().toArray()
  const existingNames = existing.map(c => c.name)

  for (const collection of COLLECTIONS) {
    if (!existingNames.includes(collection.name)) {
      await db.createCollection(collection.name)
    }

    if( !collection.indexes ) continue
    for (const index of collection.indexes) {
      await db.collection(collection.name).createIndex(index.key, index)
    }
  }
}

export const ROOT_FOLDER_ID = new ObjectId('000000000000000000000000')  // фиксированный ID

//Создаём корневую папку
async function initRootFolder(db: Db) {
  const folders = db.collection('folders')
  
  const root = await folders.findOne({ _id: ROOT_FOLDER_ID })
  
  if (!root) {

    await folders.insertOne({
      _id: ROOT_FOLDER_ID,
      name: 'Root',
      // parentId: ROOT_FOLDER_ID,  // ссылается сам на себя
      createdAt: Date.now(),
      updatedAt: Date.now(),
    })
  }
}

// Год начального сезона: env CONTEST_YEAR, иначе календарный. После первого
// старта год живёт в коллекции seasons и меняется разделом «Сезон» в админке
// (docs/season.md); env остаётся фолбэком пустой БД
function initialSeasonYear(): number {
  const fromEnv = Number(process.env.CONTEST_YEAR)
  if (Number.isInteger(fromEnv) && fromEnv > 0) return fromEnv
  return new Date().getFullYear()
}

// Реестр сезонов. Идемпотентно, но не «лечит» всё:
// - сезонов нет → создаёт активный из CONTEST_YEAR/календаря (первый запуск);
// - активного нет, живёт журнал прерванной смены → НЕ создаёт: новый active
//   сломал бы resume (POST того же targetYear в разделе «Сезон»), предупреждаем;
// - активного нет, журнала нет, но есть архивы (руками удаляли документ) →
//   создаёт из CONTEST_YEAR/календаря и предупреждает
async function initSeasons(db: Db, log: FastifyBaseLogger) {
  const seasons = db.collection('seasons')

  const anySeason = await seasons.findOne({}, { projection: { _id: 1 } })
  if (!anySeason) {
    await seasons.insertOne({ year: initialSeasonYear(), status: 'active', createdAt: Date.now() })
    return
  }

  const active = await seasons.findOne({ status: 'active' }, { projection: { _id: 1 } })
  if (active) return

  const journal = await seasons.findOne({ rolloverTarget: { $exists: true } })
  if (journal) {
    log.warn(`Смена сезона на ${journal.rolloverTarget} прервана: активного сезона нет — продолжите её в админке, раздел «Сезон»`)
    return
  }

  await seasons.insertOne({ year: initialSeasonYear(), status: 'active', createdAt: Date.now() })
  log.warn('В реестре seasons нет активного сезона — создан из CONTEST_YEAR/календаря; проверьте коллекцию вручную')
}

export async function mongodbInit(db: Db, log: FastifyBaseLogger) {
  await initCollections(db)
  await initRootFolder(db)
  await initSeasons(db, log)
}