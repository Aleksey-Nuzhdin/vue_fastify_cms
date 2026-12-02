<script setup lang="ts">

</script>

<template>
  <form class="form-wrapper" @submit.prevent="">
    <slot />
  </form>
</template>

<style scoped lang="scss">
.form-wrapper {
  padding: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  background-color: $color-white;

  @include mobile{
    padding: 16px;
  }
}

</style>
