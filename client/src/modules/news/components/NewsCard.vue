<script setup lang="ts">
import { computed } from 'vue'
import type { NewsPublic } from '@shared/types'

// Общая карточка новости: лента /news и блок на главной.
// Лежит в модуле news рядом с api и композаблами, а не в shared/ui —
// это доменный компонент, а не базовый примитив.
//
// Вёрстки пока нет: сырая заготовка под будущие стили.
const props = defineProps<{
  news: NewsPublic
}>()

// Обложка карточки — первая картинка массива, отдельного поля под неё нет
const cover = computed(() => props.news.images[0]?.image ?? '')
</script>

<template>
  <article class="news-card">
    <div class="news-card__wrapper">
      <div class="news-card__img">
        <BaseImg v-if="cover"
          :src="cover"
          :alt="news.title"
          loading="lazy"
          :size-map="{
            ultra: { width:256, height:256 },
            laptop:{ width:140, height:140 },
            tablet:{ width:120, height:120 },
          }"
        />
      </div>
      <div class="news-card__content">
        <h3 class="news-card__title">{{ news.title }}</h3>
        <p class="news-card__description" v-if="news.description">{{ news.description }}</p>
        <div class="news-card__footer">
          <time class="news-card__time">{{ news.publishedAt }}</time>
          <BaseLinkArrow :href="`/news/${news.id}`" class="news-card__more">{{ $t('news.more') }}</BaseLinkArrow>
        </div>
      </div>
    </div>
    <div class="news-card__footer-mobile">
      <time class="news-card__time">{{ news.publishedAt }}</time>
      <BaseLinkArrow :href="`/news/${news.id}`" class="news-card__more">{{ $t('news.more') }}</BaseLinkArrow>
    </div>
  </article>
</template>

<style scoped lang="scss">
.news-card {
  background-color: #fff;
  padding: 24px;
  display: flex;
  gap: 24px;

  @include laptop{
    padding: 16px;
    gap: 16px;
  }
  @include mobile{
    gap: 8px;
    flex-direction: column;
  }

}
.news-card__wrapper{
  display: flex;
  gap: 24px;
  @include laptop{
    gap: 16px;
  }
}
.news-card__img{
  aspect-ratio: 1 / 1;
  width: 256px;
  flex-shrink: 0;

  @include laptop{
    width: 140px;
  }
  @include tablet{
    width: 160px;
  }
  @include tablet{
    width: 120px;
  }
}
.news-card__content{
  display: flex;
  flex-direction: column;
  gap: 8px;
  justify-content: space-between;

  @include laptop{
    gap: 6px;
  }
}
.news-card__title{
  font-family: $font-title;
  font-size: 24px;
  font-weight: 600;
  line-height: 110%;



  @include laptop{
    font-size: 18px;
    @include text-clamp(2)
  }
}
.news-card__description{
  align-self: stretch;
  flex-grow: 1;
  font-family: $font-text;
  font-size: 18px;
  line-height: 140%;
  letter-spacing: 0.18px;

  @include laptop{
    font-size: 14px;
    @include text-clamp(3)
  }

  @include tablet{
    @include text-clamp(4)
  }
}
.news-card__footer{
  display: flex;
  justify-content: space-between;
  padding-top: 8px;

  @include mobile{
    display: none;
  }
}
.news-card__time{
  align-self: stretch;
  flex-grow: 1;
  font-family: $font-text;
  font-size: 18px;
  line-height: 140%;
  letter-spacing: 0.18px;

  @include laptop{
    font-size: 14px;
  }
}
.news-card__more{
  @include laptop{
    font-size: 14px;
  }

}
.news-card__footer-mobile{
  display: none;
  @include mobile{
    display: flex;
    justify-content: space-between;
  }
}

</style>
