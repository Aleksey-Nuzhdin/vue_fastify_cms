<script setup lang="ts">
import { computed, ref } from 'vue'
import type { BlockListStringsPageData } from '@shared/types/form/pages/directions.pageData.types.shared'

// Сетка текстовых карточек в две колонки с «Показать ещё» — та же механика
// лимита, что у BlockLogos.
const props = defineProps<{
  data: BlockListStringsPageData
}>()

// `?? []` прикрывает секцию, созданную до того, как в форме появился список
const list = computed(() => props.data.list ?? [])

// limit приходит строкой: форма админки отдаёт значение любого input строкой.
// Пусто или мусор — показываем список целиком.
const limit = computed(() => {
  const value = Number(props.data.limit)
  return Number.isFinite(value) && value > 0 ? value : list.value.length
})

const isExpanded = ref(false)

const visibleList = computed(() =>
  isExpanded.value ? list.value : list.value.slice(0, limit.value),
)

const hasMore = computed(() => !isExpanded.value && list.value.length > limit.value)
</script>

<template>
<SectionLayout :id="data.id" :without-title="!data.title" title-tag="h2">
  <template #title>{{ data.title }}</template>

  <template #content>
    <ul class="list-strings__grid">
      <li v-for="(item, index) of visibleList" :key="'list-strings-' + index"
        class="list-strings__item"
      >
        <!-- Ссылка растянута на всю карточку, чтобы кликалась не только надпись -->
        <BaseLink v-if="item.link" :href="item.link" target="_blank" rel="noopener noreferrer"
          class="list-strings__content list-strings__content--link"
        >
          {{ item.title }}
        </BaseLink>
        <span v-else class="list-strings__content">{{ item.title }}</span>
      </li>
    </ul>

    <div v-if="hasMore" class="list-strings__more">
      <BaseButton color="primary" @click="isExpanded = true">
        {{ $t('common.showMore') }}
      </BaseButton>
    </div>
  </template>
</SectionLayout>
</template>

<style lang="scss" scoped>
.list-strings__grid{
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px;

  @include laptop{
    gap: 16px;
  }

  @include mobile{
    gap: 10px;
    grid-template-columns: 1fr;
  }
}
.list-strings__item{
  display: flex;
  background-color: $color-gray-100;
}
.list-strings__content{
  display: flex;
  align-items: center;
  flex-grow: 1;
  padding: 32px;
  color: inherit;
  text-decoration: none;
  font-family: $font-text;
  font-size: 24px;
  font-weight: 500;
  line-height: 130%;
  text-transform: uppercase;

  @include laptop{
    font-size: 18px;
  }

  @include tablet{
    padding: 16px;
    font-size: 16px;
  }
}
.list-strings__content--link{
  transition: color 0.2s ease;

  &:hover{
    color: $color-primary;
  }
}
.list-strings__more{
  display: flex;
  justify-content: center;
  margin-top: 48px;

  @include mobile{
    margin-top: 32px;
  }
}
</style>
