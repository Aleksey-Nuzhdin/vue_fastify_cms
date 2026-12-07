<script setup lang="ts">
import DefaultLayout from './DefaultLayout.vue'

</script>
<template>
<DefaultLayout noFooter class="auth-layout">
  <div class="auth-layout__content">
    <slot />
  </div>
</DefaultLayout>

</template>

<style scoped lang="scss">

$padding-top: 160px;
$padding-bottom: 16px;

.auth-layout{
  padding-top: $padding-top;
  padding-bottom: $padding-bottom;

  // высота, доступная контенту страницы — используется дочерними страницами
  --auth-content-height: calc(100dvh - #{$padding-top} - #{$padding-bottom});

  // Брендированный градиент+паттерн КС в ядро не переносится (ревью Q3):
  // фон — сплошной цвет primary из палитры VFC, как у SectionLayout (C-09)
  background-color: $color-primary;
  position: relative;

  &>:deep(.default-layout__main){
    &>*{
      &:first-child{
        padding-top: 0;
      }
      &:nth-last-child(2)::after{
        display: none;
      }
    }
  }

  @include mobile{
    $padding-top: 115px;
    padding-top: $padding-top;
    --auth-content-height: calc(100dvh - #{$padding-top} - #{$padding-bottom});
  }
}

.auth-layout__content{

  display: flex;
  justify-content: center;
  align-items: center;
  flex-grow: 1;
}
</style>
