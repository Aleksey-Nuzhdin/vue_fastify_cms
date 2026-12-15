import type { ObjectId } from 'mongodb'
import type { SeasonStats, SeasonStatus } from '@shared/types'
import type { PageData } from '@shared/types'

// Документ реестра сезонов (коллекция seasons). Активен всегда один — это
// держит частичный unique-индекс в mongodb.init; архивных сколько угодно,
// дырки по годам — норма (откат оставляет архивы по обе стороны активного).
//
// Поля, кроме year/status, заполняются при архивации сезона
export interface SeasonDocument {
  year: number
  status: SeasonStatus
  // Папка «Архив YYYY» в корне файлового менеджера, куда уехали файлы сезона
  archiveFolderId?: ObjectId
  // Когда сезон уходил в архив (последняя архивация; у активного поля нет)
  archivedAt?: number
  // ЖУРНАЛ прерванной смены: на какой год шли, когда процесс упал. Отсутствие
  // поля = незавершённых смен нет. Пишется в markArchived ДО переворота года,
  // снимается в конце смены: повторный POST того же targetYear доезжает
  // (resume), а любой другой — блокируется, пока прерванная не разобрана
  rolloverTarget?: number
  stats?: SeasonStats
  // Снапшот сезонных справочников на момент архивации: номинации (section),
  // дни (festival-days), направления и площадки программы
  // (program-directions, program-venues), ru+en. В документах сезонных данных
  // хранятся ключи опций, подписи подтягиваются из content при чтении — без
  // снапшота архив потерял бы подписи после правки живого справочника.
  // program-* появились позже остальных: у сезонов, заархивированных до
  // расширения, этих ключей нет — архивные витрины берут тогда живой справочник
  snapshots?: {
    section: PageData[]
    festivalDays: PageData[]
    programDirections: PageData[]
    programVenues: PageData[]
  }
  createdAt?: number
}
