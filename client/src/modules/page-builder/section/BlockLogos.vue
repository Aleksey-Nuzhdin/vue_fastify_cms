<script setup lang="ts">
import { computed, ref } from 'vue'
import type { DirectionLogosPageData } from '@shared/types/form/pages/directions.pageData.types.shared'

// Логотип с ховером «Перейти на сайт» и фолбэком на название (alt картинки),
// если самого логотипа нет.
const props = defineProps<{
  data: DirectionLogosPageData
}>()

// limit приходит строкой: форма админки отдаёт значение любого input строкой.
// Пусто или мусор — показываем список целиком.
const limit = computed(() => {
  const value = Number(props.data.limit)
  return Number.isFinite(value) && value > 0 ? value : props.data.list.length
})

const isExpanded = ref(false)

const visibleList = computed(() =>
  isExpanded.value ? props.data.list : props.data.list.slice(0, limit.value),
)

const hasMore = computed(() => !isExpanded.value && props.data.list.length > limit.value)
</script>

<template>
<SectionLayout :id="data.id" :without-title="!data.title" title-tag="h2">
  <template #title>{{ data.title }}</template>

  <template #content>
    <div class="direction-logos__grid">
      <div v-for="(card, index) of visibleList" :key="'direction-logo-' + index"
        class="direction-logos__item"
      >
        <BaseImg :src="card.image" :alt="card.name" />
        <HoverBgCard v-if="card.link" :href="card.link" target="_blank" />
      </div>
    </div>

    <div v-if="hasMore" class="direction-logos__more">
      <BaseButton color="primary" @click="isExpanded = true">
        {{ $t('common.showMore') }}
      </BaseButton>
    </div>
  </template>
</SectionLayout>
</template>

<style lang="scss" scoped>
.direction-logos__grid{
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 24px;
  margin-bottom: 48px;

  @include laptop{
    gap: 16px;
    grid-template-columns: repeat(4, 1fr);
  }

  @include tablet{
    grid-template-columns: repeat(auto-fill, minmax(215px, 1fr));
  }

  @include mobile{
    gap: 10px;
    grid-template-columns: repeat(auto-fill, minmax(165px, 1fr));
  }
}
.direction-logos__item{
  position: relative;
  border: 1px solid $color-gray-200;
  aspect-ratio: 1/1;
}
.direction-logos__more{
  display: flex;
  justify-content: center;
}
</style>
