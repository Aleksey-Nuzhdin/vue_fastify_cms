import { FastifyInstance } from 'fastify'

import type { ChangeSeasonDto } from '@shared/types'
import { requireAccess } from '../../common/middlewares/authRole.guard'
import { createSeasonsRepository } from './seasons.repository'
import { createSeasonsService } from './seasons.service'
import { createSeasonsController } from './seasons.controller'

// Смена сезона — симметричная операция (вперёд и откат одним механизмом):
// текущие данные уходят в архивы с меткой seasonYear, данные целевого года
// достаются обратно. Права — в таблице ACCESS: раздел виден по season:panel,
// сама смена — закрытый список season:manage (superAdmin + seasonCurator).
// Алгоритм и идемпотентность — seasons.service и docs/season.md
export async function seasonsRoutes(app: FastifyInstance) {
  const repo = createSeasonsRepository(app.mongo.db)
  const service = createSeasonsService(repo, app.redis, app.log)
  const controller = createSeasonsController(service)

  app.get('/state', { preHandler: requireAccess('season:panel') }, controller.getState)
  app.post<{ Body: ChangeSeasonDto }>('/change', { preHandler: requireAccess('season:manage') }, controller.change)
}
