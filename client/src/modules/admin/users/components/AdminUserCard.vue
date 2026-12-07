<script setup lang="ts">
import BaseModal from '@/shared/components/Modal/BaseModal.vue'
import ModaelDelete from '@/shared/components/modals/ModaelDelete.vue'

import FormGenerator from '@/shared/ui/form/FormGenerator.vue'
import { useModal } from '@/shared/components/Modal/composables/useModal'
import { deepMerge } from '@/shared/composables/utils/useDeepMerge'
import { useAdminUser } from '../composables/useAdminUser'
import { useShowPopup } from '@/shared/components/Popup/useShowPopup'
import { useConfigData } from '@/shared/composables/content/useConfigData'
import { usePermissions } from '@/shared/composables/usePermissions'
import { USER_ROLES } from '@shared/constants'

import type { Profile } from '@shared/types/form/pages'
import type { ReturnUser } from './../admin.users.type'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'


const props = defineProps<{
  user: ReturnUser
}>()

const { isSuperAdmin, can } = usePermissions()

const { t } = useI18n()
const showPopup = useShowPopup()
const { deleteUser, updateUser } = useAdminUser(props.user._id)


const MODAL_ID_DELETE = 'admin-user-card-modal-delete__' + props.user._id
const deletModal = useModal(MODAL_ID_DELETE)
const deleteUserSubmit = async (id: string) => {
  const res = await deleteUser(id)
  if(res) showPopup.addSuccessPopup(t('admin.users.deleted'))
  else showPopup.addErrorPopup(t('admin.users.deleteError'))
  deletModal.closeModal()
}


const MODAL_ID = 'admin-user-card-modal__' + props.user._id
const editModal = useModal(MODAL_ID)

const formValue = ref<ReturnUser>(deepMerge(props.user,props.user))

const opentEditModal = () => {
  formValue.value = deepMerge(props.user,props.user)
  editModal.openModal()
}

// Хранимого поля с полным именем нет — склеиваем из трёх частей
const fullName = computed(() =>
  [props.user.lastName, props.user.firstName, props.user.middleName].filter(Boolean).join(' ')
)

const config = useConfigData<Profile.InitionalValues>('profile')

const formConfig = computed(() => {
  const res = deepMerge(config.configData.value, config.configData.value)
  // res.fields.push({
  //   field: 'password',
  //   label: 'Пароль',
  //   type:'input',
  //   placeholder:'Введите новый пароль',
  //   options:{ type:'password' }
  // })
  // Роли раздаёт только users:manageRoles — куратору конкурса, который
  // смотрит пользователей, поле не показываем вовсе
  if (!can('users:manageRoles')) return res
  // Список строится из USER_ROLES, а не руками: иначе новая роль молча
  // выпадает из админки
  res.fields.push({
    field: 'roles',
    label: t('admin.users.rolesLabel'),
    type:'multi-select',
    placeholder: t('admin.users.rolesPlaceholder'),
    options:{ options: USER_ROLES
      // superAdmin показываем только суперадмину: сервер это всё равно
      // отрежет в sanitizeRoles, но предлагать недоступное незачем
      .filter(role => role !== 'superAdmin' || isSuperAdmin.value)
      // seasonCurator — та же логика: роль даёт смену сезона (архивация
      // данных), выдать её может только superAdmin
      .filter(role => role !== 'seasonCurator' || can('users:grantSeasonCurator'))
      .map(role => ({ value: role, title: t(`admin.users.roles.${role}`) }))
    }
  })
  return res
})

const editUser = async ()=>{
  const res = await updateUser(props.user._id, formValue.value)
  editModal.closeModal()
  if(res) showPopup.addSuccessPopup(t('admin.users.updated'))
  else showPopup.addErrorPopup(t('admin.users.updateError'))
}

</script>
<template>
<div class="admin-user-card">
  <div class="admin-user-card__content">
    <div class="admin-user-card__name">{{ fullName || $t('admin.users.notSpecified') }}</div>
    <div class="admin-user-card__separator">/</div>
    <div class="admin-user-card__email">{{ user.email }}</div>
    <div class="admin-user-card__separator">/</div>
    <div class="admin-user-card__phone">
      {{ user.phone || $t('admin.users.notSpecified') }}
    </div>
    <div class="admin-user-card__separator">/</div>
    <div class="admin-user-card__organization">
      {{ user.organization || $t('admin.users.notSpecified') }}
    </div>
    <!-- <div class="admin-user-card__separator">/</div> -->
    <!-- <div class="admin-user-card__status">
      <div class="admin-user-card__status-icon" :class=".status"/>
      {{ $t(`admin__report-cards__status.${report.status}`) }}
    </div> -->
  </div>
  <div class="admin-user-card__actions">
    <BaseButton color="accent" icon="edit" @click="opentEditModal" radius="none" size="md" />
    <!-- <BaseButton color="accent" icon="eye-show" /> -->
    <BaseButton
      v-can="'users:delete'"
      color="error" icon="trash" @click="deletModal.openModal" radius="none" size="md"
    />
  </div>
</div>
<BaseModal :id="MODAL_ID" :title="$t('admin.users.editTitle')">
  <div class="admin-user-card__form-edit container">
    <FormGenerator v-if="config.isLoading"
      :form-config="formConfig"
      v-model="formValue"
    />
    <BaseLoader v-else overlay/>
    <div class="admin-user-card__form-buttons">
      <BaseButton v-can="'users:write'"
        @click="editUser" color="accent"
      >{{ $t('common.save') }}</BaseButton>
      <BaseButton @click="editModal.closeModal" color="secondary">{{ $t('common.cancel') }}</BaseButton>
    </div>
  </div>
</BaseModal>
<ModaelDelete :id="MODAL_ID_DELETE" :title="$t('admin.users.deleteTitle')" @delete="deleteUserSubmit(user._id)">
  {{ $t('admin.users.confirmDeleteUser') }}
  <br />
  <br />
  <b>&laquo;{{ fullName || user.email }}&raquo;</b>?
</ModaelDelete>
</template>
<style lang="scss" scoped>
.admin-user-card{
  display: flex;
  gap: $spacing-sm;
  justify-content: space-between;
  border: 1px solid $color-gray-200;
  padding: 8px;
}
// width: 100px + flex-grow: ширина берётся из родителя, а не из текста —
// длинное имя или email режутся многоточием, а не распирают карточку
.admin-user-card__content{
  width: 100px;
  display: flex;
  gap: $spacing-xs;
  align-items: center;
  flex-grow: 1;
}
.admin-user-card__separator{
  font-size: 18px;
  color: $color-primary;
  line-height: 1;
}

.admin-user-card__name, .admin-user-card__email,
.admin-user-card__phone, .admin-user-card__organization{
  font-size: 18px;
  flex: 0 0 120px;
  @include text-ellipsis;
  @include desktop{
    font-size: 16px;
  }
}
.admin-user-card__name{
  flex-basis: 300px;
  flex-grow: 1;
}
.admin-user-card__email{
  flex-basis: 300px;
}
.admin-user-card__phone{
  flex-basis: 180px;
}
.admin-user-card__organization{
  flex-basis: 550px;
}

.admin-user-card__actions{
  flex-shrink: 0;
  display: flex;
  gap: $spacing-sm;
}
.admin-user-card__form-edit{
  display: flex;
  flex-direction: column;
  gap: $spacing-lg;
}
</style>
