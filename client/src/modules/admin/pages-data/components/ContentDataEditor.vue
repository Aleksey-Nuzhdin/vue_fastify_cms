<script setup lang="ts">
// Редактор CMS-документов коллекции content. Один и тот же экран обслуживает
// два раздела админки, отличающихся только типом документов:
//
//   type: 'page'    → /admin/pages-data, секции страниц
//   type: 'content' → /admin/lists,      справочники для селектов и фильтров
//
// Разделены роутами, а не вкладками: это разные по смыслу сущности, и редактор
// справочника не должен попадаться на глаза тому, кто правит страницу.
import { ref, watch, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query'
import { pagesDataAdminApi } from '../api/pagesData.admin.api'
import { fetcher } from '@/shared/api'
import type { FormConfig, FormValues } from '@/shared/types/form.types'
import type { Lang, ContentType } from '@shared/types/form'
import FormGenerator from '@/shared/ui/form/FormGenerator.vue'
import AdminSplitLayout from '@/modules/admin/components/AdminSplitLayout.vue'
import { useLocale } from '@/shared/composables/useLocale'
import { useShowPopup } from '@/shared/components/Popup/useShowPopup'
import { usePermissions } from '@/shared/composables/usePermissions'
import { PAGE_SECTIONS_ORDER } from '@shared/constants'

const props = defineProps<{
  type: ContentType
  navTitleKey: string
}>()

const queryClient = useQueryClient()
const { t, te } = useI18n()
const { addSuccessPopup, addErrorPopup } = useShowPopup()
const { canContent } = usePermissions()

// Язык
const { lang: appLang } = useLocale()
const langs: Lang[] = ['ru', 'en']
const selectedLang = ref<Lang>('ru')

// Тип идёт в каждый queryKey: без него два раздела админки поделили бы кеш
// и второй показал бы список первого
const contentType = computed(() => props.type)

// Список конфигов выбранного типа
const { data: configList, isLoading: isListLoading } = useQuery({
  queryKey: ['admin-content-list', contentType, appLang],
  queryFn: () => pagesDataAdminApi.fetchConfigList(appLang.value, props.type),
})

// Секции сгруппированы по странице, к которой относятся (config.page).
// Порядок групп — по первому появлению в списке, «Главная» всегда первой,
// «Общее» (page: "") всегда последним.
const HOME_GROUP = 'home'
const GENERAL_GROUP = ''

const groupLabel = (page: string) => {
  const key = `admin.pagesData.groups.${page || 'general'}`
  return te(key) ? t(key) : page
}

const groupedItems = computed(() => {
  const groups = new Map<string, { page: string; label: string; items: { id: string; name: string }[] }>()

  for (const config of configList.value ?? []) {
    // Раздел может быть открыт ради части документов (куратору — только
    // часть справочников): остальные в меню не показываем
    if (!canContent(config.id, props.type)) continue
    const page = config.page ?? GENERAL_GROUP
    if (!groups.has(page)) groups.set(page, { page, label: groupLabel(page), items: [] })
    groups.get(page)!.items.push({ id: config.id, name: config.name })
  }

  // Внутри группы — порядок секций на странице; неизвестные PAGE_SECTIONS_ORDER
  // уходят в конец, сохраняя порядок, в котором их отдал сервер
  for (const group of groups.values()) {
    const order = PAGE_SECTIONS_ORDER[group.page]
    if (!order) continue
    const rank = (id: string) => {
      const index = order.indexOf(id)
      return index === -1 ? order.length : index
    }
    group.items.sort((a, b) => rank(a.id) - rank(b.id))
  }

  const home = groups.get(HOME_GROUP)
  const general = groups.get(GENERAL_GROUP)
  groups.delete(HOME_GROUP)
  groups.delete(GENERAL_GROUP)

  return [
    ...(home ? [home] : []),
    ...groups.values(),
    ...(general ? [general] : []),
  ]
})

// Раскрытые группы аккордеона (по ключу group.page)
const openGroups = ref(new Set<string>())

const isGroupOpen = (page: string) => openGroups.value.has(page)

function toggleGroup(page: string) {
  if (openGroups.value.has(page)) openGroups.value.delete(page)
  else openGroups.value.add(page)
}

// При первой загрузке списка раскрываем первую группу
watch(groupedItems, (groups) => {
  const first = groups[0]
  if (first && !openGroups.value.size) openGroups.value.add(first.page)
})

// Выбранный документ
const selectedId = ref<string | null>(null)

// Данные документа по id + lang
const isSelected = computed(() => !!selectedId.value)
const { data: selectedItem, isLoading: isItemLoading } = useQuery({
  queryKey: ['admin-content-data', contentType, selectedId, selectedLang],
  queryFn: () => pagesDataAdminApi.fetchById(selectedId.value!, selectedLang.value),
  enabled: isSelected,
})

// FormConfig для выбранного документа + lang
const { data: formConfig, isLoading: isConfigLoading } = useQuery({
  queryKey: ['admin-content-config', contentType, selectedId, selectedLang],
  queryFn: () => fetcher.get<FormConfig>(`/content/config/item/${selectedId.value}?lang=${selectedLang.value}`),
  enabled: isSelected,
})

// Данные формы (редактируемая копия item.data)
const formValues = ref<FormValues>({})

function selectItem(item: { id: string }) {
  selectedId.value = item.id
}

// При загрузке / смене данных (включая смену языка) — обновить formValues
watch(selectedItem, (item) => {
  if (item) {
    formValues.value = JSON.parse(JSON.stringify(item.data)) || {}
  }
})

// Сохранение
const { mutate: saveItem, isPending: isSaving } = useMutation({
  mutationFn: () => {
    if (!selectedItem.value?._id) throw new Error('No item selected')
    return pagesDataAdminApi.update(selectedItem.value._id, { data: formValues.value })
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['admin-content-data', contentType, selectedId, selectedLang] })
    queryClient.invalidateQueries({ queryKey: ['admin-content-list', contentType] })
    // справочники читаются публичными страницами через useOptionList — сбрасываем и его кеш
    queryClient.invalidateQueries({ queryKey: ['optionList'] })
    addSuccessPopup(t('admin.pagesData.saveSuccess'))
  },
  onError: () => {
    addErrorPopup(t('admin.pagesData.saveError'))
  },
})

