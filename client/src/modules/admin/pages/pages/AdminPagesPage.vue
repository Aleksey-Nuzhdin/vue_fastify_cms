<script setup lang="ts">
// Редактор страниц-конструкторов (коллекция pages).
//
// Отличие от «Данных страниц»: там состав секций задан кодом, а редактор правит
// их содержимое. Здесь состав задаёт редактор — добавляет блоки в манифест
// страницы, выбирая тип из каталога. Документы секций сервер приводит к
// манифесту при сохранении страницы (docs/page-builder.md).
//
// Отсюда порядок действий, который видит редактор: добавил блок в список секций
// → сохранил страницу → в боковом меню появился подпункт → в нём заполняется
// содержимое. Раньше сохранения документа секции не существует, заполнять
// нечего.
import { computed, ref, watch } from 'vue'

import FormGenerator from '@/shared/ui/form/FormGenerator.vue'
import ModaelDelete from '@/shared/components/modals/ModaelDelete.vue'
import AdminSplitLayout from '@/modules/admin/components/AdminSplitLayout.vue'
import { useModal } from '@/shared/components/Modal/composables/useModal'
import { useConfigData } from '@/shared/composables/content/useConfigData'
import { usePermissions } from '@/shared/composables/usePermissions'
import { useAdminPages } from '../composables/useAdminPages'
import { useAdminPageSection, useAdminPageOrphans } from '../composables/useAdminPageSections'

import type { FormValues } from '@/shared/types/form.types'
import type { PageMainBase, PageMainData, PageSectionRef, PageFamily, BlockFormId } from '@shared/types'
import type { JsonObject } from '@shared/types/json.type.shared'
import { DIRECTIONS_BLOCKS } from '@/modules/page-builder/variants/directions/manifest'
import { ARCHIVE_BLOCKS } from '@/modules/page-builder/variants/archive/manifest'

// Форма самой страницы приезжает сидом page-main.form.ts: список типов блоков
// в её селекте правится там, а не здесь
const PAGE_FORM_ID = 'page-main'
const MODAL_DELETE_PAGE = 'admin-page-delete'
const MODAL_DELETE_ORPHAN = 'admin-page-orphan-delete'
const MODAL_TYPE_CHANGE = 'admin-page-type-change'

// Манифесты семейств — те же каталоги, которыми публичный рендер фильтрует
// блоки страницы. Здесь они режут опции селекта типов: у архива свои блоки,
// живые блоки сезона (голосование, приём заявок, номинации) в нём запрещены
const PAGE_FAMILY_BLOCKS: Record<PageFamily, readonly BlockFormId[]> = {
  directions: DIRECTIONS_BLOCKS,
  archive: ARCHIVE_BLOCKS,
}

const { openModal: openDeletePageModal } = useModal(MODAL_DELETE_PAGE)
const { openModal: openDeleteOrphanModal } = useModal(MODAL_DELETE_ORPHAN)
const { openModal: openTypeChangeModal, closeModal: closeTypeChangeModal } = useModal(MODAL_TYPE_CHANGE)

const { pages, isLoading, createPage, updatePage, deletePage, isSaving, isDeleting } = useAdminPages()

// Раздел открыт и куратору ярмарки: список ему сервер уже сузил до его
// страниц, а структуру сайта — создать, удалить страницу, сменить slug —
// меняет только pages:write
const { can } = usePermissions()
const canManageStructure = computed(() => can('pages:write'))

const selectedPageId = ref<string | null>(null)
// null — правим саму страницу, строка — секцию с этим ключом
const selectedSectionId = ref<string | null>(null)
const isNew = ref(false)
const openPages = ref(new Set<string>())

const selectedPage = computed(() => pages.value.find(page => page._id === selectedPageId.value) ?? null)
const selectedSlug = computed(() => selectedPage.value?.page ?? '')

// Семейство редактируемой страницы: у документов до фичи поля нет — это
// directions. Селект блока и «Открыть страницу» зависят от него
const selectedFamily = computed<PageFamily>(() =>
  selectedPage.value?.family ?? 'directions')

