<script setup lang="ts">
import { useAuthStore } from '@/modules/auth'
import LangSwitcher from './components/LangSwitcher.vue'
const authStore = useAuthStore()
authStore.init()

</script>
<template>
  <header class="header">
    <div class="header__container">
      <div>
        <RouterLink to="/" class="header__logo"  :alt="$t('common.logoAlt')"/>
      </div>
      <slot name="middle"/>
      <div class="header_controls">
        <slot name="prfoile">
          <LangSwitcher class="header__lang-switcher"/>
          <div class="dot header__dot"/>
          <template v-if="authStore.isAuth">
            <div class="header-controls__profile">
              <RouterLink to="/profile" class="header__link">
                <BaseButton color="primary" size="md">{{ $t('nav.account') }}</BaseButton>
              </RouterLink>
              <BaseButton color="primary" variant="outline" icon="logout" size="md" border-color="transparent" @click="authStore.logout"/>
            </div>
            <div class="header-controls__profile_laptop">
              <RouterLink to="/profile" class="header__link">
                <BaseButton color="primary" size="md" icon="profile"/>
              </RouterLink>
              <BaseButton color="primary" variant="outline" icon="logout" size="md" border-color="transparent" @click="authStore.logout"/>
            </div>
          </template>
          <template v-else>
            <div class="header-controls__profile">
              <!-- <RouterLink to="/signup" class="header__link">
                <BaseButton color="primary" size="md" >{{ $t('nav.signup') }}</BaseButton>
              </RouterLink> -->
              <RouterLink to="/login" class="header__link">
                <BaseButton color="primary" variant="outline" size="md">{{ $t('nav.login') }}</BaseButton>
              </RouterLink>
            </div>
            <div class="header-controls__profile_laptop">
              <RouterLink to="/login" class="header__link">
                <BaseButton color="primary" variant="filled" size="md" icon="login"/>
              </RouterLink>
            </div>
          </template>
        </slot>
        <slot name="in_after_controls"/>
      </div>
      <slot name="out_after_controls"/>
    </div>
  </header>
</template>

<style scoped lang="scss">
.header {

  background-color: $color-white;
  box-shadow: 0 4px 4px rgba(24, 39, 75, 0.08), 0 2px 4px rgba(24, 39, 75, 0.12);


  padding: $spacing-lg $spacing-xl;
  border-radius: $radius-xl;
  height: 112px;

  @include laptop{
    height: 96px;
    padding: 24px;
  }
  @include mobile{
    height: 80px;
    padding: 20px;
  }
}

.header__container {
  @include flex-between;

  &>*{
    flex: 1 1 auto;
  }
}

.header__logo {
  display: block;
  mask-image: url('/images/logo_with_text.svg');
  mask-size: contain;
  mask-repeat: no-repeat;
  background-color: $color-primary;
  height: 64px;
  width: 171px;
  @include laptop{
    width: 128px;
    height: 48px;
  }

  @include mobile{
    width: 108px;
    height: 40px;
  }
}

.header_controls{
  display: flex;
  justify-content: flex-end;
  gap: $spacing-xl;
  align-items: center;

  @include laptop{
    gap: 12px;
  }
}

.header-controls__profile{
  display: flex;
  gap: $spacing-md;
  &>*{
    flex-shrink: 0;
  }

  @include laptop{
    display: none;
  }
  @include tablet{
    display: flex;
  }
  @include mobile{
    display: none;
  }
}
.header-controls__profile_mobile{
  display: none;
  @include mobile{
    display: flex;
  }
  @include tablet{
    display: none;
  }
}

.header__lang-switcher{
  order:5;
  @include laptop{
    order:0;
  }
  @include tablet{
    order:2;
  }
}
.header__dot{
  display: none;
  @include laptop{
    display: block;
  }
  @include tablet{
    order:3;
  }

}

.header-controls__profile_laptop{
  display: none;
  @include laptop{
    display: flex;
  }
  @include tablet{
    display: none;
  }
  @include mobile{
    display: none;
  }
}
</style>
