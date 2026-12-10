import { computed, toRaw, toValue, type MaybeRefOrGetter } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { fetcher } from '@/shared/api'
import type { FormConfig } from '@/shared/types/form.types'
import { useLocale } from '../useLocale'

interface UsePageDataOptions {
  enabled?: MaybeRefOrGetter<boolean>
}

// pageId принимает не только строку: редактор страниц-конструкторов грузит
// форму по formId выбранной секции, и он меняется без пересоздания компонента.
// Вызовы со строкой работают как раньше.
export function useConfigData<TypeInitionalValues>(
  pageId: MaybeRefOrGetter<string>,
  options: UsePageDataOptions = {}
) {
  const { enabled = true } = options
  const { lang } = useLocale()

  const configId = computed(() => toValue(pageId))

  const {
    data: configData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['configData', configId, lang],
    queryFn: () => fetcher.get<FormConfig<TypeInitionalValues>>(`/content/config/item/${configId.value}?lang=${lang.value}`),
    enabled,
  })

  const config = computed(() => {
    return {
      id: configData.value?.id || '',
      fields: configData.value?.fields || [],
    }
  })

  const initionalValues = computed<TypeInitionalValues | null>(() => {
    return configData.value?.initionalValues || null
  })

  const getInitionalValues = (): TypeInitionalValues | null => {
    if(!initionalValues.value) return null
    return structuredClone(toRaw(initionalValues.value))
  }

  return {
    configData:config,
    initionalValues,
    getInitionalValues,
    isLoading,
    error,
    refetch,
  }
}
