<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import type { BlockFormId, PageFamily } from '@shared/types'
import { usePageBuilder } from '../composables/usePageBuilder'
import { resolveBlockComponent } from '../registry'
import { resolveVariantBlocks } from '../variants'
import NotFoundPage from '@/pages/404Page.vue'

// Универсальный рендерер страниц конструктора. На нём живут страницы
// семейства 'directions' (/directions/:id) и главные страницы годов архива
// (/archive/2025), но ничего специфичного для них здесь нет: :id / :year —
// это slug страницы в коллекции pages, поэтому реестра направлений заводить
// не пришлось: страница существует ровно тогда, когда для неё есть документ.
//
// Состав и порядок блоков задаёт редактор в админке (docs/page-builder.md), а не
// вёрстка: здесь остаётся сопоставить formId с компонентом. Сервер отдаёт
// страницу готовой — скрытые секции убраны, язык внутри данных выбран.
const route = useRoute()

// Направления адресуются :id, архив — :year (slug архивной страницы — год).
// Семейство берём из меты роута и отдаём в запрос: страница чужого семейства
// по этому URL публично не существует (сервер ответит 404), а годы не по
// паттерну (:year всегда \d{4}) отсекает роутер
const pageSlug = computed(() => String(route.params.id ?? route.params.year ?? ''))
const family = (typeof route.meta.variant === 'string' ? route.meta.variant : undefined) as PageFamily | undefined

const { page, isLoading, isMissing } = usePageBuilder(pageSlug, family)

// Какие типы блоков разрешены на этом семействе страниц. null — семейство не
// задано или незнакомо: фильтра нет, рисуется всё, что есть в реестре
const allowedBlocks = computed(() => resolveVariantBlocks(route.meta.variant))

const isAllowed = (formId: BlockFormId) =>
  !allowedBlocks.value || allowedBlocks.value.includes(formId)

// Блок отрисуется, только если он есть и в манифесте семейства, и в реестре.
// Обе проверки пропускают секцию, а не роняют страницу: неизвестный тип блока
// (форму убрали из кода, а страница на неё ссылается) и блок, неуместный в этом
// семействе, одинаково стоят страницу одной секции, а не всей страницы
const sections = computed(() =>
  (page.value?.sections ?? [])
    .filter(section => isAllowed(section.formId))
    .map(section => ({ ...section, component: resolveBlockComponent(section.formId) }))
    .filter(section => section.component),
)
</script>

<template>
  <BaseLoader v-if="isLoading" size="lg" overlay/>

  <div v-else-if="isMissing" class="direction-page__not-found">
    <NotFoundPage />
  </div>

  <template v-else>
    <component
      v-for="section of sections"
      :key="section.sectionId"
      :is="section.component"
      :data="section.data"
    />
  </template>
</template>

<style lang="scss" scoped>

</style>