const configForGenerator = computed(() => {
  if (!formConfig.value) return null
  return {
    id: formConfig.value.id,
    fields: formConfig.value.fields,
  }
})
</script>

<template>
  <AdminSplitLayout class="content-data-editor">
    <template #nav-header>
      <h3 class="content-data-editor__nav-title">{{ $t(props.navTitleKey) }}</h3>
    </template>

    <template #nav>
      <div class="content-data-editor__nav-list">
        <div
          v-for="group in groupedItems"
          :key="'group-' + group.page"
          class="content-data-editor__nav-group"
          :class="{ open: isGroupOpen(group.page) }"
        >
          <h4 class="content-data-editor__nav-group-heading">
            <button
              type="button"
              class="content-data-editor__nav-group-title"
              :aria-expanded="isGroupOpen(group.page)"
              @click="toggleGroup(group.page)"
            >
              <span>{{ group.label }}</span>
              <BaseIcon
                class="content-data-editor__nav-group-icon"
                name="arrow-down"
                :size="16"
              />
            </button>
          </h4>
          <div class="content-data-editor__nav-group-body">
            <div class="content-data-editor__nav-group-items">
              <div
                v-for="item in group.items"
                :key="item.id"
                class="content-data-editor__nav-item"
                :class="{ active: selectedId === item.id }"
                @click="selectItem(item)"
              >
                {{ item.name }}
              </div>
            </div>
          </div>
        </div>
      </div>
      <BaseLoader v-if="isListLoading" />
    </template>

    <template #default>
      <template v-if="selectedItem && configForGenerator">
        <div class="content-data-editor__header">
          <h3>{{ selectedItem.name }}</h3>
          <div class="content-data-editor__lang-switcher">
            <BaseButton v-for="l in langs" :key="l"
              size="sm" color="primary"
              :variant=" selectedLang === l ? 'filled' : 'outline'"
              @click="selectedLang = l"
            >
               {{ l.toUpperCase() }}
            </BaseButton>
          </div>
          <BaseButton
            color="primary"
            :disabled="isSaving"
            @click="saveItem()"
          >
            {{ isSaving ? $t('admin.pagesData.saving') : $t('common.save') }}
          </BaseButton>
        </div>
        <div class="base-block-md">
          <FormGenerator
            v-model="formValues"
            :formConfig="configForGenerator"
          />
        </div>
        <div class="content-data-editor__footer">
          <BaseButton
            color="primary"
            :disabled="isSaving"
            @click="saveItem()"
          >
            {{ isSaving ? $t('admin.pagesData.saving') : $t('common.save') }}
          </BaseButton>
        </div>
      </template>
      <template v-else-if="selectedId && (isConfigLoading || isItemLoading)">
        <BaseLoader />
      </template>
      <template v-else>
        <p class="content-data-editor__placeholder">{{ $t('admin.pagesData.selectPagePlaceholder') }}</p>
      </template>
    </template>
  </AdminSplitLayout>
</template>

<style lang="scss" scoped>
.content-data-editor {
  --admin-split-nav-min-width: 200px;
}

.content-data-editor__nav-title {
  font-size: 24px;
}

.content-data-editor__nav-list {
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
}

.content-data-editor__nav-group {
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
}

.content-data-editor__nav-group-heading {
  margin-top: $spacing-sm;
}

.content-data-editor__nav-group-title {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $spacing-xs;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  text-align: left;
  color: $color-black;
  font: inherit;
  font-size: 18px;
  text-transform: uppercase;
  letter-spacing: 0.04em;

  &:hover {
    color: $color-primary;
  }
}

.content-data-editor__nav-group-icon {
  transition: transform 0.25s ease;
}

.content-data-editor__nav-group.open .content-data-editor__nav-group-icon {
  transform: rotate(180deg);
}

// Плавное раскрытие: grid-строка 0fr → 1fr анимирует авто-высоту
.content-data-editor__nav-group-body {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.25s ease;
}

.content-data-editor__nav-group.open .content-data-editor__nav-group-body {
  grid-template-rows: 1fr;
}

.content-data-editor__nav-group-items {
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
}

.content-data-editor__nav-item {
  padding: $spacing-xs $spacing-sm;
  cursor: pointer;
  transition: background-color 0.2s;

  &:hover {
    background-color: $color-bg-gray-hover;
  }

  &.active {
    background-color: $color-primary;
    color: $color-white;
  }
}

.content-data-editor__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: $spacing-md;
}

.content-data-editor__lang-switcher {
  display: flex;
  overflow: hidden;
}

.content-data-editor__placeholder {
  color: $color-text-secondary;
}

.content-data-editor__footer {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-top: $spacing-md;
}
</style>
