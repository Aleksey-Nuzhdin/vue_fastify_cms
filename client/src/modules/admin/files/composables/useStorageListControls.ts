import { computed, ref, type Ref } from 'vue'
import type { FileBase, FolderBase } from '../admin.files.type'

// Общая логика сортировки и поиска по спискам хранилища для страницы «Файлы»
// в админке и модалки выбора файла (BaseSelectFile). Кнопки сортировки:
// первый клик по другому типу включает его, повторный переключает направление,
// стрелка разворачивается классом flipped.

export type StorageSortType = 'date' | 'name'
type SortDirection = 'asc' | 'desc'

// С сервера списки приезжают ревёрснутыми — новые сверху, поэтому стартовое
// состояние = сортировка по дате по убыванию. Для названия естественное
// начальное направление — от А до Я.
const DEFAULT_DIRECTION: Record<StorageSortType, SortDirection> = {
  date: 'desc',
  name: 'asc',
}

// Сравнение имён: без учёта регистра, пунктуация не в счёт («Книга» в кавычках
// стоит на К), numeric — «Том 2» раньше «Том 10».
const nameCollator = new Intl.Collator('ru', {
  sensitivity: 'accent',
  ignorePunctuation: true,
  numeric: true,
})

interface StorageItem {
  name: string
  createdAt: number
}

export function useStorageListControls(
  files: Ref<FileBase[] | undefined>,
  folders: Ref<FolderBase[] | undefined>,
) {
  const sortType = ref<StorageSortType>('date')
  const sortDirection = ref<SortDirection>(DEFAULT_DIRECTION.date)
  const searchQuery = ref('')

  function toggleSort(type: StorageSortType) {
    // Первый клик по другому типу только включает его, направление сбрасываем
    if (sortType.value !== type) {
      sortType.value = type
      sortDirection.value = DEFAULT_DIRECTION[type]
      return
    }
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  }

  // Стрелка развёрнута, когда направление отличается от начального
  const isSortFlipped = (type: StorageSortType) =>
    sortType.value === type && sortDirection.value !== DEFAULT_DIRECTION[type]

  // Фильтр + сортировка. Оба списка проходят через одни и те же кнопки и
  // инпут, поэтому одна функция для файлов и папок.
  function applyControls<T extends StorageItem>(items: T[]): T[] {
    const query = searchQuery.value.trim().toLowerCase()
    const visible = query
      ? items.filter((item) => item.name.toLowerCase().includes(query))
      : items

    const sign = sortDirection.value === 'asc' ? 1 : -1
    return [...visible].sort((a, b) => {
      if (sortType.value === 'name') {
        return sign * nameCollator.compare(a.name, b.name)
      }
      return sign * (a.createdAt - b.createdAt)
    })
  }

  const visibleFolders = computed(() => applyControls(folders.value ?? []))
  const visibleFiles = computed(() => applyControls(files.value ?? []))

  return {
    sortType,
    searchQuery,
    visibleFolders,
    visibleFiles,
    toggleSort,
    isSortFlipped,
  }
}
