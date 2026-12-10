<script setup lang="ts">
// Секции страниц (type: 'page'). Вся работа — в ContentDataEditor, он же
// обслуживает справочники на /admin/lists.
import ContentDataEditor from '../components/ContentDataEditor.vue'
</script>

<template>
  <ContentDataEditor type="page" nav-title-key="admin.pagesData.pagesTitle" />
</template>
