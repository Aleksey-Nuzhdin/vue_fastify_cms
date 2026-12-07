import { FastifyInstance } from 'fastify'
import { requireAccess } from './../../common/middlewares/authRole.guard'
import { createUsersService } from './users.service'
import { createUsersController } from './users.controller'
import { createUsersRepository } from './users.repository'

export async function usersRoutes(app: FastifyInstance) {
  const repo = createUsersRepository(app.mongo.db)
  const service = createUsersService(repo, app.redis)
  const controller = createUsersController(service)

  app.register(async (adminApp) => {
    adminApp.addHook('preHandler', requireAccess('users:panel'))

    adminApp.get('/all', controller.getAll)
    adminApp.post('/create', controller.create)
    adminApp.delete('/delete/:id', controller.delete)
    adminApp.patch('/update/:id', controller.update)
  })

  // Чтение — отдельно от admin-CRUD: ключ users:read открывает просмотр
  // анкет тем ролям, которым нельзя править (куратор конкурса видит, кто
  // подал заявку)
  app.register(async (readerApp) => {
    readerApp.addHook('preHandler', requireAccess('users:read'))

    readerApp.get('/item/:id', controller.getById)
    readerApp.get('/list', controller.getList)
    // Годы регистрации — опции фильтра в админке (совпадает с book_sib)
    readerApp.get('/years', controller.getYears)
  })
}