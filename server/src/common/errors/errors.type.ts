export interface AppError {
  message: string
  statusCode: number
  code: string
  // Метка «это наша ошибка». Без неё отличить AppError от ошибок fastify и его
  // плагинов нельзя: у них тоже есть message/statusCode/code, и проверка по
  // набору полей принимала их за свои. Ставится только в createAppError.
  isApp: true
}