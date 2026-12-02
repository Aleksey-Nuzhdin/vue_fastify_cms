<script setup lang="ts">

defineProps<{
  routerLink?: boolean
  direction?: 'left' | 'right'
  color?: 'accent' | 'primary'
}>()
</script>
<template>
  <component class="base__link_arrow"
    :class="{ 'base__link_arrow--left': direction === 'left' }"
    :style="{ color: color ? `var(--color-${color})` : '' }"
    :is="routerLink ? 'RouterLink' : 'a'"
    v-bind="$attrs"
    rel="noopener noreferrer"
  >
    <slot></slot>
    <BaseIcon :name="direction === 'left' ? 'arrow-left' : 'arrow-long-right'" size="20px"
      class="base__link_arrow-icon"
    />
  </component>
</template>
<style lang="scss" scoped>
.base__link_arrow{
  display: flex;
  align-items: center;
  color: $color-primary;
  font-family: $font-title;
  font-size: 18px;
  font-weight: 500;
  gap: $spacing-sm;

  @include mobile-only{
    // gap: 0;
  }

  &--left {
    flex-direction: row-reverse;
  }

  &:hover{
    &>.base__link_arrow-icon{
      transform: rotate(-45deg);
    }
  }
}
.base__link_arrow-icon{
  margin-top: 2px;
  transition: transform 0.2s ease;
}
</style>
