<script setup lang="ts">
import { computed } from 'vue'

import type { DirectionHeroPageData } from '@shared/types/form/pages/directions.pageData.types.shared'
import type { IconName } from '@/shared/ui/BaseIcon.vue'

// Тот же приём, что у баннера главной: SectionLayout с theme="primary" даёт
// градиент, паттерн и скругления — своей подложки блок не заводит.
const props = defineProps<{
  data: DirectionHeroPageData
}>()

// Кнопка без текста — это пустая строка массива, добавленная в админке и не
// заполненная. `?? []` прикрывает документы, которые ещё не пересеяны и хранят
// старое поле button объектом.
const visibleButtons = computed(
  () => (props.data.buttons ?? []).filter(button => !button.isHide && button.title),
)
</script>

<template>
<SectionLayout :id="data.id" without-title theme="primary" class="direction-hero__section">
  <template #content>
    <div class="direction-hero">
      <p v-if="data.eyebrow" class="direction-hero__eyebrow">{{ data.eyebrow }}</p>
      <div class="direction-hero__title-wrapper">
        <h1 class="direction-hero__title" v-dompurify-html="data.title"/>
      </div>

      <div v-if="data.features.length" class="direction-hero__features">
        <template v-for="(feature, index) of data.features" :key="'feature-' + index">
          <span v-if="index" class="direction-hero__divider" />
          <div class="direction-hero__feature">
            <span class="direction-hero__feature-icon">
              <BaseIcon :name="(feature.icon as IconName)" color="primary"/>
            </span>
            <span class="direction-hero__feature-title"
              v-dompurify-html="feature.title"/>
          </div>
        </template>
      </div>

      <div v-if="visibleButtons.length" class="direction-hero__buttons">
        <BaseLink v-for="(button, index) of visibleButtons" :key="'button-' + index"
          :href="button.url"
          :offset="100"
        >
          <BaseButton :color="button.color ?? 'primary'" :variant="button.variant"
            class="direction-hero__button-item"
          >
            {{ button.title }}
          </BaseButton>
        </BaseLink>
      </div>
    </div>
  </template>
</SectionLayout>
</template>

<style lang="scss" scoped>
// верхние скругления убраны: блок стыкуется с шапкой, как баннер главной
.direction-hero__section{
  border-top-left-radius: 0;
  border-top-right-radius: 0;

  display: flex;
  flex-direction: column;

  // высота на весь экран — как у баннера главной
  height: calc(100dvh + 64px);
  max-height: 1200px;
  min-height: 1095px;

  @include laptop{
    min-height: 730px;
    max-height: 850px;
  }

  @include tablet{
    height: 100dvh;
    max-height: 960px;
    min-height: 615px;

    padding-bottom: 24px;
  }
  @include mobile{
    max-height: 760px;
    min-height: 595px;

    padding-bottom: 16px;
  }
}

// Контент по центру видимой части блока. Блок уходит под фиксированную шапку,
// но DefaultLayout уже компенсирует это padding-top'ом первой секции
// (208/168/144/112px против 112px снизу) — поэтому центр контентной области и
// есть визуальный центр, ниже геометрического центра секции.
// Тянем всю цепочку обёрток SectionLayout, чтобы контенту было что центрировать.
.direction-hero__section{
  :deep(.container),
  :deep(.section-layout__container),
  :deep(.section-layout__content){
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  :deep(.section-layout__content){
    justify-content: center;
  }
}
.direction-hero{
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  color: $color-white;

}
.direction-hero__eyebrow{
  font-family: $font-title;
  font-size: 20px;
  text-transform: uppercase;
  text-align: center;
  line-height: 110%;
  margin-bottom: 32px;

  @include laptop{
    font-size: 14px;
    margin-bottom: 16px;
  }
}
.direction-hero__title{
  font-family: $font-title;
  text-align: center;
  font-weight: 500;
  text-transform: uppercase;

  --line-spase:24px;
  --line-size:168px;

  font-size: var(--line-size);
  line-height: calc( var(--line-size) + var(--line-spase) );
  margin-block: calc(-1 * (var(--line-spase) + 4px) );

  @include laptop{
    --line-spase:8px;
    --line-size:112px;
  }
  @include tablet{
    --line-spase:0px;
    --line-size:68px;
  }
  @include mobile{
    --line-spase:0px;
    --line-size:52px;
  }
}
.direction-hero__title-wrapper{
  margin-bottom: 48px;

  @include laptop{
    margin-bottom: 32px;
  }
  @include mobile{
    margin-bottom: 24px;
  }
}
.direction-hero__features{
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: center;
  gap: 24px;
  margin-bottom: 64px;

  @include laptop{
    margin-bottom: 40px;
  }
  @include mobile{
    gap: 15px;
    margin-bottom: 24px;
  }
}
.direction-hero__feature{
  display: flex;
  align-items: center;
  gap: 16px;
  text-align: left;
  font-size: 18px;
  line-height: 1.4;

  @include laptop{
    gap: 8px;
    font-size: 16px;
  }
  @include mobile{
    gap: 0;
    font-size: 14px;
  }
}
.direction-hero__feature-icon{
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background-color: $color-white;

  @include laptop{
    width: 40px;
    height: 40px;
  }
  @include mobile{
    display: none;
  }
}
.direction-hero__buttons{
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: center;
  gap: $spacing-lg;

  @include mobile{
    gap: 16px;
    align-items: stretch;

    &>*{
      flex: 1 1 100%;
      max-width: 400px;
    }
  }
}
.direction-hero__button-item{
  @include mobile{
    width: 100%;
  }
}
.direction-hero__divider{
  width: 1px;
  height: 40px;
  background-color: $color-white;

  @include laptop{
    height: 48px;
  }
  @include mobile{
    height: 34px;
  }
}
</style>
