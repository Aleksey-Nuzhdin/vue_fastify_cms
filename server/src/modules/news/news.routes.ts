import { FastifyInstance } from 'fastify'

import { requireAccess } from '../../common/middlewares/authRole.guard'
import { createNewsRepository } from './news.repository'
import { createNewsService } from './news.service'
import { createNewsController } from './news.controller'

// Права на новости проверяются в одном месте — ключ ACCESS['news:write']
// (в ядре это contentCurator; admin и superAdmin проходят всегда). Новой роли
// для новостей достаточно строки в таблице, больше нигде правка не нужна
const requireNewsEditor = requireAccess('news:write')

export async function newsRoutes(app: FastifyInstance) {
  const repo = createNewsRepository(app.mongo.db)
  const service = createNewsService(repo)
  const controller = createNewsController(service)

  // Публичное: лента для страницы /news и карточка для /news/:id.
  // Отдаются только новости с isShow: true, у которых дата публикации
  // уже наступила, без служебных полей.
  app.get('/list', controller.findList)
  app.get('/item/:id', controller.findPublicById)

  // Админка: полный документ с обоими языками и CRUD
  app.register(async (adminApp) => {
    adminApp.addHook('preHandler', requireNewsEditor)
    adminApp.get('/admin/list', controller.findAdminList)
    adminApp.get('/admin/item/:id', controller.findAdminById)
    adminApp.post('/admin/create', controller.create)
    adminApp.patch('/admin/update/:id', controller.update)
    adminApp.delete('/admin/delete/:id', controller.delete)
  })
}
