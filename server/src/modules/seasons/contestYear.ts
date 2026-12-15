import type { Db } from 'mongodb'

// Год активного сезона. Живёт в коллекции seasons и меняется разделом
// «Сезон» в админке; env CONTEST_YEAR — фолбэк пустой БД, календарный год —
// последний фолбэк, чтобы пустая база не закрывала регистрацию.
//
// Кеш не заводить: TTL-кеш ломал бы инвариант «после смены сезона новые
// документы получают новый год», а findOne по реестру из пары документов
// с индексом стоит доли миллисекунды
export async function resolveContestYear(db: Db): Promise<number> {
  const season = await db.collection('seasons')
    .findOne({ status: 'active' }, { projection: { year: 1 }, sort: { year: -1 } })
  if (season) return season.year

  const fromEnv = Number(process.env.CONTEST_YEAR)
  if (Number.isInteger(fromEnv) && fromEnv > 0) return fromEnv
  return new Date().getFullYear()
}

// Зависимость для сервисов, которым нужен только год: инъекция функцией,
// как createApplicationsSettings — сервисы не знают про seasons и Db.
// Роуты собирают её как () => resolveContestYear(app.mongo.db)
export type ContestYearReader = () => Promise<number>
