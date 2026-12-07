<script setup lang="ts">
import { ref, computed, watchEffect, watch } from 'vue'
import type { Register } from '../auth.types'
import { useAuthStore } from '../auth.store'
import { useRouter } from 'vue-router'
import { useShowPopup } from '@/shared/components/Popup/useShowPopup'
import { usePageData } from '@/shared/composables/content/usePageData'
import { useConfigData } from '@/shared/composables/content/useConfigData'
import { useFormErrors } from '@/shared/composables/useFormErrors'
import { useErrorMessage } from '@/shared/composables/useErrorMessage'
import { authApi } from '../auth.api'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const page = usePageData<Register.PageData>('page-register')
const config = useConfigData<Register.InitionalValues>('register')

const authStore = useAuthStore()
const showPopup = useShowPopup()
const errorMessage = useErrorMessage()

const formValue = ref<Register.InitionalValues | null>(null)

watchEffect(() => {
  if (config.initionalValues) {
    formValue.value = config.getInitionalValues()
  }
})

// Данные страницы ждём наравне с формой: без них вместо карточки на миг
// показалась бы заглушка «Регистрация закрыта» (isShow ещё не приехал)
const isLoading = computed(() => formValue.value === null || page.isLoading.value)

const router = useRouter()

const registerUser = async ()=>{
  if(formValue.value === null) return
  const {status, error, emailSent} = await authStore.register(formValue.value)
  if( status ){
    // Регистрация прошла, но приветственное письмо не ушло. Попапы живут вне
    // страницы (ShowPopup смонтирован в App.vue), поэтому предупреждение
    // переживёт переход и покажется уже на профиле
    if( emailSent === false ) showPopup.addWarningPopup(t('auth.register.popupMailNotSent'))
    router.push('/profile')
  }else{
    showPopup.addPopup({
      title: t('auth.register.popupErrorTitle'),
      text: errorMessage(error, 'register'),
      type: 'error'
    })
  }
}

const { errors, addValidator, validateFields, onFieldUpdate } = useFormErrors(
  () => formValue.value
)

//Проверка что email не занят
const validateEmailTaken = ref('loading')
const timeoutEmailValidate = ref<ReturnType<typeof setTimeout> | null>(null)
const msTimeout = 200
const isDirtyEmailValid = ref(false)


watch(()=> formValue.value?.email, () => {
  if (formValue.value?.email) {
    validateEmailTaken.value = 'loading'
    if(timeoutEmailValidate.value) clearTimeout(timeoutEmailValidate.value)
    timeoutEmailValidate.value = setTimeout( async () => {
      const {available} = await authApi.checkEmail(formValue?.value?.email || '')
      validateEmailTaken.value = available === true ? "" : 'exists'
      if(isDirtyEmailValid.value) validateFields('email')
    }, msTimeout)
  }
})

const emailRegular = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
addValidator('email', (v) => {
  isDirtyEmailValid.value = true
  if (!v) return t('validation.required')
  if(typeof v !== 'string') return t('validation.email.invalid')
  if(!emailRegular.test(v)) return t('validation.email.invalid')
  if(validateEmailTaken.value === 'loading') return t('validation.email.checking')
  if(validateEmailTaken.value === 'exists') return t('validation.email.taken')
  return true
})

addValidator('lastName', (v) => {
  if (!v) return t('validation.required')
  if(typeof v !== 'string') return t('validation.invalidValue')
  return true
})

addValidator('firstName', (v) => {
  if (!v) return t('validation.required')
  if(typeof v !== 'string') return t('validation.invalidValue')
  return true
})

addValidator('city', (v) => {
  if (!v) return t('validation.required')
  if(typeof v !== 'string') return t('validation.invalidValue')
  return true
})

const passwordRegular = /^[!-~]+$/
addValidator('password', (v) => {
  if (!v) return t('validation.required')
  if(typeof v !== 'string') return t('validation.invalidValue')
  if(v.length < 8) return t('validation.minLength', { n: 8 })
  if(v.length > 64) return t('validation.maxLength', { n: 64 })
  if(!passwordRegular.test(v)) return t('validation.passwordPattern')
  return true
})

addValidator('phone', (v) => {
  if (!v) return t('validation.required')
  if(typeof v !== 'string') return t('validation.invalidValue')
  if(v.replace(/\D/g, '').length < 11) return t('validation.phoneIncomplete')
  return true
})

