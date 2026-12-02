<script setup lang="ts">
// без шапки и подвала — страница сама занимает весь экран (404)
</script>
<template>
  <main class="blank-layout">
    <slot> <RouterView /></slot>
  </main>
</template>

<style scoped lang="scss">
.blank-layout{
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}
</style>
