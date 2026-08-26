import { FastifyInstance, FastifyRequest, RouteShorthandOptions } from 'fastify'
import { guardAuth } from '../../common/middlewares/authRole.guard'
import { createUsersRepository } from '../users/users.repository'
import { createProfileService } from './profile.service'
import { createProfileController } from './profile.controller'
import type { UpdateProfileDto, ChangePasswordDto } from './profile.types'

//Загрузка аватара идёт мимо воркеров: файл целиком лежит в памяти буфером,
//а sharp жмёт его в пуле libuv. Поэтому ограничиваем сам роут.
//hook: 'preHandler' — чтобы лимитер отработал после guardAuth и увидел request.user,
//иначе на onRequest пользователя ещё нет и ключом стал бы IP (а за ним целый офис).
const guardAvatarUpload: RouteShorthandOptions = {
  ...guardAuth,
  config: {
    rateLimit: {
      max: 5,
      timeWindow: '1 minute',
      hook: 'preHandler',
      keyGenerator: (request: FastifyRequest) => request.user._id,
    },
  },
}

export async function profileRoutes(app: FastifyInstance) {
  const usersRepo = createUsersRepository(app.mongo.db)
  const service = createProfileService(usersRepo)
  const controller = createProfileController(service)

  app.get('/me', guardAuth, controller.getProfile)
  app.patch<{ Body: UpdateProfileDto }>('/update', guardAuth, controller.updateProfile)
  app.patch<{ Body: UpdateProfileDto }>('/upload/avatar', guardAvatarUpload, controller.uploadAvatar)
}
