import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify'
import type { ApiErrorCode } from '@shared/types'
import { isAppError, payloadTooLargeError } from './errors.factory'

// Ошибки @fastify/multipart про превышение лимитов загрузки: свой код у них
// есть, но наружу должен уходить наш.
const MULTIPART_TOO_LARGE_CODES: string[] = ['FST_REQ_FILE_TOO_LARGE', 'FST_FILES_LIMIT']

// Чужие ошибки (fastify и его плагины) несут осмысленный статус, но их коды в
// контракт ApiErrorCode не входят — у FST_*-ошибок они внутренние, а у отказа
// @fastify/rate-limit кода нет вовсе, из-за чего его 429 раньше доезжал до
// ветки «неизвестная ошибка» и превращался в 500. Статус сохраняем, код
// переводим в свой словарь.
const STATUS_TO_CODE: Record<number, ApiErrorCode> = {
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'FILE_TOO_LARGE',
  429: 'ACTION_COOLDOWN',
}

export function errorHandler(
  error: FastifyError | unknown,
  request: FastifyRequest,
  reply: FastifyReply
) {
  request.log.error(error)

  // Multipart: файл больше лимита или файлов больше разрешённого
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    MULTIPART_TOO_LARGE_CODES.includes((error as FastifyError).code)
  ) {
    const tooLarge = payloadTooLargeError()
    return reply.status(tooLarge.statusCode).send({
      success: false,
      error: {
        code: tooLarge.code,
        message: tooLarge.message,
      },
    })
  }

  // Наша ошибка
  if (isAppError(error)) {
    return reply.status(error.statusCode).send({
      success: false,
      error: {
        code: error.code,
        message: error.message,
      },
    })
  }

  // Чужая ошибка со статусом клиентской: отвечаем её статусом, но своим кодом.
  // Сюда же попадает и ошибка валидации fastify — у неё statusCode 400, то есть
  // отдельная ветка по полю `validation` дала бы ровно этот же ответ.
  const statusCode = (error as FastifyError)?.statusCode
  if (typeof statusCode === 'number' && statusCode >= 400 && statusCode < 500) {
    return reply.status(statusCode).send({
      success: false,
      error: {
        code: STATUS_TO_CODE[statusCode] ?? 'VALIDATION_ERROR',
        message: (error as FastifyError).message,
      },
    })
  }

  // Неизвестная ошибка
  return reply.status(500).send({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
    },
  })
}