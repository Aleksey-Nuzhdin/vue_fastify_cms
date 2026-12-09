import { FastifyRequest, FastifyReply } from 'fastify'

import { PagesService } from './pages.service'
import type {
  GetPageQuery,
  CreatePageDto,
  UpdatePageDto,
  UpdateSectionDto,
} from './pages.types'

interface MongoIdParam {
  id: string
}

// slug страницы из URL /api/pages/item/:page
interface PageParam {
  page: string
}

interface SectionParams extends PageParam {
  sectionId: string
}

export function createPagesController(service: PagesService) {
  return {
    // ===== Публичное =====

    findPublicByPage: async (
      request: FastifyRequest<{ Params: PageParam; Querystring: GetPageQuery }>,
    ) => {
      return service.findPublicByPage(request.params.page, request.query.lang, request.query.family)
    },

    // ===== Админка =====

    findAdminList: async (request: FastifyRequest) => service.findAdminList(request.user),

    findAdminById: async (request: FastifyRequest<{ Params: MongoIdParam }>) => {
      return service.findAdminById(request.params.id, request.user)
    },

    create: async (request: FastifyRequest<{ Body: CreatePageDto }>, reply: FastifyReply) => {
      const page = await service.create(request.body)
      return reply.status(201).send(page)
    },

    update: async (request: FastifyRequest<{ Params: MongoIdParam; Body: UpdatePageDto }>) => {
      return service.update(request.params.id, request.body, request.user)
    },

    delete: async (request: FastifyRequest<{ Params: MongoIdParam }>, reply: FastifyReply) => {
      await service.delete(request.params.id)
      return reply.status(204).send()
    },

    // Секция адресуется парой page + sectionId: админка знает её из манифеста
    // страницы, а _id секции ей взять неоткуда
    findSection: async (request: FastifyRequest<{ Params: SectionParams }>) => {
      return service.findSection(request.params.page, request.params.sectionId, request.user)
    },

    findOrphans: async (request: FastifyRequest<{ Params: PageParam }>) => {
      return service.findOrphans(request.params.page, request.user)
    },

    updateSection: async (
      request: FastifyRequest<{ Params: MongoIdParam; Body: UpdateSectionDto }>,
    ) => {
      return service.updateSection(request.params.id, request.body?.data, request.user)
    },

    deleteSection: async (request: FastifyRequest<{ Params: MongoIdParam }>, reply: FastifyReply) => {
      await service.deleteSection(request.params.id, request.user)
      return reply.status(204).send()
    },
  }
}

export type PagesController = ReturnType<typeof createPagesController>
