import { FastifyInstance } from 'fastify'

import { requireAccess } from '../../common/middlewares/authRole.guard'
import { createContentRepository } from '../content/content.repository'
import { createPagesRepository } from './pages.repository'
import { createPagesService } from './pages.service'
import { createPagesController } from './pages.controller'

// Раздел открыт и куратору ярмарки (pages:panel), но какие страницы ему
// доступны, решает сервис по slug (canEditPage). Создать и удалить страницу —
// это структура сайта, только pages:write

export async function pagesRoutes(app: FastifyInstance) {
  const repo = createPagesRepository(app.mongo.db)

  // Пустая секция рождается из initionalValues своей формы, а формы живут в
  // контент-модуле — берём их его же репозиторием, а не запросом мимо него
  const contentRepo = createContentRepository(app.mongo.db)
  const service = createPagesService(repo, (id, lang) => contentRepo.getConfigById(id, lang))
  const controller = createPagesController(service)

  // Публичное: собранная страница, язык уже выбран
  app.get('/item/:page', controller.findPublicByPage)

  app.register(async (adminApp) => {
    adminApp.addHook('preHandler', requireAccess('pages:panel'))

    adminApp.get('/admin/list', controller.findAdminList)
    adminApp.get('/admin/item/:id', controller.findAdminById)
    adminApp.patch('/admin/update/:id', controller.update)

    adminApp.register(async (structureApp) => {
      structureApp.addHook('preHandler', requireAccess('pages:write'))

      structureApp.post('/admin/create', controller.create)
      structureApp.delete('/admin/delete/:id', controller.delete)
    })

    adminApp.get('/admin/section/:page/:sectionId', controller.findSection)
    adminApp.patch('/admin/section/update/:id', controller.updateSection)
    adminApp.delete('/admin/section/delete/:id', controller.deleteSection)
    adminApp.get('/admin/orphans/:page', controller.findOrphans)
  })
}
