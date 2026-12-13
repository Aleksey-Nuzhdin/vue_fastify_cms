<script setup lang="ts">
import { computed } from 'vue';
import { useAdminFilesNavigation } from '../composables/useAdminFilesNavigation';
import { useModal } from '@/shared/components/Modal/composables/useModal';

import FileCard from '../components/FileCard';
import FolderCard from '../components/FolderCard.vue';
import ModalCreateFolder from '../components/ModalCreateFolder.vue';
import ModalCreateFile from '../components/ModalCreateFile.vue';
import { useStorageListControls } from '../composables/useStorageListControls';

const { currentFolder, currentFolderId, goToRoot, openFolder, files, folders } = useAdminFilesNavigation()

const { sortType, searchQuery, visibleFolders, visibleFiles, toggleSort, isSortFlipped } =
  useStorageListControls(files.data, folders.data)

// isLoading/isError — Ref'ы от vue-query, поэтому читаем через .value,
// иначе объект Ref всегда truthy и состояния не переключаются
const isLoading = computed(()=> folders.isLoading.value || files.isLoading.value || currentFolder.isLoading.value)
const isError = computed(()=> folders.isError.value || files.isError.value || currentFolder.isError.value)
const errorText = computed(()=>
  [folders.error.value?.message, files.error.value?.message, currentFolder.error.value?.message]
  .filter(Boolean).join(', ')
)

const sortedBreadCrumbs = computed(()=>{
  if(!currentFolder.data.value) return []
  return [...currentFolder.data.value.breadCrumbs]
    .sort((a,b)=> parseInt(a._id, 16) - parseInt(b._id, 16))
})


function goBack() {
  const crumbs = sortedBreadCrumbs.value
  if (crumbs.length > 0) {
    openFolder(crumbs[crumbs.length - 1]!._id)
  } else {
    goToRoot()
  }
}

const CREATE_FOLDER_MODAL_ID = 'create-folder-modal'
const folderModa = useModal(CREATE_FOLDER_MODAL_ID)

const CREATE_FILE_MODAL_ID = 'create-file-modal'
const fileModa = useModal(CREATE_FILE_MODAL_ID)


</script>
<template>
  <div class="admin-files">
    <div class="admin-files__nav">
      <div class="admin-files__header" v-if="currentFolder.data.value">
        <BaseButton @click="goBack()" size="md" width="80">←</BaseButton>
        <div class="admin-files__breadcrumbs">
          <template v-for="crumb of sortedBreadCrumbs">
            <span> / </span>
            <div class="admin-files__breadcrumbs-item"
              @click="openFolder(crumb._id)"
            >
              {{ crumb.name }}
            </div>
          </template>
          <span> / </span>
          <div class="admin-files__breadcrumbs-item active">
            {{ currentFolder.data.value.name}}
          </div>
          <!-- <div>
            {{ currentFolderId }}
          </div> -->
        </div>
      </div>



      <div class="admin-files__btn-create">
        <BaseButton v-can="'storage:write'" @click="folderModa.openModal()" size="md">{{ $t('admin.files.createFolderBtn') }}</BaseButton>
        <BaseButton v-can="'storage:write'" @click="fileModa.openModal()" size="md">{{ $t('admin.files.uploadFileBtn') }}</BaseButton>
      </div>
      <div class="admin-files__toolbar">
        <div class="admin-files__sort">
          <button class="admin-files__sort-item" type="button" @click="toggleSort('date')">
            <span class="admin-files__sort-item-title"
              :class="{ active: sortType === 'date' }"
            >
              {{ $t('common.sortDate') }}
            </span>
            <BaseIcon name="arrow-long-up" class="admin-files__sort-icon" size="18"
              :class="{ flipped: isSortFlipped('date') }"
              :color="sortType === 'date' ? 'primary' : 'gray'"
            />
          </button>
          <button class="admin-files__sort-item" type="button" @click="toggleSort('name')">
            <span class="admin-files__sort-item-title"
              :class="{ active: sortType === 'name' }"
            >
              {{ $t('common.sortName') }}
            </span>
            <BaseIcon name="arrow-long-down" class="admin-files__sort-icon" size="18"
              :class="{ flipped: isSortFlipped('name') }"
              :color="sortType === 'name' ? 'primary' : 'gray'"
            />
          </button>
        </div>
        <BaseInput v-model="searchQuery" class="admin-files__search"
          :placeholder="$t('common.searchPlaceholder')"
        />
      </div>
    </div>
    <div class="admin-files__content" v-if="!isLoading">

      <div class="admin-files__body">
        <div class="admin-files__folder-list">
          <FolderCard
            v-for="folder in visibleFolders"
            :folder
            @click="openFolder(folder._id)"
          />
        </div>
        <div class="admin-files__files-list">
          <FileCard v-for="file in visibleFiles"
            :file
          />
        </div>
        <p class="admin-files__empty" v-if="(visibleFolders.length + visibleFiles.length) === 0">
          {{ searchQuery.trim() ? $t('common.notFound') : $t('admin.files.empty') }}
        </p>
        <p class="text-color-error"
          v-if="isError"
        >{{errorText}}</p>
      </div>
    </div>
    <BaseLoader v-else overlay/>
  </div>
  <ModalCreateFolder :id="CREATE_FOLDER_MODAL_ID"/>
  <ModalCreateFile :id="CREATE_FILE_MODAL_ID"/>
</template>
<style lang="scss" scoped>
.admin-files__body{
  display: flex;
  flex-wrap: wrap;
  gap: $spacing-md;
}

.admin-files__nav{
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.admin-files__content{
  margin-top: 16px;
}
.admin-files__toolbar{
  display: flex;
  align-items: center;
  gap: $spacing-md;
}

.admin-files__btn-create{
  display: flex;
  gap: 10px;
}

.admin-files__sort{
  display: flex;
  gap: $spacing-md;
  flex-shrink: 0;
}

.admin-files__sort-item{
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  font-size: 0.875rem;
}

.admin-files__sort-item-title{
  font-size: 18px;
  color: $color-gray-400;

  &.active{
    color: $color-primary;
  }
}

.admin-files__sort-icon{
  transition: transform $transition-normal;

  &.flipped{
    transform: rotate(180deg);
  }
}

.admin-files__search{
  flex: 1;
  max-width: 320px;
}
.admin-files__folder-list, .admin-files__files-list{
  display:contents;
}

.admin-files__breadcrumbs{
  display: flex;
  gap: $spacing-sm;
}

.admin-files__breadcrumbs-item{
  cursor: pointer;
  &:hover{
    text-decoration: underline;
  }

  &.active{
    font-weight: bold;
    cursor: default;
    &:hover{
      text-decoration: none;
    }
  }
}
.admin-files__header{
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  flex-grow: 0;
  width: 40%;
}

.admin-files__breadcrumbs{
  flex: 1;
  padding: 5px 10px;
  border: 1px solid $color-border;
  border-radius: $radius-md;
  align-items: center;
}
</style>
