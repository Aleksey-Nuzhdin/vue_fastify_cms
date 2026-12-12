<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import { useNewsItem } from '../composables/useNewsItem'
import Slider from '@/shared/components/Slider.vue'
import {useShare} from '@/shared/composables/useShare'

// Подстраница новости. Данных из CMS здесь нет вообще — весь контент
// приезжает из коллекции news одним запросом по id из URL.
//
// Вёрстки пока нет: сырая заготовка под будущие стили. Галерея выведена
// простым списком, слайдер появится вместе с версткой.
const route = useRoute()
const newsId = computed(() => String(route.params.id ?? ''))

const { news, isLoading, error } = useNewsItem(newsId)

const { shareUrl, shareLinks, copyLink } = useShare(() => ({
  title: news.value?.title,
  description: news.value?.description,
  image: news.value?.images?.[0]?.image,
}))

</script>

<template>
  <BaseLoader v-if="isLoading" size="lg" />

  <!-- Скрытая, неопубликованная и несуществующая новость публично неотличимы — все 404 -->
  <SectionLayout v-else-if="error || !news" id="news-not-found" without-title>
    <template #content>
      <BaseLink href="/news">
        <BaseButton color="primary" variant="outline" size="md"
          icon="arrow-left"
        >{{ $t('common.back') }}</BaseButton>
      </BaseLink>
      <p>{{ $t('notFound.title') }}</p>
    </template>
  </SectionLayout>

  <SectionLayout v-else id="news-item" without-title>
    <template #content>
      <div class="news-item__header">
        <BaseLink href="/news">
          <BaseButton color="primary" variant="outline" size="md"
             icon="arrow-left"
          >{{ $t('common.back') }}</BaseButton>
        </BaseLink>
        <div class="news-item__content_deskop">
          <h1 class="news-item__title">{{ news.title }}</h1>
          <div class="news-item__date">
            <div class="news-item__tips news-item__date-value">
              <BaseIcon name="calendar" class="news-item__date-icon"/>
              <time>{{ news.publishedAt }}</time>
            </div>
            <div class="news-item__tips news-item__time-read"  v-if="news.readTime">
              <BaseIcon name="clock"  class="news-item__date-icon"/>
              <span>{{ $t('news.readTime', { count: news.readTime }) }}</span>
            </div>
          </div>
        </div>
      </div>
      <div class="news-item__body">
        <div class="news-item__content_laptop">
          <h1 class="news-item__title">{{ news.title }}</h1>
          <div class="news-item__date">
            <div class="news-item__tips news-item__date-value">
              <BaseIcon name="calendar" />
              <time>{{ news.publishedAt }}</time>
            </div>
            <div class="news-item__tips news-item__time-read"  v-if="news.readTime">
              <BaseIcon name="clock" />
              <span>{{ $t('news.readTime', { count: news.readTime }) }}</span>
            </div>
          </div>
          <div class="hr news-item__hr-tablet"/>
        </div>
        <div class="news-item__content">

          <div class="hr"/>

          <QuillText class="news-item__text" :html="news.text" allowLinks/>
          <div class="hr"/>
          <div class="news-item__share">
            <p class="news-item__share-title">
              {{ $t('common.share.title') }}
            </p>
            <div class="news-item__share-links">
              <component v-for="link in shareLinks" :key="link.target"
                :is="link.href ? 'a' : 'button'"
                class="news-item__share-link"
                :href="link.href"
                :target="link.href && '_blank'"
                :rel="link.href && 'noopener noreferrer'"
                :aria-label="link.label"
                @click="link.action?.()"
              >
                <!-- <BaseIcon :name="value" color="primary"/> -->
                <BaseButton color="primary" :icon="link.icon" icon-size="24" variant="outline" size="md"
                  class="news-item__share-button"
                />
              </component>

            </div>
          </div>
        </div>
        <div class="news-item__slider">
          <Slider :list="news.images">
            <template #listItem="{ item }">
              <div class="new-item__slide-item">
                <BaseImg :src="item.image" :alt="news.title" loading="lazy" />
              </div>
            </template>
          </Slider>
        </div>
      </div>
    </template>
  </SectionLayout>
</template>
<style lang="scss" scoped>
.news-item__header{
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 16px;
}
.news-item__date{
  display: flex;
  gap: 12px;
}
.news-item__tips{
  display: flex;
  gap: 8px;
  align-items: center;
  border: 1px solid $color-accent;
  color: $color-accent;
  padding: 10px;
  border-radius: 60px;

  @include laptop{
    font-size: 14px;
    height: 40px;
    padding: 0 10px;
  }
}
.news-item__date-icon{
  width: 18px;
  height: 18px;

  @include tablet{
    width: 16px;
    height: 16px;
  }
}
.news-item__body{
  display: flex;
  gap: 24px;
  justify-content: space-between;

  @include laptop{
    display: grid;
    gap: 16px;
    grid-template:
      "a b"
      "c b" / 1fr 1fr;
  }

  @include tablet{
    grid-template:
      "a" "b" "c"  / 1fr;
  }

  @include mobile{
    gap: 12px;
  }
}
.news-item__hr-tablet{
  display: none;
  @include tablet{
    display: block;
  }
}
.news-item__content{
  width: width_cols(6);
  display: flex;
  flex-direction: column;
  gap: 16px;

  @include laptop{
    grid-area: c;
    width: width_cols(6, 'lg');
  }
  @include tablet{
    width: calc(100vw - 32px);
  }
  @include mobile{
    width: calc(100vw - 20px);
    gap: 12px;
  }
}
.news-item__content_laptop{
  display: none;
  flex-direction: column;
  gap: 16px;

  @include laptop{
    grid-area: a;
    display: flex;
  }
  @include tablet{
    gap: 12px;
  }
}
.news-item__content_deskop{
  display: flex;
  flex-direction: column;
  gap: 16px;
  @include laptop{
    display: none;
  }
}
.news-item__title{
  font-family: $font-title;
  font-size: 40px;
  font-weight: 600;
  line-height: 130%;
  letter-spacing: 0.04em;

  @include laptop{
    font-size: 30px;
  }

  @include mobile{
    font-size: 24px;
  }
}
.news-item__text{
  font-size: 18px;

  @include laptop{
    font-size: 16px;
  }

  @include tablet{
    font-size: 14px;
  }
}
.news-item__share{
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.news-item__share-title{
  font-family: $font-title;
  font-size: 18px;
  font-weight: 600;

  @include laptop{
    font-size: 16px;
  }

  @include tablet{
    font-size: 14px;
  }
}
.news-item__share-links{
  display: flex;
  gap: 16px;
}
.news-item__share-link{

  border-radius: 50%;
}
.news-item__share-button{
  width: 48px;
  height: 48px;

  @include laptop{
    width: 40px;
    height: 40px;
  }
}
.news-item__slider, .new-item__slide-item{
  width: width_cols(5);
  @include laptop{
    grid-area: b;
    width: width_cols(6, 'lg');
  }
  @include tablet{
    width: calc(100dvw - 32px);
  }
  @include mobile{
    width: calc(100dvw - 20px);
  }
}
.new-item__slide-item{
  @include tablet{
    width: 680px;
  }
  @include mobile{
    width: 340px;
  }
}
</style>