// Публичный адрес страницы: направления живут в /directions/…, архив — в
// /archive/ГОД
const selectedPublicHref = computed(() => {
  if (isNew.value || !selectedPage.value) return ''
  return selectedFamily.value === 'archive'
    ? `/archive/${selectedPage.value.page}`
    : `/directions/${selectedPage.value.page}`
})

// Список слева группируется по семейству. Порядок внутри групп — как отдал
// сервер (сортировка по slug), пустую группу не показываем
const pagesByFamily = computed(() => ([
  {
    family: 'directions' as const,
    title: 'admin.pages.familyDirections',
    items: pages.value.filter(page => (page.family ?? 'directions') === 'directions'),
  },
  {
    family: 'archive' as const,
    title: 'admin.pages.familyArchive',
    items: pages.value.filter(page => page.family === 'archive'),
  },
]).filter(group => group.items.length))

const sectionRef = computed(
  () => selectedPage.value?.data.sections.find(item => item.sectionId === selectedSectionId.value) ?? null,
)

// Чем правится секция, знает манифест: тип блока и есть id его формы
const sectionFormId = computed(() => sectionRef.value?.formId ?? '')

const { configData: pageMainConfig, getInitionalValues, isLoading: isPageConfigLoading } =
  useConfigData<FormValues>(PAGE_FORM_ID)

// Без права на структуру поля slug и family не показываем: это публичный URL
// страницы, их смена — структурная операция. Значения остаются в pageValues и
// уходят на сервер неизменными.
//
// Заодно режем опции селекта типов блоков по семейству редактируемой страницы
// (манифесты PAGE_FAMILY_BLOCKS): это UX, сервер отвергнет запрещённый блок
// при сохранении самостоятельно
const pageConfig = computed(() => {
  const config = canManageStructure.value
    ? pageMainConfig.value
    : {
        ...pageMainConfig.value,
        fields: pageMainConfig.value.fields
          .filter(field => field.field !== 'page' && field.field !== 'family'),
      }

  const family = (typeof pageValues.value.family === 'string' && pageValues.value.family in PAGE_FAMILY_BLOCKS)
    ? pageValues.value.family as PageFamily
    : 'directions'
  const allowedBlocks = PAGE_FAMILY_BLOCKS[family]

  return {
    ...config,
    fields: config.fields.map(field => {
      if (field.field !== 'sections' || field.type !== 'array') return field
      return {
        ...field,
        arrayItem: field.arrayItem.map(item => {
          if (item.field !== 'formId' || item.type !== 'select') return item
          return {
            ...item,
            options: {
              ...item.options,
              options: item.options.options
                .filter(option => allowedBlocks.includes(option.value as BlockFormId)),
            },
          }
        }),
      }
    }),
  }
})

const { configData: sectionConfig, isLoading: isSectionConfigLoading } = useConfigData(sectionFormId, {
  enabled: computed(() => !!sectionFormId.value),
})

const { section, isLoading: isSectionLoading, saveSection, isSaving: isSectionSaving } =
  useAdminPageSection(selectedSlug, selectedSectionId)

const { orphans, deleteOrphan } = useAdminPageOrphans(selectedSlug)

const pageValues = ref<FormValues>({})
const sectionValues = ref<FormValues>({})

// Форма правит плоский объект, в базе slug и family лежат отдельно от data —
// разводим здесь, чтобы у страницы остался один адрес, а не два расходящихся
function toPageValues(page: PageMainBase): FormValues {
  return {
    family: page.family ?? 'directions',
    page: page.page,
    name: { ...page.data.name },
    isShow: page.data.isShow,
    sections: JSON.parse(JSON.stringify(page.data.sections)),
  }
}

const isPageEditor = computed(() => isNew.value || (!!selectedPage.value && !selectedSectionId.value))
const isSectionEditor = computed(() => !!selectedPage.value && !!selectedSectionId.value)

const isEditorLoading = computed(() =>
  isSectionEditor.value
    ? isSectionLoading.value || isSectionConfigLoading.value
    : isPageConfigLoading.value,
)

