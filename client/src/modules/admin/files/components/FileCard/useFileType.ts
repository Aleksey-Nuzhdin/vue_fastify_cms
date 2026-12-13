import { computed, type MaybeRefOrGetter, toValue } from 'vue'

import { IMAGE_FILE_EXTENSIONS } from '@shared/constants'

export type FileTypeResult = 'img' | 'pdf' | 'txt' | 'docx' | 'xlsx' | null

export function useFileType(extension: MaybeRefOrGetter<string>) {
  const fileType = computed<FileTypeResult>(() => {
    // toLowerCase: расширение приходит из исходного имени файла,
    // .JPG с камеры не должен ломать превью
    const ext = toValue(extension).toLowerCase()
    if (IMAGE_FILE_EXTENSIONS.includes(ext)) return 'img'
    if (['pdf', 'txt', 'docx'].includes(ext)) return ext as FileTypeResult
    if (ext === 'xlsx' || ext === 'csv') return 'xlsx'
    return null
  })

  const isImage = computed(() => fileType.value === 'img')

  return { fileType, isImage }
}
