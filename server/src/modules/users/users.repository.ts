import { Db, Collection, Document, WithId } from 'mongodb'

import type { GetUsersQuery, UserDocument, CreateUserData, UpdateUserDto, ReturnUserList} from './users.types'
import { toObjectId } from '../../common/utils/toObjectId'


export function createUsersRepository(db: Db) {
  const collection: Collection<UserDocument> = db.collection('users')

  return {
    findAll: () => collection.find().toArray(),

    findById: (id: string) => collection.findOne({ _id: toObjectId(id, 'User id') }),

    findByEmail: (email: string) => collection.findOne({ email }),

    findList: (params: GetUsersQuery) =>{
      const { skip = 0, limit, name, email, phone, organization, year, sort } = params

      // ФИО лежит тремя полями, поэтому строка поиска матчится на любое из них
      const nameMatch = name ? {
        $or: [
          { lastName:   { $regex: name, $options: 'i' } },
          { firstName:  { $regex: name, $options: 'i' } },
          { middleName: { $regex: name, $options: 'i' } },
        ]
      } : {}

      // createdAt хранится числом (ms), поэтому год — это диапазон таймстемпов
      const yearNumber = Number(year)
      const yearMatch = yearNumber > 0 ? {
        createdAt: { $gte: Date.UTC(yearNumber, 0, 1), $lt: Date.UTC(yearNumber + 1, 0, 1) }
      } : {}

      const aggregation: Document[] = [{
        $match: {
          ...nameMatch,
          ...yearMatch,
          ...(email && { email: { $regex: email, $options: 'i' } }),
          ...(phone && { phone: { $regex: phone, $options: 'i' } }),
          ...(organization && { organization: { $regex: organization, $options: 'i' } }),
        }
      },{
        // По умолчанию новые сверху. По _id, а не createdAt: _id есть у всех
        // документов (в т.ч. у засеянных без createdAt) и растёт в порядке вставки
        $sort: { _id: sort === 'oldest' ? 1 : -1 }
      },{
        $unset: ['password', 'createdAt', 'updatedAt']
      }]

      const metaFacet = [{ $count: 'count' }]

      const dataFacet:Document[] = [{ $skip: Number(skip) }]
      if( !isNaN(Number(limit)) ) dataFacet.push({ $limit: Number(limit) })

      aggregation.push(...[{
          $facet: { 
            meta: metaFacet, list: dataFacet 
          }
        },{
          $project: {
            list: 1,
            count: { $ifNull: [{ $arrayElemAt: ['$meta.count', 0] }, 0] },
          }
      }])

      type AggregationUser = Omit<WithId<UserDocument>, 'password' | 'createdAt' | 'updatedAt'>
      return collection.aggregate<ReturnUserList<AggregationUser>>(aggregation).toArray()
    },

    // Годы, в которые были регистрации, — опции фильтра в админке.
    // $add(Date, ms) вместо $toDate: на проде MongoDB старше 5.0
    findRegistrationYears: async () => {
      const rows = await collection.aggregate<{ _id: number }>([
        { $match: { createdAt: { $type: 'number' } } },
        { $group: { _id: { $year: { $add: [new Date(0), '$createdAt'] } } } },
        { $sort: { _id: -1 } },
      ]).toArray()
      return rows.map(row => row._id)
    },

    create: async (data: CreateUserData) => {
      const result = await collection.insertOne({
        ...data,
        avatar:'',
        roles: data.roles?.length ? data.roles : ['user'],
        createdAt: +new Date(),
        updatedAt: +new Date(),
      })
      return collection.findOne({ _id: result.insertedId })
    },

    update: async (id: string, data: UpdateUserDto) => {
      const _id = toObjectId(id, 'User id')
      await collection.updateOne(
        { _id },
        { $set: { ...data, updatedAt: +new Date() } }
      )
      return collection.findOne({ _id })
    },

    delete: (id: string) => collection.deleteOne({ _id: toObjectId(id, 'User id') }),
  }
}

export type UsersRepository = ReturnType<typeof createUsersRepository>