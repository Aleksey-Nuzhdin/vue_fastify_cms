<script setup lang="ts">
import { computed } from 'vue'
import { usePageSections } from '@/shared/composables/content/usePageSections'
import type { News } from '@shared/types/form/pages'
import type { PageData } from '@shared/types/form'
import NewsList from '../components/section/NewsList.vue'

// В CMS лежит только обвязка страницы (заголовок, якорь) — сами новости
// приезжают из коллекции news внутри NewsList
const { sections, isLoading } = usePageSections<PageData>('news')

const news = computed(() => {
  return sections.value?.find(s => s.id === 'news') as News.NewsData | undefined
})
</script>

<template>
  <BaseLoader v-if="isLoading" size="lg" />
  <NewsList v-else-if="news" :data="news.data" />
</template>
