import type { Db, Document, Filter, WithId } from 'mongodb'
import { ObjectId } from 'mongodb'

import { ROOT_FOLDER_ID } from '../../plugins/mongodb/mongodb.init'
import type { PageData, SeasonStats } from '@shared/types'
import type { SeasonDocument } from './seasons.types'

// Батч bulkWrite: коллекции сезона — тысячи документов в худшем случае,
// держать их в памяти всё разом незачем
const ARCHIVE_BATCH = 500

// «Архив YYYY» — системная папка в корне файлового менеджера. Диск при
// архивации не трогается: дерево папок живёт только в БД, файлы уезжают
// вместе с их папками
const archiveFolderName = (year: number) => `Архив ${year}`
const ARCHIVE_FOLDER_PATTERN = /^Архив \d{4}$/

// Сезонные справочники, уходящие в снапшот сезона. Подписи опций хранятся
// здесь, а в документах данных — только ключи. Все четыре меняются от сезона
// к сезону, поэтому живой справочник показывал бы архиву подписи текущего года
// (у сезонов, заархивированных до появления program-*, ключей в снапшоте нет —
// архив делает фолбэк на живые справочники)
const SNAPSHOT_DICTIONARIES = [
  'section',
  'festival-days',
  'program-directions',
  'program-venues',
]

// Выкидывает метку среза из архивной копии перед возвратом в активную
// коллекцию: seasonYear — принадлежность архиву, активным документам она не нужна
function stripSeasonYear<T extends Document>(doc: T): T {
  const copy = { ...doc }
  delete copy.seasonYear
  return copy
}

