// Приведение полей анкеты участника к одному виду. Используется везде, где
// анкета приходит снаружи: регистрация, профиль, редактирование из админки —
// иначе одно и то же поле лежит в базе по-разному в зависимости от того, через
// какую форму его завели.

// Телефон храним цифрами: в таком виде его шлёт форма регистрации, по такому же
// виду ищет фильтр phone в админке
export const normalizePhone = (phone?: string) => (phone ?? '').replace(/\D/g, '')

// Сайт вводят как "example.ru" — без схемы такой href браузер считает
// относительным путём и уводит на страницу сайта, поэтому дописываем https://
export const normalizeWebsite = (website?: string) => {
  const value = (website ?? '').trim()
  if( !value ) return ''
  return /^https?:\/\//i.test(value) ? value : `https://${value}`
}

// Правила совпадают с клиентскими валидаторами в Registration.vue: клиент рисует
// ошибку у поля, сервер закрывает запрос мимо формы
export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
export const PASSWORD_REGEX = /^[!-~]+$/
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 64
export const PHONE_MIN_DIGITS = 11
// Проверяется уже после normalizeWebsite, поэтому схема обязательна
export const WEBSITE_REGEX = /^https?:\/\/[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/i
