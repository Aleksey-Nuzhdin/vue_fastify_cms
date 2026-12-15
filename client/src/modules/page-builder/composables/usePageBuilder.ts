import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { fetcher, isFetcherError, isNotFound } from '@/shared/api'
import type { PublicPage, PageFamily } from '@shared/types'
import { useLocale } from '@/shared/composables/useLocale'

// Страница, собранная редактором из блоков (коллекция pages).
//
// Сервер отдаёт её уже готовой: секции в порядке манифеста, скрытые убраны,
// язык внутри данных выбран. Клиенту остаётся сопоставить formId с компонентом.
//
// page принимает не только строку по той же причине, что и usePageSections:
// роут /directions/:id динамический, компонент между направлениями не
// пересоздаётся, и со строковым литералом queryKey не менялся бы.
// family опциональна: страница ищется глобальным slug'ом, семейство лишь
// сверяется на сервере (несовпадение — 404). Без него кеш направлений и архива
// делил бы один ключ на оба семейства — поэтому family входит в queryKey,
// когда задана.
export function usePageBuilder(
  page: MaybeRefOrGetter<string>,
  family?: PageFamily,
) {
  const { lang } = useLocale()

  const pageId = computed(() => toValue(page))

  const { data, isLoading, error } = useQuery({
    queryKey: ['pageBuilder', pageId, lang, family ?? null],
    queryFn: () => fetcher.get<PublicPage>(
      `/pages/item/${pageId.value}?lang=${lang.value}${family ? `&family=${family}` : ''}`,
    ),
    // 404 здесь — обычный ответ «такой страницы в конструкторе нет», а не сбой:
    // повторять запрос незачем, иначе переход на страницу старого механизма
    // ждёт лишний круг
    retry: false,
  })

  // Страницы нет ни как черновика, ни вовсе. Отличать эти случаи публичной
  // части незачем: снятая с публикации страница неотличима от несуществующей
  const isMissing = computed(() => isFetcherError(error.value) && isNotFound(error.value))

  return {
    page: data,
    isLoading,
    isMissing,
    error,
  }
}
