<script setup lang="ts">
import type { BlockGalleryPageData } from '@shared/types/form/pages/directions.pageData.types.shared'

// Галерея с раскладкой из макета: строки 6-3-3 / 3-3-6 из 12 колонок, узор
// повторяется каждые 6 картинок. Раскладка целиком в стилях (nth-child),
// поэтому любое число картинок встаёт без спецслучаев — неполный хвост
// просто заполняет строку как получится.
defineProps<{
  data: BlockGalleryPageData
}>()
</script>

<template>
<SectionLayout :id="data.id" :without-title="!data.title" title-tag="h2">
  <template #title>{{ data.title }}</template>

  <template #content>
    <div v-if="data.images.length" class="gallery">
      <div v-for="(image, index) of data.images"
        :key="'gallery-image-' + index"
        class="gallery__item"
      >
        <BaseImg v-if="image.url"
          class="gallery__image"
          :src="image.url"
          :alt="image.alt || data.title"
        />
      </div>
    </div>
  </template>
</SectionLayout>
</template>

<style lang="scss" scoped>
.gallery{
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  grid-auto-rows: 480px;
  gap: 24px;

  @include laptop{
    grid-auto-rows: 320px;
    gap: 16px;
  }
  @include tablet{
    grid-auto-rows: 240px;
  }
  @include mobile{
    grid-template-columns: repeat(2, 1fr);
    grid-auto-rows: 160px;
    gap: 10px;
  }
}
.gallery__item{
  grid-column: span 3;
  // Красная «тень» справа-снизу из макета
  box-shadow: 6px 6px 0 $color-primary;
  background-color: $color-gray;
  overflow: hidden;

  &:nth-child(6n + 1),
  &:nth-child(6n + 6){
    grid-column: span 6;
  }

  @include laptop{
    box-shadow: 4px 4px 0 $color-primary;
  }
  @include mobile{
    grid-column: span 1;
    box-shadow: 3px 3px 0 $color-primary;

    &:nth-child(6n + 1),
    &:nth-child(6n + 6){
      grid-column: span 2;
    }
  }
}
.gallery__image{
  display: block;
  width: 100%;
  height: 100%;

  :deep(img){
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}
</style>
