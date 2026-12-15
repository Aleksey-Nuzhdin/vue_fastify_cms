import path from 'path'
import { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify'
import { usersRoutes } from '../modules/users/users.routes'
import { authRoutes } from '../modules/auth/auth.routes'
import { storageRouter } from '../modules/storage/storage.routes'
import { contentRoutes } from '../modules/content/content.routes'
import { profileRoutes } from '../modules/profile/profile.routes'
import { uploadRoutes } from '../modules/upload/upload.routes'
import { reportsRoutes } from '../modules/reports/reports.routes'
import { pagesRoutes } from '../modules/pages/pages.routes'
import { newsRoutes } from '../modules/news/news.routes'
import { createNewsRepository } from '../modules/news/news.repository'
import { createNewsService } from '../modules/news/news.service'
import { seasonsRoutes } from '../modules/seasons/seasons.routes'
import { createSpaHtmlService } from '../services/spaHtml.service'

export const routes: FastifyPluginAsync = async (app) => {
  app.register(async () => {
    app.register(usersRoutes, { prefix: '/users' })
    app.register(authRoutes, { prefix: '/auth' })
    app.register(storageRouter, { prefix: '/storage' }) //files | folder
    app.register(contentRoutes, { prefix: '/content' }) //data | config
    app.register(profileRoutes, { prefix: '/profile' })
    app.register(reportsRoutes, { prefix: '/reports' })
    app.register(pagesRoutes, { prefix: '/pages' })
    app.register(newsRoutes, { prefix: '/news' })
    app.register(seasonsRoutes, { prefix: '/seasons' })
  }, { prefix: '/api' })
  
  app.register(uploadRoutes, { prefix: '/upload' })

  app.get('/health', async () => ({ status: 'ok' }))

  // Сервис новостей нужен spaHtml (og-резолвер /news/:id). newsRoutes собирает
  // свой экземпляр — сервисы стейтлес, дубликат безвреден
  const newsService = createNewsService(createNewsRepository(app.mongo.db))
  const spaHtml = createSpaHtmlService(newsService)

  // index.html отдаётся не файлом, а строкой: в неё подставляются og-теги
  // страницы, иначе превью ссылки в мессенджерах будет пустым
  const sendSpa = async (request: FastifyRequest, reply: FastifyReply) => {
    const html = await spaHtml.render(request)
    if (html) return reply.type('text/html; charset=utf-8').send(html)

    return reply.sendFile('index.html', path.join(process.cwd(), 'public'))
  }

  // Корень перехватываем явно: до setNotFoundHandler он не доходит — на «/»
  // отвечает wildcard-роут @fastify/static, отдавая index.html как файл.
  // Точный роут в дереве маршрутов приоритетнее wildcard, так что перебивает
  // его именно здесь, не трогая раздачу остальной статики
  app.get('/', sendSpa)

  app.setNotFoundHandler(async (request, reply) => {
    if (request.method === 'GET' && !request.url.startsWith('/api/') && !request.url.startsWith('/upload/')) {
      return sendSpa(request, reply)
    }
    return reply.code(404).send({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Not found' },
    })
  })
}