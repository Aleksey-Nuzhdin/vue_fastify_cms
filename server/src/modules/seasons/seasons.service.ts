import { randomUUID } from 'node:crypto'
import type { FastifyBaseLogger } from 'fastify'
import type { FastifyRedis } from '@fastify/redis'

import { validationError, conflictError, internalError } from '../../common/errors'
import type { ChangeSeasonResult, SeasonState, SeasonStats } from '@shared/types'
import type { SeasonsRepository } from './seasons.repository'

// Лок смены сезона: транзакций нет (Mongo standalone), это единственный
// барьер против двух параллельных смен. Снимается по токену — чужой не
// трогаем. TTL — страховка от упавшего держателя: смена недотяжелее лока
const ROLLOVER_LOCK_KEY = 'seasons:rollover'
const ROLLOVER_LOCK_TTL_SEC = 600

// Границы года: сегмент, в котором заведомо живут конкурсы проекта
const MIN_YEAR = 2000
const MAX_YEAR = 2100

export function createSeasonsService(
  repo: SeasonsRepository,
  redis: FastifyRedis,
  log: FastifyBaseLogger,
) {
  // Фолбэк пустого реестра — тот же, что у resolveContestYear: env и календарь
  const fallbackYear = () => {
    const fromEnv = Number(process.env.CONTEST_YEAR)
    if (Number.isInteger(fromEnv) && fromEnv > 0) return fromEnv
    return new Date().getFullYear()
  }

  const getState = async (): Promise<SeasonState> => {
    const [active, activeCounts, archived] = await Promise.all([
      repo.findActiveSeason(),
      repo.countActiveData(),
      repo.listArchivedSeasons(),
    ])

    return {
      currentYear: active?.year ?? fallbackYear(),
      activeCounts,
      archives: archived.map(season => ({
        year: season.year,
        archivedAt: season.archivedAt ?? null,
        stats: season.stats ?? null,
      })),
    }
  }

  const runChange = async (targetYear: number): Promise<ChangeSeasonResult> => {
    // ЖУРНАЛ ПЕРВЫМ: между markArchived и markActive активного сезона нет,
    // fresh-ветка без журнала умирала бы на 500 именно в этом окне
    const journal = await repo.findRolloverJournal(targetYear)
    let fromYear: number

    if (journal) {
      // resume прерванной смены: fromYear читаем из журнала, markArchived
      // уже выполнен — повторять его не надо, все шаги идемпотентны
      fromYear = journal.year
    } else {
      // прерванная чужая смена не даёт начать новую — сначала разобрать её
      const stale = await repo.findAnyRolloverJournal()
      if (stale) throw conflictError(`Interrupted season rollover to ${stale.rolloverTarget} exists — resume it first`)

      const active = await repo.findActiveSeason()
      if (!active) throw internalError('No active season')
      if (active.year === targetYear) throw conflictError('Target year equals the current season')
      fromYear = active.year

      // ПЕРЕВОРОТ ГОДА ПЕРВЫМ: голоса, созданные ниже по коду,
      // получают новый год и не попадают в архив по фильтру contestYear.
      // Журнал пишется тем же апдейтом — падение после него продолжаемо
      await repo.markArchived(fromYear, targetYear, Date.now())
    }
    await repo.markActive(targetYear)

    log.info(`Season rollover started: ${fromYear} → ${targetYear}`)

    // Архивация данных fromYear. Голоса — по contestYear (созданное после
    // переворота остаётся активным); доклады/гости/события — всё: полю year
    // гостя верить нельзя, у события и доклада поля года нет. Доклады идут
    // в слот заявок движка (SeasonStats.applications — счётчик «Заявки»)
    const archivedReports = await repo.archiveSlice('reports', 'reportsArchive', {}, fromYear)
    await repo.deleteActiveByIds('reports', archivedReports.ids)
    const archivedVotes = await repo.archiveVotes(fromYear)
    const archivedGuests = await repo.archiveSlice('guests', 'guestsArchive', {}, fromYear)
    await repo.deleteActiveByIds('guests', archivedGuests.ids)
    const archivedEvents = await repo.archiveSlice('events', 'eventsArchive', {}, fromYear)
    await repo.deleteActiveByIds('events', archivedEvents.ids)

    // Файлы — переподчинением папок, диск не трогается
    const archiveFolder = await repo.findOrCreateArchiveFolder(fromYear)
    await repo.moveTopFoldersAndRootFilesTo(archiveFolder._id)
    await repo.setArchiveResult(fromYear, { archiveFolderId: archiveFolder._id })

    // Снапшот сезонных справочников — в документ архивируемого сезона
    const dictionaries = await repo.findSeasonDictionaries()
    await repo.setArchiveResult(fromYear, {
      snapshots: {
        section: dictionaries.filter(doc => doc.id === 'section'),
        festivalDays: dictionaries.filter(doc => doc.id === 'festival-days'),
        programDirections: dictionaries.filter(doc => doc.id === 'program-directions'),
        programVenues: dictionaries.filter(doc => doc.id === 'program-venues'),
      },
    })

    // Восстановление targetYear: архива может не быть — тогда просто пусто.
    // Slug-конфликт (окно смены) — заметный отказ, а не молчаливая подмена
    const conflicts = [
      ...await repo.findIdConflicts('guestsArchive', targetYear),
      ...await repo.findIdConflicts('eventsArchive', targetYear),
    ]
    if (conflicts.length) throw conflictError(`Public id conflict: ${conflicts.join(', ')}`)

    const restoredReports = await repo.restoreSlice('reportsArchive', 'reports', targetYear)
    const restoredVotes = await repo.restoreVotes(targetYear)
    const restoredGuests = await repo.restoreSlice('guestsArchive', 'guests', targetYear)
    const restoredEvents = await repo.restoreSlice('eventsArchive', 'events', targetYear)

    // Файлы целевого года — из его архивной папки в корень. Считаем ДО
    // переезда: в самой папке лежат только корневые файлы, остальные едут
    // со своими папками и в modifiedCount не попадают
    const targetSeason = await repo.findSeasonByYear(targetYear)
    let restoredFiles = 0
    if (targetSeason?.archiveFolderId) {
      restoredFiles = await repo.countFilesInFolderTree(targetSeason.archiveFolderId)
      await repo.restoreFoldersAndFilesToRoot(targetSeason.archiveFolderId)
    }

    const restoredCounts: SeasonStats = {
      applications: restoredReports,
      votes: restoredVotes,
      guests: restoredGuests,
      events: restoredEvents,
      files: restoredFiles,
    }

    // Финал: статистика — из архивов (истина о содержимом), журнал снят
    const archivedCounts = await repo.countArchivedData(fromYear)
    const stats: SeasonStats = {
      ...archivedCounts,
      files: await repo.countFilesInFolderTree(archiveFolder._id),
    }
    await repo.setArchiveResult(fromYear, { stats })
    await repo.clearRolloverJournal(fromYear)

    log.info({ fromYear, targetYear, stats, restoredCounts }, 'Season rollover done')

    return {
      currentYear: targetYear,
      archived: { year: fromYear, counts: stats },
      restored: Object.values(restoredCounts).some(count => count > 0)
        ? { year: targetYear, counts: restoredCounts }
        : null,
    }
  }

  const changeSeason = async (targetYear: number): Promise<ChangeSeasonResult> => {
    if (!Number.isInteger(targetYear) || targetYear < MIN_YEAR || targetYear > MAX_YEAR) {
      throw validationError(`Target year must be an integer between ${MIN_YEAR} and ${MAX_YEAR}`)
    }

    const lockToken = randomUUID()
    const lockSet = await redis.set(ROLLOVER_LOCK_KEY, lockToken, 'EX', ROLLOVER_LOCK_TTL_SEC, 'NX')
    if (lockSet !== 'OK') throw conflictError('Season rollover already in progress')

    try {
      return await runChange(targetYear)
    } finally {
      // Снимаем только свой лок: за TTL кто-то другой мог взять свой
      const current = await redis.get(ROLLOVER_LOCK_KEY)
      if (current === lockToken) await redis.del(ROLLOVER_LOCK_KEY)
    }
  }

  return { getState, changeSeason }
}

export type SeasonsService = ReturnType<typeof createSeasonsService>
