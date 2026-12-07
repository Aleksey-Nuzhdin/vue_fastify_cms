<script setup lang="ts">
import PaginationItem from '@/shared/components/Pagination/PaginationItem.vue'
// import AdminReportCard from '../components/AdminReportCard.vue'
import AdminUserCard from '../components/AdminUserCard.vue'

import { useAdminUsers } from '../composables/useAdminUsers'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { GetUsersQuery } from './../admin.users.type'

const { t } = useI18n()

// '' — «все годы»: BaseSelect не умеет пустое значение кроме строки
type UsersFilter = Omit<GetUsersQuery, 'year'> & { year: number | '' }

const filter = ref<UsersFilter>({
  name: '',
  email: '',
  phone: '',
  organization: '',
  year: '',
  sort: 'newest',
})

const toQuery = ({ year, ...rest }: UsersFilter): GetUsersQuery => ({
  ...rest,
  year: year || undefined,
})

const adminUsers = useAdminUsers(toQuery(filter.value))

const yearOptions = computed(() => [
  { value: '', title: t('admin.users.yearFilterAll') },
  ...(adminUsers.years.data.value ?? []).map(year => ({ value: year, title: String(year) })),
])

const sortOptions = computed(() => [
  { value: 'newest', title: t('admin.users.sort.newest') },
  { value: 'oldest', title: t('admin.users.sort.oldest') },
])
const pagination = computed(() => adminUsers.pagination)

const setPage = (val: number) => pagination.value.goToPage(val)

const isLoading = computed(() => adminUsers.list.isLoading)
const usersList = computed(() => adminUsers.list.data.value?.list || [])

let updateTimer: null | ReturnType<typeof setTimeout> = null

watch(filter.value, () => {
  if (updateTimer) clearTimeout(updateTimer)
  updateTimer = setTimeout(() => {
    adminUsers.setFilters(toQuery(filter.value))
  }, 300)
})

</script>
<template>
  <div>
    <div class="admin-user-list__filter">
      <BaseInput :placeholder="$t('admin.users.namePlaceholder')" v-model="filter.name" />
      <BaseInput :placeholder="$t('admin.users.emailPlaceholder')" v-model="filter.email" />
      <BaseInput :placeholder="$t('admin.users.phonePlaceholder')" v-model="filter.phone" />
      <BaseInput :placeholder="$t('admin.users.organizationPlaceholder')" v-model="filter.organization" />
      <BaseSelect
        :options="yearOptions"
        v-model="filter.year"
        :placeholder="$t('admin.users.yearPlaceholder')"
      />
      <BaseSelect
        :options="sortOptions"
        v-model="filter.sort"
        :placeholder="$t('admin.users.sortPlaceholder')"
      />
    </div>
    <PaginationItem :pagination="pagination" @go-to-page="(val) => setPage(val)">
      <div class="admin-user-list" v-if="isLoading">
        <AdminUserCard v-for="user in usersList" :key="user._id" :user />
        <p v-if="usersList.length === 0" class="admin-user-list__empty">{{ $t('admin.users.empty') }}</p>
      </div>
      <div class="admin-user-list__loader" v-else>
        <BaseLoader overlay size="lg" />
      </div>
    </PaginationItem>
  </div>
</template>
<style lang="scss" scoped>
.admin-user-list__filter {
  display: flex;
  gap: $spacing-lg;
  margin-bottom: $spacing-lg;
  &>*{
    flex: 1;
  }
  @include desktop{
    gap: $spacing-md;
    margin-bottom: $spacing-md;
  }
}
.admin-user-list {
  display: flex;
  flex-direction: column;
  gap: $spacing-md;
}
.admin-user-list__loader {
  height: 500px;
  background-color: transparent;
}
.admin-user-list__empty{
  color: $color-text-secondary;
  font-size: 18px;
  @include desktop{
    font-size: 16px;
  }
}
</style>
