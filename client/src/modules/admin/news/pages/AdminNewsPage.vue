<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import FormGenerator from '@/shared/ui/form/FormGenerator.vue'
import ModaelDelete from '@/shared/components/modals/ModaelDelete.vue'
import AdminSplitLayout from '@/modules/admin/components/AdminSplitLayout.vue'
import { useModal } from '@/shared/components/Modal/composables/useModal'
import { useConfigData } from '@/shared/composables/content/useConfigData'
import { useAdminNews } from '../composables/useAdminNews'

import type { FormValues } from '@/shared/types/form.types'
import type { NewsBase, CreateNewsDto } from '@shared/types'

// Набор полей приезжает сидом server/src/seeds/data/forms/news/news.form.ts
// (type: 'form'), поэтому форма правится там, а не здесь.
// id конфига — 'news-item': 'news' занят секцией страницы в «Данных страниц»
const FORM_ID = 'news-item'
const MODAL_DELETE_ID = 'admin-news-delete'

const { openModal } = useModal(MODAL_DELETE_ID)
const { configData, getInitionalValues, isLoading: isConfigLoading } =
  useConfigData<CreateNewsDto>(FORM_ID)
const { news, isLoading, createNews, updateNews, deleteNews, isSaving, isDeleting } =
  useAdminNews()

const selectedMongoId = ref<string | null>(null)
const isNew = ref(false)
const formValues = ref<FormValues>({})

const isEditorOpen = computed(() => isNew.value || !!selectedMongoId.value)

const selectedTitle = computed(() => {
  const item = news.value.find(item => item._id === selectedMongoId.value)
  return item?.title.ru || ''
})

// ---------- Группировка списка: год → месяц ----------

interface MonthGroup {
  key: string
  title: string
  items: NewsBase[]
}

interface YearGroup {
  key: string
  /** Пусто у группы «без даты» — у неё нет заголовка года */
  title: string
  months: MonthGroup[]
}

const NO_DATE_KEY = 'no-date'

const { t, locale } = useI18n()

function parsePublishDate(value: string) {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value?.trim() ?? '')
  if (!match) return null
  return { day: Number(match[1]), month: Number(match[2]), year: Number(match[3]) }
}

// Число для сортировки: свежие сверху, без даты — в самом конце
function dateWeight(value: string): number {
  const date = parsePublishDate(value)
  return date ? date.year * 10000 + date.month * 100 + date.day : -1
}

function monthKey(value: string): string {
  const date = parsePublishDate(value)
  return date ? `${date.year}-${date.month}` : NO_DATE_KEY
}

function monthTitle(year: number, month: number): string {
  // при одном только month: 'long' Intl отдаёт именительный падеж («январь»)
  const name = new Intl.DateTimeFormat(locale.value, { month: 'long' })
    .format(new Date(year, month - 1, 1))
  return name.charAt(0).toUpperCase() + name.slice(1)
}

const yearGroups = computed<YearGroup[]>(() => {
  const sorted = [...news.value].sort((a, b) => dateWeight(b.publishedAt) - dateWeight(a.publishedAt))
  const years: YearGroup[] = []

  for (const item of sorted) {
    const date = parsePublishDate(item.publishedAt)
    const yearKey = date ? String(date.year) : NO_DATE_KEY
    const key = monthKey(item.publishedAt)

    let year = years[years.length - 1]
    if (year?.key !== yearKey) {
      year = { key: yearKey, title: date ? String(date.year) : '', months: [] }
      years.push(year)
    }

    let month = year.months[year.months.length - 1]
    if (month?.key !== key) {
      month = {
        key,
        title: date ? monthTitle(date.year, date.month) : t('admin.news.noDate'),
        items: [],
      }
      year.months.push(month)
    }

    month.items.push(item)
  }

  return years
})

const openMonths = ref(new Set<string>())
let isMonthsInitialized = false

function setMonthOpen(key: string, value: boolean) {
  if (value) openMonths.value.add(key)
  else openMonths.value.delete(key)
}

// При первой загрузке раскрыт самый свежий месяц. Месяц выбранной новости
// раскрывается всегда — в том числе после создания или смены даты, когда
// новость переезжает в другую группу
watch([yearGroups, selectedMongoId], ([groups, mongoId]) => {
  if (!isMonthsInitialized && groups.length) {
    isMonthsInitialized = true
    const newest = groups[0]?.months[0]
    if (newest) openMonths.value.add(newest.key)
  }

  const selected = mongoId && news.value.find(item => item._id === mongoId)
  if (selected) openMonths.value.add(monthKey(selected.publishedAt))
}, { immediate: true })

