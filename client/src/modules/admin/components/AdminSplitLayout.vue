<script setup lang="ts">
// Раскладка разделов админки «меню слева + редактор справа».
//
// Колонка меню едет за прокруткой страницы (sticky) и не выше экрана: шапка
// с заголовком и «Создать» стоит на месте, а длинный список прокручивается
// внутри колонки.
//
// <AdminSplitLayout>
//   <template #nav-header>заголовок, кнопка «Создать»</template>
//   <template #nav>лоадер / «пусто» / список</template>
//   редактор
// </AdminSplitLayout>
//
// Ширина колонки — через CSS-переменные на корне (из scoped-стиля страницы):
//   --admin-split-nav-width      по умолчанию auto (по содержимому)
//   --admin-split-nav-min-width  по умолчанию 260px
//   --admin-split-nav-max-width  по умолчанию none
defineSlots<{
  'nav-header'?(): unknown
  nav?(): unknown
  default?(): unknown
}>()
</script>

<template>
  <div class="admin-split">
    <aside class="admin-split__nav">
      <div v-if="$slots['nav-header']" class="admin-split__nav-header">
        <slot name="nav-header" />
      </div>
      <div class="admin-split__nav-list">
        <slot name="nav" />
      </div>
    </aside>

    <div class="admin-split__content">
      <slot />
    </div>
  </div>
</template>

<style lang="scss" scoped>
// Отступ колонки от верха экрана, когда она прилипла
$nav-sticky-top: 40px;

.admin-split {
  display: flex;
  gap: $spacing-lg;
  min-height: 400px;
}

.admin-split__nav {
  width: var(--admin-split-nav-width, auto);
  min-width: var(--admin-split-nav-min-width, 260px);
  max-width: var(--admin-split-nav-max-width, none);
  border-right: 1px solid $color-border;
  padding-right: $spacing-md;
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
  // без flex-start колонка растянется на высоту редактора и sticky не сработает
  align-self: flex-start;
  position: sticky;
  top: $nav-sticky-top;
  max-height: calc(100dvh - #{$nav-sticky-top} - #{$spacing-lg});
}

.admin-split__nav-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $spacing-sm;
}

.admin-split__nav-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  // прокрутка списка не передаётся странице, когда список докручен до края
  overscroll-behavior: contain;
  padding-right: $spacing-xs;
}

.admin-split__content {
  flex: 1;
  min-width: 0;
}
</style>