export function createSeasonsRepository(db: Db) {
  const seasons = db.collection<SeasonDocument>('seasons')
  const folders = db.collection('folders')
  const files = db.collection('files')

  // ——— реестр сезонов ———

  const findActiveSeason = () =>
    seasons.findOne({ status: 'active' }, { sort: { year: -1 } })

  const findSeasonByYear = (year: number) =>
    seasons.findOne({ year })

  // Живой журнал смены на конкретный год (resume) и на любой (блокировка
  // новой смены, пока не разобрана прерванная)
  const findRolloverJournal = (targetYear: number) =>
    seasons.findOne({ rolloverTarget: targetYear })
  const findAnyRolloverJournal = () =>
    seasons.findOne({ rolloverTarget: { $exists: true } })

  const listArchivedSeasons = () =>
    seasons.find({ status: 'archived' }, { sort: { year: -1 } }).toArray()

  // Гасит сезон и ОДНИМ апдейтом пишет журнал: падение после этой строки
  // оставит документ, по которому смену можно продолжить
  const markArchived = (year: number, rolloverTarget: number, at: number) =>
    seasons.updateOne(
      { year },
      { $set: { status: 'archived', rolloverTarget, archivedAt: at } },
    )

  // Включает сезон: создать новый или разбудить архивный. Единственность
  // активного держит частичный unique-индекс, дубль уронится в 11000
  const markActive = (year: number) =>
    seasons.updateOne(
      { year },
      { $set: { status: 'active' }, $setOnInsert: { createdAt: Date.now() } },
      { upsert: true },
    )

  const setArchiveResult = (
    year: number,
    data: { archiveFolderId?: ObjectId, stats?: SeasonStats, snapshots?: SeasonDocument['snapshots'] },
  ) => {
    const $set: Record<string, unknown> = {}
    if (data.archiveFolderId !== undefined) $set.archiveFolderId = data.archiveFolderId
    if (data.stats !== undefined) $set.stats = data.stats
    if (data.snapshots !== undefined) $set.snapshots = data.snapshots
    if (!Object.keys($set).length) return Promise.resolve()
    return seasons.updateOne({ year }, { $set })
  }

  const clearRolloverJournal = (year: number) =>
    seasons.updateOne({ year }, { $unset: { rolloverTarget: '' } })

  // ——— архивация / восстановление данных ———

  // Копия среза в архив replaceOne по _id: upsert, а не insert — повтор
  // смены после падения не падает на дублях ключа
  const archiveSlice = async (
    activeName: 'reports' | 'guests' | 'events',
    archiveName: 'reportsArchive' | 'guestsArchive' | 'eventsArchive',
    filter: Filter<Document>,
    seasonYear: number,
  ) => {
    const docs = await db.collection(activeName).find(filter).toArray()
    if (!docs.length) return { ids: [] as ObjectId[], count: 0 }

    const archive = db.collection(archiveName)
    for (let i = 0; i < docs.length; i += ARCHIVE_BATCH) {
      const batch = docs.slice(i, i + ARCHIVE_BATCH)
      await archive.bulkWrite(batch.map(doc => ({
        replaceOne: {
          filter: { _id: doc._id },
          replacement: { ...doc, seasonYear },
          upsert: true,
        },
      })))
    }
    return { ids: docs.map(doc => doc._id), count: docs.length }
  }

  const deleteActiveByIds = async (name: 'reports' | 'guests' | 'events', ids: ObjectId[]) => {
    if (!ids.length) return 0
    const res = await db.collection(name).deleteMany({ _id: { $in: ids } })
    return res.deletedCount
  }

  // Голоса — копия по тройке {userId, contestYear, nomination}, не по _id:
  // уникальность держала активная коллекция, а в архиве тройка может уже
  // лежать от прошлого цикла «архив → вернуть → снова архивировать»
  const archiveVotes = async (fromYear: number) => {
    const filter = { contestYear: fromYear }
    const docs = await db.collection('votes').find(filter).toArray()
    if (!docs.length) return 0

    const archive = db.collection('votesArchive')
    for (let i = 0; i < docs.length; i += ARCHIVE_BATCH) {
      const batch = docs.slice(i, i + ARCHIVE_BATCH)
      await archive.bulkWrite(batch.map(doc => {
        const { _id, ...fields } = doc
        return {
          updateOne: {
            filter: { userId: fields.userId, contestYear: fields.contestYear, nomination: fields.nomination },
            update: { $set: { ...fields, seasonYear: fromYear }, $setOnInsert: { _id } },
            upsert: true,
          },
        }
      }))
    }
    await db.collection('votes').deleteMany(filter)
    return docs.length
  }

  // Пересечение публичных id архива целевого года с активными: slug мог
  // занять гость/событие, созданное в окно смены. id — публичный URL,
  // молчаливое переименование отвергнуто: конфликт должен быть заметным
  const findIdConflicts = async (
    archiveName: 'guestsArchive' | 'eventsArchive',
    seasonYear: number,
  ): Promise<string[]> => {
    const activeName = archiveName === 'guestsArchive' ? 'guests' : 'events'
    const [archiveIds, activeIds] = await Promise.all([
      db.collection(archiveName).distinct('id', { seasonYear }),
      db.collection(activeName).distinct('id'),
    ])
    const active = new Set(activeIds as string[])
    return (archiveIds as string[]).filter(id => active.has(id))
  }

  // Возврат документов из архива replaceOne по _id (upsert) — метка среза
  // выкидывается. Повтор смены не ломается: скопированное уже удалено из
  // архива, срез пуст
  const restoreSlice = async (
    archiveName: 'reportsArchive' | 'guestsArchive' | 'eventsArchive',
    activeName: 'reports' | 'guests' | 'events',
    seasonYear: number,
  ) => {
    const filter = { seasonYear }
    const docs = await db.collection(archiveName).find(filter).toArray()
    if (!docs.length) return 0

    const active = db.collection(activeName)
    for (let i = 0; i < docs.length; i += ARCHIVE_BATCH) {
      const batch = docs.slice(i, i + ARCHIVE_BATCH)
      await active.bulkWrite(batch.map(doc => ({
        replaceOne: {
          filter: { _id: doc._id },
          replacement: stripSeasonYear(doc),
          upsert: true,
        },
      })))
    }
    await db.collection(archiveName).deleteMany(filter)
    return docs.length
  }

  // Голоса возвращаются по той же тройке: голос, отданный в окно смены,
  // поглощается вместо ошибки уникального индекса
  const restoreVotes = async (seasonYear: number) => {
    const filter = { seasonYear }
    const docs = await db.collection('votesArchive').find(filter).toArray()
    if (!docs.length) return 0

    const active = db.collection('votes')
    for (let i = 0; i < docs.length; i += ARCHIVE_BATCH) {
      const batch = docs.slice(i, i + ARCHIVE_BATCH)
      await active.bulkWrite(batch.map(doc => {
        const { _id, ...fields } = stripSeasonYear(doc)
        return {
          updateOne: {
            filter: { userId: doc.userId, contestYear: doc.contestYear, nomination: doc.nomination },
            // _id — только в $setOnInsert: $set по _id менял бы неизменяемое
            // поле на найденном документе, а один путь в двух операторах
            // одного апдейта Mongo отвергает как конфликт
            update: { $set: fields, $setOnInsert: { _id } },
            upsert: true,
          },
        }
      }))
    }
    await db.collection('votesArchive').deleteMany(filter)
    return docs.length
  }

  // ——— файловое хранилище: только записи в БД, диск не трогаем ———

  // «Архив YYYY» в корне: ищем по имени — папка могла остаться от прошлой
  // смены (архив → откат → снова архив)
  const findOrCreateArchiveFolder = async (year: number): Promise<WithId<Document>> => {
    const name = archiveFolderName(year)
    const existing = await folders.findOne({ parentId: ROOT_FOLDER_ID, name })
    if (existing) return existing

    const createdAt = Date.now()
    const created = await folders.insertOne({ parentId: ROOT_FOLDER_ID, name, createdAt, updatedAt: createdAt })
    return { _id: created.insertedId, parentId: ROOT_FOLDER_ID, name, createdAt, updatedAt: createdAt }
  }

  // Папки, которые нельзя уносить в архив: архивные папки всех сезонов
  // (по реестру) и любая папка в корне с системным именем — страховка от
  // вложения архивов друг в друга, если у документа реестра нет ссылки
  // (например, смена прервалась до шага файлов)
  const protectedTopFolderIds = async (): Promise<ObjectId[]> => {
    const ids = new Set<ObjectId>()
    const seasonDocs = await seasons.find({}, { projection: { archiveFolderId: 1 } }).toArray()
    for (const doc of seasonDocs) if (doc.archiveFolderId) ids.add(doc.archiveFolderId)

    const byName = await folders
      .find({ parentId: ROOT_FOLDER_ID, name: { $regex: ARCHIVE_FOLDER_PATTERN } }, { projection: { _id: 1 } })
      .toArray()
    for (const doc of byName) ids.add(doc._id)
    return [...ids]
  }

  // Архивация файлов переподчинением: папки верхнего уровня уезжают под
  // архивную ВМЕСТЕ со всем содержимым (вложенные документы не трогаем —
  // они едут с родителем), файлы прямо в корне — в архивную папку. Так
  // структура, которую админ построил в корне, сохраняется внутри архива
  const moveTopFoldersAndRootFilesTo = async (archiveFolderId: ObjectId) => {
    const now = Date.now()
    const protectedIds = await protectedTopFolderIds()

    const foldersMoved = await folders.updateMany(
      { parentId: ROOT_FOLDER_ID, _id: { $nin: protectedIds } },
      { $set: { parentId: archiveFolderId, updatedAt: now } },
    )
    const filesMoved = await files.updateMany(
      { folderId: ROOT_FOLDER_ID },
      { $set: { folderId: archiveFolderId, updatedAt: now } },
    )
    return { folders: foldersMoved.modifiedCount, files: filesMoved.modifiedCount }
  }

  // Обратный переезд: папки из-под архивной — в корень, файлы в самой
  // архивной — в корень (вложенные файлы едут со своими папками)
  const restoreFoldersAndFilesToRoot = async (archiveFolderId: ObjectId) => {
    const now = Date.now()
    const foldersMoved = await folders.updateMany(
      { parentId: archiveFolderId },
      { $set: { parentId: ROOT_FOLDER_ID, updatedAt: now } },
    )
    const filesMoved = await files.updateMany(
      { folderId: archiveFolderId },
      { $set: { folderId: ROOT_FOLDER_ID, updatedAt: now } },
    )
    return { folders: foldersMoved.modifiedCount, files: filesMoved.modifiedCount }
  }

  // Сколько файлов в поддереве папки (папок в системе мало, обход дёшев)
  const countFilesInFolderTree = async (folderId: ObjectId) => {
    const allIds = [folderId]
    let frontier = [folderId]
    while (frontier.length) {
      const children = await folders
        .find({ parentId: { $in: frontier } }, { projection: { _id: 1 } })
        .toArray()
      frontier = children.map(doc => doc._id)
      allIds.push(...frontier)
    }
    return files.countDocuments({ folderId: { $in: allIds } })
  }

  // ——— справочники и счётчики ———

  // Сезонные справочники для снапшота: оба языка, без _id — копия данных,
  // а не живой документ
  const findSeasonDictionaries = async (): Promise<PageData[]> => {
    const docs = await db.collection('content')
      .find({ type: 'content', id: { $in: SNAPSHOT_DICTIONARIES } })
      .toArray()
    return docs.map(doc => {
      const copy = { ...doc } as Record<string, unknown>
      delete copy._id
      return copy as unknown as PageData
    })
  }

  // applications — слот заявок SeasonStats: в ядре его ведут доклады
  // (reports/reportsArchive, при смене сезона уезжают в архив целиком)
  const countActiveData = async (): Promise<Omit<SeasonStats, 'files'>> => ({
    applications: await db.collection('reports').countDocuments(),
    votes: await db.collection('votes').countDocuments(),
    guests: await db.collection('guests').countDocuments(),
    events: await db.collection('events').countDocuments(),
  })

  // Статистика сезона из архивов — истина о содержимом, а не о текущем
  // прогоне: повтор смены (resume) считает так же честно, как первый проход
  const countArchivedData = async (seasonYear: number): Promise<Omit<SeasonStats, 'files'>> => ({
    applications: await db.collection('reportsArchive').countDocuments({ seasonYear }),
    votes: await db.collection('votesArchive').countDocuments({ seasonYear }),
    guests: await db.collection('guestsArchive').countDocuments({ seasonYear }),
    events: await db.collection('eventsArchive').countDocuments({ seasonYear }),
  })

  return {
    findActiveSeason,
    findSeasonByYear,
    findRolloverJournal,
    findAnyRolloverJournal,
    listArchivedSeasons,
    markArchived,
    markActive,
    setArchiveResult,
    clearRolloverJournal,

    archiveSlice,
    deleteActiveByIds,
    archiveVotes,
    findIdConflicts,
    restoreSlice,
    restoreVotes,

    findOrCreateArchiveFolder,
    moveTopFoldersAndRootFilesTo,
    restoreFoldersAndFilesToRoot,
    countFilesInFolderTree,

    findSeasonDictionaries,
    countActiveData,
    countArchivedData,
  }
}

export type SeasonsRepository = ReturnType<typeof createSeasonsRepository>
