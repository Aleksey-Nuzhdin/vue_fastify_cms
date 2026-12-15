import { fetcher } from '@/shared/api'
import type { SeasonState, ChangeSeasonResult } from '@shared/types'

// Смена симметрична: «вперёд на следующий год» и «откат на прежний» —
// один и тот же POST с targetYear, различие только в наличии архива у
// целевого года (алгоритм и идемпотентность — docs/season.md)
export const adminSeasonsApi = {
  fetchState: (): Promise<SeasonState> => fetcher.get('/seasons/state'),

  change: (targetYear: number): Promise<ChangeSeasonResult> =>
    fetcher.post('/seasons/change', { targetYear }),
}