// Список секций в форме — обычный массив, поэтому редактор может поменять тип
// уже заполненной секции. Сервер в этом случае заменит её данные пустыми:
// прежние описаны другой формой. Предупреждаем до сохранения, а не после.
const retypedSections = computed<PageSectionRef[]>(() => {
  if (isNew.value || !selectedPage.value) return []

  const previous = selectedPage.value.data.sections
  const next = (pageValues.value.sections ?? []) as PageSectionRef[]

  return next.filter(item => {
    const before = previous.find(prev => prev.sectionId === item.sectionId)
    return !!before && before.formId !== item.formId
  })
})

watch(selectedPage, page => {
  if (page && !isNew.value) pageValues.value = toPageValues(page)
})

watch(section, item => {
  if (item) sectionValues.value = JSON.parse(JSON.stringify(item.data))
})

function togglePage(pageId: string) {
  if (openPages.value.has(pageId)) openPages.value.delete(pageId)
  else openPages.value.add(pageId)
}

function selectPage(page: PageMainBase) {
  isNew.value = false
  selectedPageId.value = page._id
  selectedSectionId.value = null
  pageValues.value = toPageValues(page)
  openPages.value.add(page._id)
}

function selectSection(page: PageMainBase, sectionId: string) {
  isNew.value = false
  selectedPageId.value = page._id
  selectedSectionId.value = sectionId
}

function startCreate() {
  isNew.value = true
  selectedPageId.value = null
  selectedSectionId.value = null
  pageValues.value = getInitionalValues()
    ?? { family: 'directions', page: '', name: { ru: '', en: '' }, isShow: true, sections: [] }
}

function savePage() {
  const { page, family, ...rest } = pageValues.value
  // family пустое (форма старого сида без поля) — не отдаём: сервер
  // прочитает undefined как 'directions'
  const payload = {
    page: String(page ?? ''),
    family: (typeof family === 'string' && family) ? family as PageFamily : undefined,
    data: rest as unknown as PageMainData,
  }

  if (isNew.value) {
    createPage(payload, {
      onSuccess: created => {
        isNew.value = false
        selectedPageId.value = created._id
        openPages.value.add(created._id)
      },
    })
    return
  }

  if (selectedPageId.value) updatePage({ mongoId: selectedPageId.value, payload })
}

function requestSavePage() {
  if (retypedSections.value.length) return openTypeChangeModal()
  savePage()
}

function confirmTypeChange() {
  closeTypeChangeModal()
  savePage()
}

function saveSectionData() {
  if (!section.value) return
  saveSection({ mongoId: section.value._id, data: sectionValues.value as JsonObject })
}

function handleDeletePage() {
  if (!selectedPageId.value) return
  deletePage(selectedPageId.value, {
    onSuccess: () => {
      selectedPageId.value = null
      selectedSectionId.value = null
    },
  })
}

const pendingOrphanId = ref<string | null>(null)

function requestDeleteOrphan(mongoId: string) {
  pendingOrphanId.value = mongoId
  openDeleteOrphanModal()
}

function handleDeleteOrphan() {
  if (!pendingOrphanId.value) return
  deleteOrphan(pendingOrphanId.value)
  pendingOrphanId.value = null
}
</script>

