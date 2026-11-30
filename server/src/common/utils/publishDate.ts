// Дата публикации новости хранится строкой ровно в том виде, в каком её вводит
// редактор: DD.MM.YYYY. Отдельного типа input под дату в проекте нет — по-хорошему
// туда нужен календарь, и это отдельная задача. Когда он появится, поле останется
// тем же, поменяется только виджет в форме.
//
// Такие строки нельзя сравнивать напрямую: '21.06.2026' > '19.07.2026', потому что
// сначала сравниваются дни. Поэтому режем по точкам и сравниваем по индексам —
// сперва год, потом месяц, потом день.

// [год, месяц, день] — порядок сравнения, а не порядок ввода
type DateParts = [number, number, number]

export function parsePublishDate(value: string): DateParts | null {
  const parts = (value || '').trim().split('.')
  if (parts.length !== 3) return null

  const [day, month, year] = parts.map(Number)
  if (![day, month, year].every(Number.isInteger)) return null
  if (year < 1000 || month < 1 || month > 12 || day < 1 || day > 31) return null

  return [year, month, day]
}

// Компаратор по возрастанию (старые раньше новых), как ждёт Array.sort.
// Нераспознанная дата считается самой старой: при сортировке «новые сверху»
// такие новости уезжают в конец списка, а не всплывают наверх.
export function comparePublishDate(a: string, b: string): number {
  const left = parsePublishDate(a)
  const right = parsePublishDate(b)

  if (!left && !right) return 0
  if (!left) return -1
  if (!right) return 1

  for (let i = 0; i < left.length; i++) {
    if (left[i] !== right[i]) return left[i] - right[i]
  }
  return 0
}

// Дата наступила — новость можно показывать. Считается по времени сервера
// (в docker это UTC), точности до дня для ленты новостей достаточно.
// Дату, которую не удалось разобрать, публиковать не начинаем: молча показать
// новость с испорченной датой хуже, чем не показать.
export function isPublished(value: string, now: Date = new Date()): boolean {
  const parts = parsePublishDate(value)
  if (!parts) return false

  const today: DateParts = [now.getFullYear(), now.getMonth() + 1, now.getDate()]

  for (let i = 0; i < parts.length; i++) {
    if (parts[i] !== today[i]) return parts[i] < today[i]
  }
  return true // сегодняшняя дата — уже опубликована
}
