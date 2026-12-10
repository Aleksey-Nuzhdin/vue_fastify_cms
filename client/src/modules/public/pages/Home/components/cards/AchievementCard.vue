<script setup lang="ts">
import { computed } from 'vue'
import type { AchievementItem } from '@shared/types/form/pages/home.pageData.types.shared'

const props = defineProps<{
  card: AchievementItem
}>()

const themeClass = computed(() => `achievement-card--theme-${props.card.theme || 'default'}`)
</script>
<template>
<article class="achievement-card" :class="themeClass">
  <p class="achievement-card__value">{{ card.value }}</p>
  <p class="achievement-card__label">{{ card.label }}</p>
</article>
</template>
<style lang="scss" scoped>
.achievement-card{
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: $spacing-sm;

  height: 100%;
  min-height: 200px;

  background-color: $color-gray-100;
  text-align: center;

  @include laptop{
    min-height: 160px;
  }
  @include mobile{
    min-height: 140px;
  }
}
.achievement-card__value{
  font-family: $font-title;
  font-size: 88px;
  font-weight: 700;
  line-height: 1;
  color: $color-primary;

  @include laptop{
    font-size: 60px;
  }
  @include tablet{
    font-size: 40px;
  }
}
.achievement-card__label{
  font-family: $font-text;
  font-size: 32px;
  line-height: 130%;
  color: $color-black;

  @include laptop{
    font-size: 24px;
  }
  @include tablet{
    font-size: 18px;
  }
}

.achievement-card--theme-primary{
  background-color: $color-primary;

  .achievement-card__value{
    color: $color-white;

    @supports (-webkit-text-stroke: 2px #fff){
      color: transparent;
      -webkit-text-stroke: 2px $color-white;
    }
  }
  .achievement-card__label{
    color: $color-white;
  }
}
</style>