<template>
  <AdminSplitLayout class="admin-pages">
    <template #nav-header>
      <h3 class="admin-pages__nav-title">{{ $t('admin.pages.title') }}</h3>
      <BaseButton v-if="canManageStructure" color="primary" size="sm" @click="startCreate">
        {{ $t('common.create') }}
      </BaseButton>
    </template>

    <template #nav>
      <BaseLoader v-if="isLoading" />
      <p v-else-if="!pages.length" class="admin-pages__placeholder">
        {{ $t('common.emptyList') }}
      </p>

      <div class="admin-pages__list">
        <!-- Группы семейств: направления и архив прошедших сезонов. У страниц,
             созданных до фичи, family нет — они попадают в направления -->
        <div v-for="group in pagesByFamily" :key="group.family" class="admin-pages__family">
          <h4 class="admin-pages__family-title">{{ $t(group.title) }}</h4>

          <div
            v-for="page in group.items"
            :key="page._id"
            class="admin-pages__group"
            :class="{ open: openPages.has(page._id) }"
          >
            <div class="admin-pages__group-heading">
              <button
                type="button"
                class="admin-pages__group-title"
                :class="{ active: selectedPageId === page._id && !selectedSectionId }"
                @click="selectPage(page)"
              >
                <span>{{ page.data.name.ru || page.page }}</span>
                <span v-if="!page.data.isShow" class="admin-pages__badge">
                  {{ $t('admin.pages.draft') }}
                </span>
              </button>
              <button
                type="button"
                class="admin-pages__group-toggle"
                :aria-expanded="openPages.has(page._id)"
                @click="togglePage(page._id)"
              >
                <BaseIcon name="arrow-down" :size="16" />
              </button>
            </div>

            <div class="admin-pages__group-body">
              <div class="admin-pages__group-items">
                <p v-if="!page.data.sections.length" class="admin-pages__hint">
                  {{ $t('admin.pages.noSections') }}
                </p>
                <div
                  v-for="item in page.data.sections"
                  :key="item.sectionId"
                  class="admin-pages__item"
                  :class="{ active: selectedPageId === page._id && selectedSectionId === item.sectionId }"
                  @click="selectSection(page, item.sectionId)"
                >
                  {{ item.name.ru || item.sectionId }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <template #default>
      <BaseLoader v-if="isEditorLoading" />

      <!-- Страница: адрес, подпись, состав секций -->
      <template v-else-if="isPageEditor">
        <div class="admin-pages__header">
          <h3>{{ isNew ? $t('admin.pages.createTitle') : (selectedPage?.data.name.ru || selectedPage?.page) }}</h3>
          <div class="admin-pages__header-actions">
            <RouterLink
              v-if="!isNew && selectedSlug"
              class="admin-pages__link"
              :to="selectedPublicHref"
              target="_blank"
            >
              {{ $t('admin.pages.openPage') }}
            </RouterLink>
            <BaseButton
              v-if="!isNew && canManageStructure"
              color="error"
              variant="outline"
              :disabled="isDeleting"
              @click="openDeletePageModal"
            >
              {{ $t('common.delete') }}
            </BaseButton>
            <BaseButton color="primary" :disabled="isSaving" @click="requestSavePage">
              {{ isSaving ? $t('admin.pagesData.saving') : $t('common.save') }}
            </BaseButton>
          </div>
        </div>

        <div class="base-block-md">
          <FormGenerator v-model="pageValues" :formConfig="pageConfig" />
        </div>

        <p class="admin-pages__hint">{{ $t('admin.pages.sectionsHint') }}</p>

        <!-- У архива свой манифест блоков: живые блоки сезона в селекте
             типов скрыты, но редактору полезно знать, почему -->
        <p v-if="selectedFamily === 'archive'" class="admin-pages__hint">
          {{ $t('archive.forbiddenBlocksHint') }}
        </p>

        <!-- Секции, выпавшие из манифеста. Данные живы: вернул секцию с тем же
             ключом — содержимое на месте. Здесь их можно убрать насовсем -->
        <div v-if="!isNew && orphans.length" class="admin-pages__orphans">
          <h4 class="admin-pages__orphans-title">{{ $t('admin.pages.unusedTitle') }}</h4>
          <p class="admin-pages__hint">{{ $t('admin.pages.unusedHint') }}</p>
          <div v-for="orphan in orphans" :key="orphan._id" class="admin-pages__orphan">
            <span>{{ orphan.sectionId }}</span>
            <span class="admin-pages__orphan-type">{{ orphan.formId }}</span>
            <BaseButton size="sm" color="error" icon="trash" @click="requestDeleteOrphan(orphan._id)" />
          </div>
        </div>

        <div class="admin-pages__footer">
          <BaseButton color="primary" :disabled="isSaving" @click="requestSavePage">
            {{ isSaving ? $t('admin.pagesData.saving') : $t('common.save') }}
          </BaseButton>
        </div>
      </template>

      <!-- Секция: содержимое одного блока, форма приезжает по его типу -->
      <template v-else-if="isSectionEditor && section">
        <div class="admin-pages__header">
          <h3>{{ sectionRef?.name.ru || section.sectionId }}</h3>
          <div class="admin-pages__header-actions">
            <BaseButton color="primary" :disabled="isSectionSaving" @click="saveSectionData">
              {{ isSectionSaving ? $t('admin.pagesData.saving') : $t('common.save') }}
            </BaseButton>
          </div>
        </div>

        <div class="base-block-md">
          <FormGenerator v-model="sectionValues" :formConfig="sectionConfig" />
        </div>

        <div class="admin-pages__footer">
          <BaseButton color="primary" :disabled="isSectionSaving" @click="saveSectionData">
            {{ isSectionSaving ? $t('admin.pagesData.saving') : $t('common.save') }}
          </BaseButton>
        </div>
      </template>

      <template v-else>
        <p class="admin-pages__placeholder">{{ $t('admin.pages.selectPlaceholder') }}</p>
      </template>

      <ModaelDelete
        :id="MODAL_DELETE_PAGE"
        :title="$t('admin.pages.deleteTitle')"
        @delete="handleDeletePage"
      >
        {{ $t('admin.pages.deleteText') }}
      </ModaelDelete>

      <ModaelDelete
        :id="MODAL_DELETE_ORPHAN"
        :title="$t('admin.pages.deleteSectionTitle')"
        @delete="handleDeleteOrphan"
      >
        {{ $t('admin.pages.deleteSectionText') }}
      </ModaelDelete>

      <ModaelDelete :id="MODAL_TYPE_CHANGE" :title="$t('admin.pages.typeChangeTitle')">
        {{ $t('admin.pages.typeChangeText', { sections: retypedSections.map(item => item.name.ru || item.sectionId).join(', ') }) }}
        <template #buttons>
          <BaseButton color="primary" size="lg" @click="confirmTypeChange">
            {{ $t('common.save') }}
          </BaseButton>
          <BaseButton color="accent" variant="outline" size="lg" @click="closeTypeChangeModal">
            {{ $t('common.cancel') }}
          </BaseButton>
        </template>
      </ModaelDelete>
    </template>
  </AdminSplitLayout>
</template>

<style scoped lang="scss">
.admin-pages {
  --admin-split-nav-min-width: 240px;
}

.admin-pages__nav-title {
  font-size: 24px;
}

.admin-pages__list {
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
}

.admin-pages__family {
  display: flex;
  flex-direction: column;
}

.admin-pages__family-title {
  margin-top: $spacing-sm;
  font-size: 13px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: $color-text-secondary;
}

.admin-pages__group {
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
}

.admin-pages__group-heading {
  display: flex;
  align-items: center;
  gap: $spacing-xs;
  margin-top: $spacing-sm;
}

.admin-pages__group-title {
  flex: 1;
  display: flex;
  align-items: center;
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

  &.active {
    color: $color-primary;
  }
}

.admin-pages__group-toggle {
  flex-shrink: 0;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  transition: transform 0.25s ease;
}

.admin-pages__group.open .admin-pages__group-toggle {
  transform: rotate(180deg);
}

// Плавное раскрытие: grid-строка 0fr → 1fr анимирует авто-высоту
.admin-pages__group-body {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.25s ease;
}

.admin-pages__group.open .admin-pages__group-body {
  grid-template-rows: 1fr;
}

.admin-pages__group-items {
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
}

.admin-pages__item {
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

.admin-pages__badge {
  font-size: 12px;
  letter-spacing: 0;
  text-transform: none;
  color: $color-text-secondary;
}

.admin-pages__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: $spacing-md;
  margin-bottom: $spacing-md;
}

.admin-pages__header-actions {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
}

.admin-pages__link {
  color: $color-primary;
  text-decoration: underline;
}

.admin-pages__placeholder,
.admin-pages__hint {
  color: $color-text-secondary;
}

.admin-pages__hint {
  margin-top: $spacing-sm;
  font-size: 14px;
}

.admin-pages__orphans {
  margin-top: $spacing-lg;
  padding-top: $spacing-md;
  border-top: 1px solid $color-border;
}

.admin-pages__orphans-title {
  font-size: 18px;
}

.admin-pages__orphan {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  padding: $spacing-xs 0;
}

.admin-pages__orphan-type {
  color: $color-text-secondary;
  font-size: 14px;
}

.admin-pages__footer {
  display: flex;
  justify-content: flex-end;
  margin-top: $spacing-md;
}
</style>