// Формат тот же, что ждёт сервер: DD.MM.YYYY (common/utils/publishDate.ts)
function today(): string {
  const date = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`
}

// Админский список отдаёт полные документы с обоими языками, так что
// на редактирование дополнительный запрос не нужен
function toFormValues(item: NewsBase): FormValues {
  return {
    id: item.id,
    images: item.images.map(image => ({ ...image })),
    publishedAt: item.publishedAt,
    readTime: item.readTime,
    isShow: item.isShow,
    title: { ...item.title },
    description: { ...item.description },
    text: { ...item.text },
  }
}

function selectNews(item: NewsBase) {
  isNew.value = false
  selectedMongoId.value = item._id
  formValues.value = toFormValues(item)
}

function startCreate() {
  isNew.value = true
  selectedMongoId.value = null
  formValues.value = {
    ...(getInitionalValues() ?? {}),
    // в сиде дата пустая — захардкоженная в форме протухла бы на следующий день
    publishedAt: today(),
  }
}

function closeEditor() {
  isNew.value = false
  selectedMongoId.value = null
  formValues.value = {}
}

function save() {
  const payload = formValues.value as CreateNewsDto

  if (isNew.value) {
    createNews(payload, {
      onSuccess: (created) => {
        isNew.value = false
        selectedMongoId.value = created._id
        formValues.value = toFormValues(created)
      },
    })
    return
  }

  if (selectedMongoId.value) {
    updateNews({ mongoId: selectedMongoId.value, payload })
  }
}

function handleDelete() {
  if (!selectedMongoId.value) return
  deleteNews(selectedMongoId.value, { onSuccess: closeEditor })
}
</script>

<template>
  <AdminSplitLayout class="admin-news">
    <template #nav-header>
      <h3 class="admin-news__nav-title">{{ $t('admin.news.title') }}</h3>
      <BaseButton color="primary" size="sm" @click="startCreate">
        {{ $t('common.create') }}
      </BaseButton>
    </template>

    <template #nav>
      <BaseLoader v-if="isLoading" />
      <p v-else-if="!news.length" class="admin-news__placeholder">
        {{ $t('common.emptyList') }}
      </p>
      <div v-else class="admin-news__list">
        <section v-for="year in yearGroups" :key="year.key" class="admin-news__year">
          <h4 v-if="year.title" class="admin-news__year-title">{{ year.title }}</h4>

          <BaseAccordion
            v-for="month in year.months"
            :key="month.key"
            class="admin-news__month"
            :open="openMonths.has(month.key)"
            @update:open="(value: boolean) => setMonthOpen(month.key, value)"
          >
            <template #head>
              <span class="admin-news__month-title">{{ month.title }}</span>
              <span class="admin-news__month-count">{{ month.items.length }}</span>
            </template>

            <div class="admin-news__month-items">
              <div
                v-for="item in month.items"
                :key="item._id"
                class="admin-news__item"
                :class="{ active: selectedMongoId === item._id, hidden: !item.isShow }"
                @click="selectNews(item)"
              >
                <span class="admin-news__item-name">{{ item.title.ru || item.id }}</span>
                <span class="admin-news__item-id">{{ item.publishedAt }} · /{{ item.id }}</span>
              </div>
            </div>
          </BaseAccordion>
        </section>
      </div>
    </template>

    <template #default>
      <template v-if="isEditorOpen && configData.fields.length">
        <div class="admin-news__header">
          <!-- <h3>{{ isNew ? $t('admin.news.createTitle') : selectedTitle }}</h3> -->
          <div class="admin-news__header-actions">
            <BaseButton
              v-if="!isNew"
              color="error"
              variant="outline"
              :disabled="isDeleting"
              @click="openModal"
            >
              {{ $t('common.delete') }}
            </BaseButton>
            <BaseButton color="accent" variant="outline" @click="closeEditor">
              {{ $t('common.cancel') }}
            </BaseButton>
            <BaseButton color="primary" :disabled="isSaving" @click="save">
              {{ $t('common.save') }}
            </BaseButton>
          </div>
        </div>

        <div class="base-block-md">
          <FormGenerator v-model="formValues" :formConfig="configData" />
        </div>

        <div class="admin-news__footer">
          <BaseButton color="primary" :disabled="isSaving" @click="save">
            {{ $t('common.save') }}
          </BaseButton>
        </div>
      </template>

      <BaseLoader v-else-if="isConfigLoading" />

      <p v-else class="admin-news__placeholder">
        {{ $t('admin.news.selectPlaceholder') }}
      </p>

      <ModaelDelete
        :id="MODAL_DELETE_ID"
        :title="$t('admin.news.deleteTitle')"
        @delete="handleDelete"
      >
        {{ $t('common.confirmDelete') }}
        <br />
        <br />
        <b>&laquo;{{ selectedTitle }}&raquo;</b>?
      </ModaelDelete>
    </template>
  </AdminSplitLayout>
</template>

<style lang="scss" scoped>
.admin-news {
  --admin-split-nav-width: #{width_cols(3)};
}

.admin-news__nav-title {
  font-size: 24px;
}

.admin-news__list {
  display: flex;
  flex-direction: column;
  gap: $spacing-md;
}

.admin-news__year {
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
}

.admin-news__year-title {
  font-size: $fz-text-lg;
  font-weight: 600;
}

.admin-news__month {
  --accordion-gap: #{$spacing-sm};
  border-bottom: 1px solid $color-border;

  :deep(.base-accordion__head) {
    padding: $spacing-xs 0;
  }
}

.admin-news__month-title {
  font-weight: 500;
}

.admin-news__month-count {
  margin-left: $spacing-xs;
  font-size: 12px;
  opacity: 0.6;
}

.admin-news__month-items {
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
  padding-bottom: $spacing-sm;
}

.admin-news__item {
  padding: $spacing-xs $spacing-sm;
  cursor: pointer;
  transition: background-color 0.2s;
  display: flex;
  flex-direction: column;

  &:hover {
    background-color: $color-bg-gray-hover;
  }

  &.active {
    background-color: $color-primary;
    color: $color-white;
  }

  // Скрытая на сайте новость приглушена, но остаётся в списке
  &.hidden .admin-news__item-name {
    opacity: 0.5;
    text-decoration: line-through;
  }
}

.admin-news__item-id {
  font-size: 12px;
  opacity: 0.6;
}

.admin-news__header {
  display: flex;
  flex-direction: column;
  gap: $spacing-md;
  margin-bottom: $spacing-md;
}

.admin-news__header-actions {
  display: flex;
  gap: $spacing-sm;
}

.admin-news__footer {
  display: flex;
  justify-content: flex-end;
  margin-top: $spacing-md;
}

.admin-news__placeholder {
  color: $color-text-secondary;
}
</style>
