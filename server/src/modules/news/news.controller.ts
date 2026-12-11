import { FastifyRequest, FastifyReply } from 'fastify'

import { NewsService } from './news.service'
import type { GetNewsQuery, CreateNewsDto, UpdateNewsDto } from './news.types'

interface MongoIdParam {
  id: string
}

// Человекочитаемый id из URL /news/:id
interface NewsIdParam {
  id: string
}

export function createNewsController(service: NewsService) {
  return {
    // ===== Публичное =====

    findList: async (request: FastifyRequest<{ Querystring: GetNewsQuery }>) => {
      const { lang, skip, limit } = request.query
      return service.findList({ lang, skip, limit })
    },

    findPublicById: async (
      request: FastifyRequest<{ Params: NewsIdParam; Querystring: GetNewsQuery }>,
    ) => {
      return service.findPublicById(request.params.id, request.query.lang)
    },

    // ===== Админка =====

    findAdminList: async (request: FastifyRequest<{ Querystring: GetNewsQuery }>) => {
      const { skip, limit } = request.query
      return service.findAdminList({ skip, limit })
    },

    findAdminById: async (request: FastifyRequest<{ Params: MongoIdParam }>) => {
      return service.findAdminById(request.params.id)
    },

    create: async (request: FastifyRequest<{ Body: CreateNewsDto }>, reply: FastifyReply) => {
      const news = await service.create(request.body)
      return reply.status(201).send(news)
    },

    update: async (request: FastifyRequest<{ Params: MongoIdParam; Body: UpdateNewsDto }>) => {
      return service.update(request.params.id, request.body)
    },

    delete: async (request: FastifyRequest<{ Params: MongoIdParam }>, reply: FastifyReply) => {
      await service.delete(request.params.id)
      return reply.status(204).send()
    },
  }
}

export type NewsController = ReturnType<typeof createNewsController>
