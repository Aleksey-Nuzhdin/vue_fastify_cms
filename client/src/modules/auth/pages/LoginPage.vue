<script setup lang="ts">
import { ref, computed, watchEffect } from 'vue'
import type { Login } from '@shared/types/form/pages'
import { usePageBandle } from '@/shared/composables/content/usePageBundle'
import { useAuthStore } from '../auth.store'
import { useShowPopup } from '@/shared/components/Popup/useShowPopup'
import { useErrorMessage } from '@/shared/composables/useErrorMessage'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { page, config } = usePageBandle<Login.PageData, Login.InitionalValues>('login')
const authStore = useAuthStore()
const { addErrorPopup } = useShowPopup()
const errorMessage = useErrorMessage()

const formValue = ref<Login.InitionalValues | null>(null)
const loginError = ref<string | null>(null)

watchEffect(() => {
  if (config.initionalValues) {
    formValue.value = config.getInitionalValues()
  }
})

const isLoading = computed(() => !(
  page.isLoading &&
  config.isLoading &&
  formValue.value !== null
))

const router = useRouter()
const route = useRoute()

// Куда вернуть после входа: ?redirect ставит гард роутера, разворачивая
// неавторизованного на /login с возвратом к закрытой странице.
// Только внутренний путь — '//evil.com' тоже начинается со слеша,
// но уводит на чужой сайт
const redirectPath = computed(() => {
  const redirect = route.query.redirect
  return typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
    ? redirect
    : null
})

const handleLogin = async () => {
  if (formValue.value === null) return
  loginError.value = null
  try {
    if (await authStore.login(formValue.value)) router.push(redirectPath.value ?? 'profile')
  } catch (error) {
    loginError.value = errorMessage(error, 'login')
    addErrorPopup(t('auth.login.popupError'))
  }
}
</script>

<template>
  <div class="container login-page__form-container">
    <FormWrapper v-if="!isLoading"
      class="login-page__form"
    >
      <div class="login-page__content">
        <h2 class="login-page__form-title">{{ $t('auth.login.title') }}</h2>
        <div class="login-page__form-block">
          <FormGenerator class="login-page__form-generator"
            v-model="formValue!"
            :formConfig="config.configData.value"
          />
          <div class="login-page__forgot-password">
            <RouterLink to="/forgot-password" class="login-page__forgot-link">{{ $t('auth.login.forgotPassword') }}</RouterLink>
          </div>
          <div v-if="loginError" class="login-page__error">{{ loginError }}</div>
        </div>
        <div class="login-page__enter-block">
          <BaseButton size="lg" color="primary"
            class="login-page__enter-button"
            @click="handleLogin"
          >{{ $t('auth.login.submit') }}</BaseButton>
          <div class="login-page__register-block">
            <div class="login-page__register-text">{{ $t('auth.login.noAccount') }}</div>
            <BaseLinkArrow routerLink to="/register">
              {{ $t('auth.login.register') }}
            </BaseLinkArrow>
          </div>
        </div>
      </div>
      <!-- Обложка карточки: структура по макету book_sib; брендированная
           картинка КС не переносится (ревью Q3) — место остаётся под
           нейтральную обложку ядра -->
      <div class="login-page__img-container">
      </div>
    </FormWrapper>
    <BaseLoader color="accent" v-else size="lg"/>
  </div>
</template>
<style lang="scss" scoped>
.login-page__form-container{
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.login-page__form{
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  gap: 32px;
  width: width_cols(8);
  align-items: stretch !important;

  height: var(--auth-content-height);
  min-height: 530px;
  max-height: 698px;

  &>*{ flex: 1 1 0; min-width: 0; }

  @include laptop{
    width: 100%;
  }

  @include mobile{
    min-height: 515px;
  }
}

.login-page__content{
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 32px;
}
.login-page__form-title{
  font-family: $font-title;
  font-size: 32px;
  font-weight: 600;
  margin-bottom: 32px;
  text-transform: uppercase;
}
.login-page__forgot-password{
  margin-bottom: $spacing-xl;
  width: 100%;
  display: flex;
  justify-content: flex-end;
}
.login-page__forgot-link{
  color: $color-accent;
  font-size: 14px;
  font-weight: 350;
  line-height: 16px;
  margin-top: -16px;

  &:hover{
    text-decoration: underline;
  }
}

.login-page__error{
  color: $color-error;
  font-size: 14px;
  font-weight: 350;
  text-align: center;
  margin-bottom: $spacing-sm;
}

.login-page__enter-block{
  display: flex;
  justify-content: center;
  flex-direction: column;
  gap: 24px;
}

.login-page__register-block{
  display: flex;
  flex-direction: column;
  gap: 14px;
  align-items: center;
}

.login-page__register-text{

  font-family: $font-title;
  font-size: 16px;
  font-weight: 400;
  line-height: 130%;
}

// Обложка: picture вынесен из потока — иначе intrinsic-высота картинки
// участвует в расчёте высоты флекс-строки и растягивает всю карточку
.login-page__img-container{
  position: relative;
  overflow: hidden;
  min-height: 0;
  @include tablet{
    display: none;
  }
}
.login-page__img{
  position: absolute;
  inset: 0;
}
</style>

