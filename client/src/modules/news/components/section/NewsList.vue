<script setup lang="ts">
import { useNews } from '../../composables/useNews'
import NewsCard from '../NewsCard.vue'
import type { NewsPageData } from '@shared/types/form/pages/news.pageData.types.shared'

// Подписи секции приходят из группы news, сами новости — из коллекции
// отдельным запросом порциями по PAGE_SIZE: «Показать ещё» дозапрашивает
// следующую, кнопка пропадает, когда выдача догнала общее count с сервера.
defineProps<{
  data: NewsPageData
}>()

const PAGE_SIZE = 8

const { news, isLoading, isLoadingMore, hasMore, loadMore, error } = useNews({ limit: PAGE_SIZE })
</script>

<template>
<SectionLayout :id="data.id" title-tag="h1">
  <template #title>{{ data.title }}</template>

  <template #content>
    <BaseLoader v-if="isLoading" size="lg" />
    <p v-else-if="error">{{ $t('common.loadError') }}</p>
    <p v-else-if="!news.length">{{ $t('common.emptyList') }}</p>
    <template v-else>
      <div class="news-list">
        <NewsCard v-for="item of news"
          class="news-list__item"
          :key="item.id"
          :news="item"
        />
      </div>

      <div v-if="hasMore" class="news-list__more">
        <BaseButton color="primary" :disabled="isLoadingMore" @click="loadMore">
          {{ $t('common.showMore') }}
        </BaseButton>
      </div>
    </template>
  </template>
</SectionLayout>
</template>
<style lang="scss" scoped>
.news-list{
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;

  @include tablet{
    grid-template-columns: 1fr;
  }


}
.news-list__more{
  display: flex;
  justify-content: center;
  margin-top: 48px;

  @include mobile{
    margin-top: 24px;
  }
}
.news-list__item{
  border: 1px solid $color-gray-200;

  transition: border .3s ease;
  &:hover{
    border: 1px solid $color-primary;
  }
}
</style>
