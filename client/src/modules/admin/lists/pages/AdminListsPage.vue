<script setup lang="ts">
// Справочники (type: 'content') — списки значений, которые не принадлежат одной
// странице: например, секции докладов. Их читают публичные страницы и формы
// через useOptionList.
import ContentDataEditor from '@/modules/admin/pages-data/components/ContentDataEditor.vue'
</script>

<template>
  <ContentDataEditor type="content" nav-title-key="admin.pagesData.dataTitle" />
</template>
