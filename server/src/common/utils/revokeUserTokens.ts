import type { FastifyRedis } from '@fastify/redis'

// Сносит все токены пользователя (access и refresh всех сессий). Нужен везде,
// где меняется то, что зашито в JWT или подтверждает личность: logoutAll,
// смена/сброс пароля, смена ролей админом — иначе старый токен со старыми
// ролями работал бы до истечения TTL.
export async function revokeUserTokens(redis: FastifyRedis, userId: string): Promise<void> {
  const pattern = `user:${userId}:token:*`
  let cursor = '0'

  do {
    const [next, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100)
    cursor = next
    if (keys.length) await redis.unlink(...keys)
  } while (cursor !== '0')
}
