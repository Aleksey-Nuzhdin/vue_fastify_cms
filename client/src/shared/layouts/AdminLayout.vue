<script setup lang="ts">
import ProfileLayout from './ProfileLayout.vue';
import { ADMIN_SECTIONS } from '@/modules/admin/admin.sections'

</script>
<template>
  <ProfileLayout class="admin-layout" :sizeButton="'md'" noFooter onlyProfileLink>
    <template #header>
      {{ $t('nav.admin') }}
    </template>
    <template #subNav>
      <div class="admin-layout__nav">
        <RouterLink
          v-for="section in ADMIN_SECTIONS"
          :key="section.name"
          :to="section.path"
          v-slot="{isActive}"
          v-can="section.access"
        >
          <BaseButton
            color="accent"
            :variant=" isActive ? 'filled' : 'outline'"
            size="md" radius="none"
          >{{ $t(section.titleKey) }}</BaseButton>
        </RouterLink>
      </div>
    </template>
    <template #default>
      <div class="admin-layout__content">
        <RouterView />
      </div>
    </template>
  </ProfileLayout>
</template>

<style scoped lang="scss">
// отступ сверху на 32px меньше, чем в DefaultLayout
.admin-layout>:deep(.default-layout__main)>*:first-child{
  padding-top: $spacing-xxl * 3 + 16px - 48px;

  @include laptop{
    padding-top: 168px - 48px;
  }
  @include tablet{
    padding-top: 144px - 48px;
  }
  @include mobile{
    padding-top: 112px - 48px;
  }
}
:deep(.profile-main__title){
  display: none;
}
:deep(.profile-main__container){
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
}
// :deep(.profile-nav-container){
//   flex-direction: row;
//   display: flex;
//   width: 100%;
//   // a{
//   //   flex: 0 0 280px;
//   // }
// }
// :deep(.profile-nav-container){
//   border: none;
// }
:deep(.profile-nav){
  padding: 8px;
  flex-direction: row;
  display: flex;
  width: 100%;
  border: none;

  // a{
  //   flex: 0 0 280px;
  // }
}
.admin-layout__nav{
  display: flex;
  order: -1;
  // gap: $spacing-md;
}
:deep(.profile-layout){
  flex: 1 0 100%;
}
</style>
