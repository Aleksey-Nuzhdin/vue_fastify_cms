// Сезон и его смена (раздел «Сезон» в админке).
//
// Год активного сезона хранится в коллекции seasons (не в env): смена года —
// операция раздела «Сезон», симметричная для перехода вперёд и отката.
// При смене годо-зависимые данные (заявки, голоса, гости, программа) уходят
// в архивные коллекции с меткой seasonYear, данные целевого года
// достаются из архива обратно. Подробнее — docs/season.md.

// Статус сезона в реестре. Активен всегда один (держит частичный unique-
// индекс seasons по status: 'active'); архивных сколько угодно, дырки в
// годах — норма (откат 2028 → 2027 оставит архив 2026, 2028 при активном 2027)
export type SeasonStatus = 'active' | 'archived'

// Сколько документов ушло в архив / вернулось при смене сезона.
// files — сколько файлов переехало в папку «Архив YYYY» (записи в дереве
// файлового менеджера, диск не трогается)
export interface SeasonStats {
  applications: number
  votes: number
  guests: number
  events: number
  files: number
}

// Строка списка архивов для раздела «Сезон»
export interface SeasonArchiveSummary {
  year: number
  // Когда сезон уходил в архив (последняя архивация); null — не задано
  archivedAt: number | null
  stats: SeasonStats | null
}

// Ответ GET /api/seasons/state: всё, что рисует раздел
export interface SeasonState {
  currentYear: number
  // Что сейчас лежит в активных коллекциях (уйдёт в архив при смене)
  activeCounts: Omit<SeasonStats, 'files'>
  archives: SeasonArchiveSummary[]   // по убыванию года
}

export interface ChangeSeasonDto {
  // Год, на который переключаемся. Вперёд на пустой год = архивируем текущее,
  // активное остаётся пустым; назад = откат (текущее в архив, целевое из архива)
  targetYear: number
}

// Ответ POST /api/seasons/change
export interface ChangeSeasonResult {
  currentYear: number
  // Что ушло в архив при этой смене; null — resumed-повтор без остатков
  archived: { year: number; counts: SeasonStats } | null
  // Что вернулось из архива; null — у целевого года архива не было
  restored: { year: number; counts: SeasonStats } | null
}
