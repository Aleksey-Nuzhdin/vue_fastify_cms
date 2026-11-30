import { validationError, conflictError } from '../errors'
import { slugify } from './slugify'

// Человекочитаемый id для публичного URL: /guests/:id, /events/:id.
// Правила одни на все такие коллекции, поэтому лежат здесь, а не в сервисе:
//
//   - редактор вписал id вручную и он занят → 409, молча не подменяем:
//     id это публичная ссылка, её подмена должна быть заметной;
//   - поле пустое → собираем транслитерацией из названия, занятый разводим
//     суффиксом (ivan-ivanov-2, -3). Редактора это не блокирует.
//
// isTaken приходит из репозитория конкретной коллекции и сам исключает
// текущий документ, чтобы запись при обновлении не конфликтовала сама с собой.
export async function resolveUniqueId(params: {
  requested: string | undefined
  fallbackSource: string
  fallbackPrefix: string
  entity: string
  isTaken: (candidate: string) => Promise<boolean>
}): Promise<string> {
  const { requested, fallbackSource, fallbackPrefix, entity, isTaken } = params

  if (requested) {
    const explicit = slugify(requested)
    if (!explicit) throw validationError(`${entity} id is empty after transliteration`)
    if (await isTaken(explicit)) {
      throw conflictError(`${entity} id "${explicit}" is already taken`)
    }
    return explicit
  }

  const base = slugify(fallbackSource) || fallbackPrefix
  let candidate = base
  let suffix = 2
  while (await isTaken(candidate)) {
    candidate = `${base}-${suffix++}`
  }
  return candidate
}
