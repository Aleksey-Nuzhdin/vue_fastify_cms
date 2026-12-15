import type { FastifyRequest } from 'fastify'

import type { ChangeSeasonDto } from '@shared/types'
import type { SeasonsService } from './seasons.service'

export function createSeasonsController(service: SeasonsService) {
  return {
    // Всё, что рисует раздел «Сезон»: текущий год, счётчики активных
    // данных, список архивов
    getState: async () => service.getState(),

    change: async (request: FastifyRequest<{ Body: ChangeSeasonDto }>) => {
      // Пустое/битое тело даёт NaN — его отсечёт валидация в сервисе (400)
      return service.changeSeason(Number(request.body?.targetYear))
    },
  }
}

export type SeasonsController = ReturnType<typeof createSeasonsController>
