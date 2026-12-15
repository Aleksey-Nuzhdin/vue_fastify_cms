<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import BaseModal from '@/shared/components/Modal/BaseModal.vue'
import { useModal } from '@/shared/components/Modal/composables/useModal'

// Подтверждение показывает состав того, что уйдёт в архив: смена очищает
// витрину целиком, и сухое «вы уверены?» для такой операции опасно
const props = defineProps<{
  fromYear: number
  targetYear: number
  counts: { applications: number; votes: number; guests: number; events: number }
  isRestore: boolean
}>()

const emit = defineEmits<{ submit: [targetYear: number] }>()

const MODAL_ID = 'admin-season-change'
const modal = useModal(MODAL_ID)

const { t } = useI18n()

const confirmText = computed(() =>
  t('admin.seasons.confirmText', { from: props.fromYear, to: props.targetYear }),
)

const confirmArchive = computed(() =>
  t('admin.seasons.confirmArchive', {
    from: props.fromYear,
    applications: props.counts.applications,
    votes: props.counts.votes,
    guests: props.counts.guests,
    events: props.counts.events,
  }),
)

const confirmRestore = computed(() =>
  t('admin.seasons.confirmRestore', { to: props.targetYear }),
)

// Модалка только подтверждает намерение: сама смена — в родителе, чтобы
// запрос и попапы жили в одном композабле useAdminSeasons на странице
function submit() {
  modal.closeModal()
  emit('submit', props.targetYear)
}

defineExpose({ open: modal.openModal })
</script>
<template>
  <BaseModal :id="MODAL_ID" :title="$t('admin.seasons.confirmTitle')">
    <div class="season-change-modal">
      <p>{{ confirmText }}</p>
      <!-- Вперёд: перечисляем, что уйдёт в архив, и предупреждаем про пустую
           витрину. При откате список не показываем — «вернётся» достаточно -->
      <template v-if="!isRestore">
        <p>{{ confirmArchive }}</p>
        <p class="season-change-modal__warning">{{ $t('admin.seasons.confirmWarning') }}</p>
      </template>
      <p v-else>{{ confirmRestore }}</p>
      <div class="season-change-modal__buttons">
        <BaseButton color="error" @click="submit">
          {{ $t('admin.seasons.confirmSubmit') }}
        </BaseButton>
        <BaseButton @click="modal.closeModal()">{{ $t('common.close') }}</BaseButton>
      </div>
    </div>
  </BaseModal>
</template>
<style lang="scss" scoped>
.season-change-modal {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: $spacing-md;
  gap: $spacing-sm;
  text-align: center;
}
.season-change-modal__warning {
  color: $color-error;
  font-weight: 600;
}
.season-change-modal__buttons {
  display: flex;
  gap: $spacing-sm;
  width: 100%;
  & > * { flex: 1; }
}
</style>
