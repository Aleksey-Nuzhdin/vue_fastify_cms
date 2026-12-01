<script setup lang="ts">
import ProfileLayout from './ProfileLayout.vue';
import { ADMIN_SECTIONS } from '@/modules/admin/admin.sections';
import { useI18n } from 'vue-i18n';

const { t } = useI18n()

</script>
<template>
  <ProfileLayout :sizeButton="'lg'">
    <template #header>
      {{ t('nav.admin') }}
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
            size="lg"
          >{{ t(section.titleKey) }}</BaseButton>
        </RouterLink>
      </div>
    </template>
    <template #default>
      <RouterView />
    </template>
  </ProfileLayout>
</template>

<style scoped lang="scss">
:deep(.profile-main__container){
  flex-direction: column;
}
:deep(.profile-nav){
  flex-direction: row;
  display: flex;
  width: 100%;
  a{
    flex: 0 0 280px;
  }
}
.admin-layout__nav{
  display: flex;
  gap: $spacing-md;
}

</style>
