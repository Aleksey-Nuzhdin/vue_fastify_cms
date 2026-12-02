<script setup lang="ts">
import DefaultLayout from './DefaultLayout.vue'
</script>
<template>
<DefaultLayout class="default-layout__baner">
  <slot />
</DefaultLayout>
</template>
<style lang="scss" scoped>
.default-layout__baner{
  padding-top: 0;
}

</style>