// Сайт необязателен, но если заполнен — ждём домен с точкой. Схему дописывает
// authStore.register(), поэтому ввод вида "website.ru" тут валиден
const websiteRegular = /^(https?:\/\/)?[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/i
addValidator('website', (v) => {
  if (!v) return true
  if(typeof v !== 'string') return t('validation.invalidValue')
  if(!websiteRegular.test(v.trim())) return t('validation.website.invalid')
  return true
})


const consent = ref(false)
const consentErrorText = ref('')
const isConsentValidation = ref(false)
watchEffect(() => {
  if(!isConsentValidation.value) return
  consentErrorText.value = consent.value ? '' : t('validation.consentRequired')
})

const handleSubmit = () => {
  const isValidFields = validateFields(
    'lastName', 'firstName', 'phone', 'email', 'city', 'website', 'password'
  )
  isConsentValidation.value = true
  consentErrorText.value = consent.value ? '' : t('validation.consentRequired')

  if(!isValidFields || !consent.value) return
  registerUser()
}

const pageData = computed(() => page.pageData.value?.data || null)

</script>
<template>
<div class="container register-page__form-container">
  <FormWrapper v-if="!isLoading && pageData?.isShow"
    class="register-page__form"
  >
    <div class="register-page__content">
      <div class="register-page__head">
        <h2 class="register-page__form-title">{{ pageData.title }}</h2>
        <p class="register-page__form-description" v-if="pageData.description">
          {{ pageData.description }}
        </p>
      </div>
      <div class="register-page__form-block">
        <FormGenerator class="register-page__form-generator"
          v-model="formValue!"
          :formConfig="config.configData.value"
          :errors="errors"
          :onFieldUpdate="onFieldUpdate"
        />
        <div class="register-page__consent-wrapper">
          <div class="register-page__consent">
            <BaseCheckbox v-model="consent" value >
              <span>
                {{ $t('auth.register.consentPrefix') }}&nbsp;
                <a :href="pageData.consentLink" target="_blank"
                class="register-page__consent-link"
                >
                  {{ $t('auth.register.consentLink') }}
                </a>
              </span>
            </BaseCheckbox>
          </div>
          <div class="register-page__consent-error" v-if="consentErrorText">{{ consentErrorText }}</div>
        </div>
      </div>
      <div class="register-page__enter-block">
        <BaseButton size="lg" color="primary"
          class="register-page__enter-button"
          @click="handleSubmit"
        >{{ pageData.submitButton }}</BaseButton>
        <div class="register-page__login-block">
          <div class="register-page__login-text">{{ $t('auth.register.hasAccount') }}</div>
          <BaseLinkArrow routerLink to="/login">
            {{ $t('auth.register.signIn') }}
          </BaseLinkArrow>
        </div>
      </div>
    </div>
    <!-- Обложка карточки: структура по макету book_sib; брендированная
         картинка КС не переносится (ревью Q3) — место остаётся под
         нейтральную обложку ядра -->
    <div class="register-page__img"></div>
  </FormWrapper>
  <FormWrapper v-else-if="!isLoading && !pageData?.isShow"
    class="register-page__form"
  >
    <div class="register-page__content register-page__content--closed">
      <h2 class="register-page__form-title">{{ $t('auth.register.closed') }}</h2>
      <p class="register-page__form-description__closed">
        {{ $t('auth.register.closedDescription') }}
      </p>
      <div class="register-page__login-block">
        <div class="register-page__login-text">{{ $t('auth.register.hasAccount') }}</div>
        <BaseLinkArrow routerLink to="/login">
          {{ $t('auth.register.signIn') }}
        </BaseLinkArrow>
      </div>
    </div>
    <div class="register-page__img"></div>
  </FormWrapper>
  <BaseLoader color="primary" v-else size="lg"/>
</div>
</template>
<style lang="scss" scoped>
.register-page__form-container{
  display: flex;
  justify-content: center;
  align-items: center;
}
.register-page__form{
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  gap: 32px;
  width: width_cols(8);
  align-items: stretch !important;
  &>*{ flex: 1 0 0;  min-width: 0; }

  height: var(--auth-content-height);
  // пол — высота, которую реально требует форма: ниже неё поля начали бы
  // вылезать за карточку. Картинка в расчёт не идёт, она вне потока
  min-height: 755px;
  max-height: 755px;

  @include laptop{
    width: 100%;
    min-height: 700px;
    max-height: 700px;
  }

  @include tablet{
    flex-direction: column;
    width: 100%;
    max-width: width_cols(8, 'md');
    height: auto;
    max-height: none;
  }
}

.register-page__content{
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 32px;
}

.register-page__content--closed{
  justify-content: center;
  align-items: center;
  gap: $spacing-xl;
}

.register-page__head{
  display: flex;
  flex-direction: column;
  gap: $spacing-md;
}

.register-page__form-title{
  font-family: $font-title;
  font-size: 32px;
  font-weight: 600;
  text-transform: uppercase;
}

.register-page__form-description, .register-page__form-description__closed{
  font-size: 16px;
  font-weight: 350;
  line-height: 140%;

  @include desktop{
    font-size: 14px;
  }
}

.register-page__form-description__closed{
  text-align: center;
}

.register-page__form-block{
  display: flex;
  flex-direction: column;
  gap: $spacing-lg;
}

.register-page__form-generator{
  // Поля приезжают с cols: 6 — на узких экранах ужимаем сетку до 6 колонок,
  // и та же шестёрка становится одним полем в строку
  @include mobile{
    grid-template-columns: repeat(6, 1fr);
  }
}

.register-page__consent-wrapper{
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
}
.register-page__consent{
  display: flex;
  align-items: center;


}

.register-page__consent-link{
  color: $color-accent;
  text-decoration: underline;
}

.register-page__consent-error{
  font-size: 12px;
  color: $color-error;
}

.register-page__enter-block{
  display: flex;
  justify-content: center;
  flex-direction: column;
  gap: 24px;
}

.register-page__login-block{
  display: flex;
  flex-direction: column;
  gap: 14px;
  align-items: center;
}

.register-page__login-text{
  font-family: $font-title;
  font-size: 16px;
  font-weight: 400;
  line-height: 130%;
}

// Обложка карточки: контейнер по макету book_sib; брендированная картинка
// КС не переносится (ревью Q3) — место под нейтральную обложку ядра.
// picture вынесен из потока: иначе intrinsic-высота картинки
// участвует в расчёте высоты флекс-строки и растягивает всю карточку
.register-page__img{
  position: relative;
  overflow: hidden;

  &> :deep(picture){
    position: absolute;
    inset: 0;
  }

  @include tablet{
    display: none;
  }
}

</style>
