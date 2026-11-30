import { FastifyInstance } from 'fastify'
import { guardAdmin, requireAccess } from '../../../common/middlewares/authRole.guard'
import { createFilesService } from './files.service'
import { createFilesController } from './files.controller'
import { createFilesRepository } from './files.repository'
import { createFoldersRepository } from '../folders/folders.repository'

export async function filesRouter(app: FastifyInstance) {
  const repo = createFilesRepository(app.mongo.db)
  const folderRepo = createFoldersRepository(app.mongo.db)
  const service = createFilesService(repo, folderRepo)
  const controller = createFilesController(service)

  // storage:read уже проверен хуком storageRouter
  app.get('/all', guardAdmin, controller.getAll)
  app.get('/folder/:id', controller.getListByFolderId)
  app.get('/item/:id', controller.getById)

  app.register(async (writer) => {
    writer.addHook('preHandler', requireAccess('storage:write'))

    writer.post('/create', controller.create)
    writer.patch('/update/:id', controller.update)
    writer.delete('/delete/:id', controller.delete)
  })
  //TD Добавить обновление файла ( с сохранением обсалютного пути )
}