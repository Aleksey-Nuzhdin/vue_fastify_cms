<script setup lang="ts">
import DefaultLayout from './DefaultLayout.vue'

withDefaults(defineProps<{
  sizeButton?: 'xl' | 'lg' | 'md'
  noFooter?: boolean
  // в навигации только ссылка на профиль (админка)
  onlyProfileLink?: boolean
}>(), {
  sizeButton: 'md',
  noFooter: false,
  onlyProfileLink: false
})

</script>
<template>
  <DefaultLayout :noFooter="noFooter">
    <div class="container">
      <h1 class="profile-main__title">{{ $t('nav.account') }}</h1>
      <div class="profile-main__container">
        <div class="profile-nav-container">
          <div class="profile-nav">
            <RouterLink v-if="!onlyProfileLink" to="/admin" active-class="active"
              v-slot="{ isActive }"
              v-can="'admin:panel'"
            >
              <BaseButton class="profile-nav__button_tablet" color="primary"
                :variant="isActive ? 'filled' : 'outline'"
              >{{ $t('nav.admin') }}</BaseButton>
              <span class="profile-nav__span">
                {{ $t('nav.admin') }}
              </span>
            </RouterLink>
            <RouterLink to="/profile" active-class="active"
               v-slot="{ isExactActive }"
            >
              <BaseButton class="profile-nav__button_tablet" color="primary"
                :variant="isExactActive ? 'filled' : 'outline'"
              >{{ $t('nav.profile') }}</BaseButton>
              <span class="profile-nav__span">
                {{ $t('nav.profile') }}
              </span>
            </RouterLink>
            <RouterLink v-if="!onlyProfileLink" to="/profile/reports" active-class="active"
               v-slot="{ isActive }"
            >
              <BaseButton class="profile-nav__button_tablet" color="primary"
                :variant="isActive ? 'filled' : 'outline'"
              >{{ $t('nav.reports') }}</BaseButton>
              <span class="profile-nav__span">
                {{ $t('nav.reports') }}
              </span>
            </RouterLink>
          </div>
        </div>
        <slot name="subNav"></slot>
        <div class="profile-layout">
          <slot>
            <RouterView />
          </slot>
        </div>
      </div>
    </div>
  </DefaultLayout>
</template>

<style scoped lang="scss">
.profile-main__title{
  font-family: $font-title;
  font-size: 54px;
  font-weight: 600;
  line-height: 100%;
  letter-spacing: 0.04em;
  margin-bottom: 32px;
  text-transform: uppercase;
}

// minmax(0, 1fr), а не 1fr: у 1fr минимум трека — auto, поэтому грид обязан
// спрашивать у содержимого min-content вклад. Этот замер идёт при ещё
// неизвестной ширине, и всё, у чего высота выводится из ширины (квадратные
// плитки галереи в форме заявки), отдаёт наружу нулевую высоту — соседние
// блоки встают выше и налезают. Chrome кэширует этот замер жёстче Firefox
.profile-main__container{
  display: grid;
  gap: 24px;

  grid-template-columns: repeat(12, minmax(0, 1fr));

  @include laptop{
    gap: 16px;
    grid-template-columns: width_cols(3,'lg') 1fr;
  }

  @include tablet{
    gap: 24px;
    display: flex;
    flex-direction: column;
  }
}

.profile-nav-container{
  grid-column: span 3;
  min-width: 0;

  @include laptop{
    grid-column: span 1;

  }
}
.profile-nav{
  display: flex;
  flex-direction: column;
  gap: 24px;
  border: 1px solid $color-body-line-gray;
  padding: 32px;

  @include laptop{
    gap: 16px;
    padding: 24px;
  }
  @include tablet{
    border: none;
    padding: 0;
    flex-direction: row;
    gap: 12px;
  }
  @include mobile{
    flex-direction: column;
  }

  &>a{
    font-family: $font-title;
    font-size: 18px;
    font-weight: 500;
    line-height: 100%;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    &.active{
      color: $color-primary;
    }
  }

  &>*{
    flex: 1 1 100%;
    min-width: 0;
  }
}

.profile-nav__button_tablet{
  display: none;
  height: 58px;
  width: 100%;
  @include tablet{
    display: block;
  }
}
.profile-nav__span{
  display: block;
  @include tablet{
    display: none;
  }
}

.profile-layout{
  grid-column: 5 / span 8;
  min-width: 0;

  @include laptop{
    grid-column: 2/3;
  }
}

</style>
