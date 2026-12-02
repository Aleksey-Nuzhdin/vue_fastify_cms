<script setup lang="ts">

defineProps<{
  href?: string,
  target?: string
  // текст над кнопкой; с ним фон плотнее, чтобы текст читался поверх фото
  description?: string
}>()
</script>
<template>
<div class="hover-bg-card" :class="{ 'hover-bg-card--with-description': description }">
  <slot name="content">
    <p v-if="description" class="hover-bg-card__description">{{ description }}</p>
    <BaseLink v-if="href" :href :target class="hover-bg-card__link">
      <BaseButton size="md" color="primary" variant="outline" border-color="transparent">
        <slot>{{ $t('common.goToSite') }}</slot>
      </BaseButton>
    </BaseLink>
  </slot>
</div>
</template>
<style lang="scss" scoped>
.hover-bg-card{
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  background-color: rgba($color-accent, .75);
  transition: opacity $transition-normal;
  // transition: opacity 5s;

  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;

  &:hover{
    opacity: 1;
    background-color: rgba($color-accent, .75);
  }

}
.hover-bg-card--with-description{
  gap: $spacing-md;
  padding: $spacing-lg;

  &,
  &:hover{
    background-color: rgba($color-accent, .92);
  }
}
.hover-bg-card__description{
  color: $color-white;
  text-align: center;
  font-size: 18px;
  line-height: 130%;

  @include laptop{
    font-size: 14px;
  }
}
.hover-bg-card__link{
  // opacity: 1;
  @include tablet{
    //Чтобы кликабельной стала вся карточка, а не только кнопка.
    width: 100%;
    height: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
  }
}
// с описанием ссылка не растягивается, иначе вытолкнет текст
.hover-bg-card--with-description .hover-bg-card__link{
  @include tablet{
    width: auto;
    height: auto;
  }
}
</style>
