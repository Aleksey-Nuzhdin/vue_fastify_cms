import { 
  unauthorizedError,
  conflictError,
  notFoundError,
  validationError,
  internalError 
} from '../../common/errors'
import { UsersRepository } from '../users/users.repository'
import type { UpdateProfileDto, ProfileResponse, UpdateProfileResponse} from './profile.types'
import { fsStorageService } from 'src/services/fsStorage.service'
import type { MultipartFile } from '@fastify/multipart'

import { buildUpdate } from '../../common/utils/buildUpdate'
import { normalizePhone, normalizeWebsite } from '../../common/utils/user.normalize'
import { assertImageSize, assertIsImage } from '../../common/utils/images.utils'
import { toPublicUser } from '../users/users.service'
import { IMAGE_MAX_SIDE } from '@shared/constants'

export function createProfileService(repository: UsersRepository) {
  const fsStorage = fsStorageService()

  return {
    async getProfile(userId: string):Promise<ProfileResponse> {
      const user = await repository.findById(userId)
      if( !user ) throw notFoundError('User', userId)
      return {
        _id: user._id.toString(),
        email: user.email,
        avatar: user.avatar,
        roles: user.roles,
        lastName: user.lastName,
        firstName: user.firstName,
        middleName: user.middleName,
        organization: user.organization,
        phone: user.phone,
        city: user.city,
        website: user.website,
      }
    },

    async updateProfile(userId: string, data: UpdateProfileDto):Promise<UpdateProfileResponse> {
      const user = await repository.findById(userId)
      if( !user ) throw notFoundError('User', userId)

      const { avatar, lastName, firstName, middleName, organization, phone, city, website } = data

      // null здесь значит «поле не меняем», поэтому нормализаторы применяются
      // только к тому, что реально прислали: иначе отсутствующий телефон
      // превратился бы в пустую строку и затёр сохранённый
      const dataUpdate = buildUpdate<UpdateProfileDto>({
        avatar: avatar ?? null,
        lastName: lastName?.trim() ?? null,
        firstName: firstName?.trim() ?? null,
        middleName: middleName?.trim() ?? null,
        organization: organization?.trim() ?? null,
        phone: phone === undefined ? null : normalizePhone(phone),
        city: city?.trim() ?? null,
        website: website === undefined ? null : normalizeWebsite(website),
      })
      const updatedUser = await repository.update(user._id.toString(), dataUpdate)
      if( !updatedUser ) throw conflictError('User not updated')
      
      // TODO: Новый токен?
      return toPublicUser(updatedUser)
    },

    async uploadAvatar(userId: string, file: MultipartFile | undefined) {
      if(!file) throw validationError('File is required')

      const user = await repository.findById(userId)
      if( !user ) throw notFoundError('User', userId)

      assertIsImage(file)
      await assertImageSize(file)

      // Сохранение файла
      const { folderPath } = await fsStorage.saveFileInFs(file, 'users/avatars', { maxSide: IMAGE_MAX_SIDE })

      const deletePath = user.avatar.replace('/upload', '')
      if(deletePath.startsWith('/users/avatars/')){
        const deleteDir = deletePath.replace('/original.webp', '')

        await fsStorage.deleteFolder(deleteDir)
      }

      // Обновление пользователя
      const dataUpdate = { avatar: `${folderPath}/original.webp` }
      
      const updatedUser = await repository.update(user._id.toString(), dataUpdate)
      if (!updatedUser) throw conflictError('User not updated')
      return dataUpdate.avatar
    },
  }
}

export type ProfileService = ReturnType<typeof createProfileService>
