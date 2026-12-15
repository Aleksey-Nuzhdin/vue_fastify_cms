<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import AdminSplitLayout from '@/modules/admin/components/AdminSplitLayout.vue'
import SeasonChangeModal from '../components/SeasonChangeModal.vue'
import { useAdminSeasons } from '../composables/useAdminSeasons'
import { usePermissions } from '@/shared/composables/usePermissions'

import type { SeasonArchiveSummary, SeasonStats } from '@shared/types'

// Счётчики карточки и строк архива идут в одном порядке; ключи совпадают
// с admin.seasons.counts.* в локалах
const ACTIVE_KEYS: (keyof Omit<SeasonStats, 'files'>)[] = ['applications', 'votes', 'guests', 'events']
const ARCHIVE_KEYS: (keyof SeasonStats)[] = ['applications', 'votes', 'guests', 'events', 'files']

const { t } = useI18n()
const { can } = usePermissions()
const { state, isLoading, changeSeason, isPending } = useAdminSeasons()

const modal = ref<InstanceType<typeof SeasonChangeModal>>()

const currentYear = computed(() => state.value?.currentYear ?? 0)
const activeCounts = computed(() => state.value?.activeCounts)
const archives = computed(() => state.value?.archives ?? [])

// Что откроется в модалке: целевой год и режим (вперёд / откат из архива)
const modalTarget = ref<{ targetYear: number; isRestore: boolean } | null>(null)

function askChange(targetYear: number, isRestore: boolean) {
  modalTarget.value = { targetYear, isRestore }
  modal.value?.open()
}

// Модалка закрывается сама до эвита — здесь остаётся только сам запрос
function confirmChange(targetYear: number) {
  changeSeason(targetYear)
  modalTarget.value = null
}

// archivedAt — epoch-миллисекунды; локаль браузерная, как в остальном клиенте
function formatArchivedAt(ts: number | null): string {
  return ts ? new Date(ts).toLocaleDateString() : ''
}

function archiveStats(archive: SeasonArchiveSummary): string {
  const stats = archive.stats
  if (!stats) return t('admin.seasons.statsEmpty')
  return ARCHIVE_KEYS.map(key => `${t(`admin.seasons.counts.${key}`)}: ${stats[key]}`).join(' · ')
}
</script>
<template>
  <AdminSplitLayout class="admin-season">
    <template #nav-header>
      <h3 class="admin-season__nav-title">{{ $t('admin.seasons.title') }}</h3>
    </template>

    <template #nav>
      <BaseLoader v-if="isLoading" />
      <p v-else-if="!archives.length" class="admin-season__placeholder">
        {{ $t('admin.seasons.archivesEmpty') }}
      </p>
      <div v-else class="admin-season__list">
        <div v-for="archive in archives" :key="archive.year" class="admin-season__archive">
          <div class="admin-season__archive-head">
            <span class="admin-season__archive-year">{{ archive.year }}</span>
            <BaseButton
              v-can="'season:manage'"
              color="secondary"
              size="sm"
              :disabled="isPending"
              @click="askChange(archive.year, true)"
            >
              {{ $t('admin.seasons.restoreBtn') }}
            </BaseButton>
          </div>
          <span v-if="archive.archivedAt" class="admin-season__archive-date">
            {{ formatArchivedAt(archive.archivedAt) }}
          </span>
          <span class="admin-season__archive-stats">{{ archiveStats(archive) }}</span>
        </div>
      </div>
    </template>

    <template #default>
      <BaseLoader v-if="isLoading" />
      <template v-else-if="state">
        <div class="admin-season__card base-block-md">
          <h3 class="admin-season__current">
            {{ $t('admin.seasons.currentLabel') }}: {{ currentYear }}
          </h3>
          <h4 class="admin-season__subtitle">{{ $t('admin.seasons.activeDataTitle') }}</h4>
          <ul class="admin-season__counts">
            <li v-for="key in ACTIVE_KEYS" :key="key" class="admin-season__count">
              <span>{{ $t(`admin.seasons.counts.${key}`) }}</span>
              <b>{{ activeCounts?.[key] ?? 0 }}</b>
            </li>
          </ul>
        </div>

        <!-- v-can прячет кнопку от тех, кому смена недоступна; пояснение для
             остальных — ниже, отдельной строкой -->
        <BaseButton
          v-can="'season:manage'"
          class="admin-season__next-btn"
          color="primary"
          :disabled="isPending"
          @click="askChange(currentYear + 1, false)"
        >
          {{ $t('admin.seasons.nextYearBtn') }}
        </BaseButton>
        <p v-if="!can('season:manage')" class="admin-season__placeholder">
          {{ $t('admin.seasons.hintNoRights') }}
        </p>
      </template>

      <SeasonChangeModal
        ref="modal"
        :from-year="currentYear"
        :target-year="modalTarget?.targetYear ?? currentYear"
        :counts="activeCounts ?? { applications: 0, votes: 0, guests: 0, events: 0 }"
        :is-restore="modalTarget?.isRestore ?? false"
        @submit="confirmChange"
      />
    </template>
  </AdminSplitLayout>
</template>
<style lang="scss" scoped>
.admin-season__nav-title {
  font-size: 24px;
}
.admin-season__placeholder {
  color: $color-text-secondary;
}
.admin-season__list {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
}
.admin-season__archive {
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
  padding: $spacing-xs $spacing-sm;
  border-bottom: 1px solid $color-border;
}
.admin-season__archive-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: $spacing-sm;
}
.admin-season__archive-year {
  font-weight: 600;
}
.admin-season__archive-date {
  font-size: 12px;
  color: $color-text-secondary;
}
.admin-season__archive-stats {
  font-size: 12px;
  color: $color-text-secondary;
}
.admin-season__current {
  margin-bottom: $spacing-md;
}
.admin-season__subtitle {
  margin-bottom: $spacing-sm;
  font-size: 16px;
}
.admin-season__counts {
  display: flex;
  flex-wrap: wrap;
  gap: $spacing-md;
  list-style: none;
  padding: 0;
  margin: 0;
}
.admin-season__count {
  display: flex;
  gap: $spacing-xs;
  font-size: 16px;
}
.admin-season__next-btn {
  margin-top: $spacing-md;
}
</style>
