<script setup lang="ts">
import type { BlockAboutCardsPageData } from '@shared/types/form/pages/directions.pageData.types.shared'
// Карточка одолжена у секции «Цифры и факты» главной — та же вёрстка и темы
import AchievementCard from '@/modules/public/pages/Home/components/cards/AchievementCard.vue'

// Два столбца: слева текст, справа сетка карточек 2×N. Каждая часть
// необязательна — пустое описание или пустой массив просто не рисуются.
defineProps<{
  data: BlockAboutCardsPageData
}>()
</script>

<template>
<SectionLayout :id="data.id" :without-title="!data.title" title-tag="h2">
  <template #title>{{ data.title }}</template>

  <template #content>
    <div class="about-cards">
      <div v-if="data.description" class="about-cards__text">
        <QuillText :html="data.description" allowLinks class="about-cards__quill" />
      </div>

      <div v-if="data.cards.length" class="about-cards__list">
        <AchievementCard v-for="(card, index) of data.cards"
          :key="'about-card-' + index"
          :card="card"
        />
      </div>
    </div>
  </template>
</SectionLayout>
</template>

<style lang="scss" scoped>
.about-cards{
  display: flex;
  gap: 24px;
  justify-content: space-between;
  align-items: center;

  @include tablet{
    flex-direction: column;
    align-items: stretch;
  }
}
.about-cards__text{
  width: width_cols(5);
  align-self: flex-start;

  @include laptop{
    width: width_cols(5, 'lg');
  }
  @include tablet{
    width: 100%;
  }
}
.about-cards__quill{
  font-family: $font-text;
  font-size: 20px;

  @include laptop{
    font-size: 14px;
  }
}
.about-cards__list{
  width: width_cols(6);
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px;

  @include laptop{
    width: width_cols(6, 'lg');
    gap: 16px;
  }
  @include tablet{
    width: 100%;
  }
  @include mobile{
    gap: 10px;
  }
}
</style>
