<script setup lang="ts">
import { usePageData } from '@/shared/composables/content/usePageData'
import type { Header } from '@shared/types/form/pages'
import { ref } from 'vue'
import EmptyHeader from './EmptyHeader.vue'

import { useAuthStore } from '@/modules/auth'
const authStore = useAuthStore()
authStore.init()


function scrollToSection(event: Event) {
  event.preventDefault()
  const target = event.currentTarget as HTMLAnchorElement
  const id = target.getAttribute('href')
  if (!id) return
  const el = document.querySelector(id)
  if (!el) return
  const header = document.querySelector('.default-layout__header') as HTMLElement | null
  const headerHeight = header?.offsetHeight ?? 0
  const top = el.getBoundingClientRect().top + window.scrollY - headerHeight - 30
  window.scrollTo({ top, behavior: 'smooth' })
}

const {pageData, isLoading} = usePageData<Header.PageData>('header')

const isOpenHum = ref(false)
const humTouched = ref(false)
function toggleHum() {
  isOpenHum.value = !isOpenHum.value
  humTouched.value = true
}

function closeHum() {
  if (!isOpenHum.value) return
  isOpenHum.value = false
  humTouched.value = true
}

</script>

<template>
  <EmptyHeader>
    <template #middle>
      <nav class="header__nav" v-if="!isLoading">
        <RouterLink class="header-nav__link" v-for="section in pageData?.data.sections " :key="section.link"
          :to="section.link"
          active-class="active text-bottom-line"
          @click="scrollToSection"
        >{{ section.title }}</RouterLink>
      </nav>
    </template>
    <template #in_after_controls>
      <div class="dot header-dot"/>
      <div class="header__hum">
        <button class="header-hum__btn" @click="toggleHum">
          <div class="header-hum__btn-line_top" :class="{ open: isOpenHum, close: !isOpenHum && humTouched }"></div>
          <div class="header-hum__btn-line_top" :class="{ open: isOpenHum, close: !isOpenHum && humTouched }"></div>
          <div class="header-hum__btn-line_top" :class="{ open: isOpenHum, close: !isOpenHum && humTouched }"></div>
        </button>
      </div>
      <Teleport to="body">
        <Transition name="hum-bg">
          <div class="header__hum-bg" v-show="isOpenHum">
            <div class="header-hum__nav-mobile"
              :class="{open: isOpenHum}"
            >
              <div class="header-hum__nav-mobile-header">
                <button class="header-hum__btn header-hum__btn_mobile" @click="toggleHum">
                  <div class="header-hum__btn-line" :class="{ open: isOpenHum, close: !isOpenHum && humTouched }"></div>
                  <div class="header-hum__btn-line" :class="{ open: isOpenHum, close: !isOpenHum && humTouched }"></div>
                </button>
                <div>
                   <template v-if="authStore.isAuth">
                      <div class="app-header__controls-profile">
                        <RouterLink to="/profile" class="header__link" @click="closeHum">
                          <BaseButton color="primary" size="md">{{ $t('nav.account') }}</BaseButton>
                        </RouterLink>
                        <BaseButton color="primary" variant="outline" icon="logout" size="md" border-color="transparent" @click="closeHum(); authStore.logout()"/>
                      </div>
                    </template>
                    <template v-else>
                      <div class="app-header__controls-profile">
                        <RouterLink to="/signup" class="header__link" @click="closeHum">
                          <BaseButton color="primary" size="md" >{{ $t('nav.signup') }}</BaseButton>
                        </RouterLink>
                        <RouterLink to="/login" class="header__link" @click="closeHum">
                          <BaseButton color="primary" variant="outline" size="md">{{ $t('nav.login') }}</BaseButton>
                        </RouterLink>
                      </div>
                    </template>
                </div>
              </div>
              <div class="header-hav__nam-list">
                <div  v-for="section in pageData?.data.sections "
                  :key="section.link"
                >
                  <BaseLink :href="section.link"
                     class="header-nav__link-mobile"
                     @click="closeHum"
                  >
                    {{ section.title }}
                  </BaseLink>
                </div>
              </div>
              <div class="header-hum__nav-mobile-footer">

              </div>
            </div>
          </div>
        </Transition>
      </Teleport>
    </template>
  </EmptyHeader>
</template>

<style scoped lang="scss">
.header__logo {
  display: block;
  mask-image: url('/images/logo_with_tex.svg');
  mask-size: contain;
  mask-repeat: no-repeat;
  background-color: $color-accent;
  height: 88px;
  width: 184px;
  @include desktop{
    width: 134px;
    height: 64px;
  }

  @include tablet{
    &.header__logo-nav-menu{
      height: 88px;
      width: 184px;
      display: none;
    }
  }
}

.header__nav{
  display: flex;
  justify-content: center;
  gap: 32px;

  flex: 0 0 auto;
  @include desktop{
    gap: 16px;
  }
  @include tablet{
    display: none;
  }
}
.header-nav__link{
  color: $color-black;
  font-family: $font-title;
  font-size: 16px;
  font-weight: 500;
  transition: $transition-normal;
  line-height: 1.1;


  &:hover{
    color: $color-primary;
  }

  @include laptop{
    font-size: 12px;
  }

  &.active{
    color: $color-primary;
  }
}

.header-dot{
  display: none;
  @include tablet{
    display: block;
  }
  @include mobile{
    display: none;
  }
}

.header__hum{
  order: 10;
  position: relative;
  display: none;
  align-items: center;
  @include tablet{
    display: flex;
  }

}
.header-hum__btn{
  width: 44px;
  height: 44px;
  position: relative;
  background-color: $color-primary;
  border-radius: 50%;

}
.header-hum__btn_mobile{
  margin-top: 26px;
  margin-right: 20px;
  background-color: $color-white;
  border-radius: 50%;
  align-self: flex-end;
  @include mobile{
    margin-top: 37px;
    margin-right: 14px;
  }
}



.header-hum__btn-line{
  position: absolute;
  width: 28px;
  height: 3px;
  border-radius: 100px;
  background-color: $color-primary;

  &:nth-child(1){
    top: calc(50% - 6px);
    left: 50%;
    transform: translate(-50%, -50%) rotate(0);
  }
  &:nth-child(2){
    top: calc(50% + 6px);
    left: 50%;
    transform: translate(-50%, -50%) rotate(0);
  }
  &:nth-child(2){
    top: calc(50% + 6px);
    left: 50%;
    transform: translate(-50%, -50%) rotate(0);
  }

  &.open{

    animation-duration: $transition-normal;
    animation-fill-mode: forwards;
    animation-timing-function: ease;

    &:nth-child(1){
      animation-name: hum-top-open;
    }
    &:nth-child(2){
      animation-name: hum-bottom-open;
    }
  }


}

.header-hum__btn-line_top{
  position: absolute;
  width: 20px;
  height: 1px;
  background-color: #fff;

   &:nth-child(1){
    top: calc(50% - 6px);
    left: 50%;
    transform: translate(-50%, -50%) rotate(0);
  }
  &:nth-child(2){
    top: calc(50% );
    left: 50%;
    transform: translate(-50%, -50%) rotate(0);
  }
  &:nth-child(3){
    top: calc(50% + 6px);
    left: 50%;
    transform: translate(-50%, -50%) rotate(0);
  }
  // &.close{
  //   background-color: $color_white;
  //   animation-duration: $transition-normal;
  //   animation-fill-mode: forwards;
  //   animation-timing-function: ease;

  //   &:nth-child(1){
  //     animation-name: hum-top-close;
  //   }
  //   &:nth-child(2){
  //     animation-name: hum-bottom-close;
  //   }
  // }
}

@keyframes hum-top-open {
  0% {
    top: calc(50% - 6px);
    transform: translate(-50%, -50%) rotate(0);
  }
  50% {
    top: 50%;
    transform: translate(-50%, -50%) rotate(0);
    background-color: $color-primary;
  }
  100% {
    top: 50%;
    transform: translate(-50%, -50%) rotate(45deg);
    background-color: $color-primary;
  }
}

@keyframes hum-bottom-open {
  0% {
    top: calc(50% + 6px);
    transform: translate(-50%, -50%) rotate(0);
  }
  50% {
    top: 50%;
    transform: translate(-50%, -50%) rotate(0);
    // background-color: $color-primary;
  }
  100% {
    top: 50%;
    transform: translate(-50%, -50%) rotate(-45deg);
    // background-color: $color-primary;
  }
}

@keyframes hum-top-close {
  0% {
    top: 50%;
    transform: translate(-50%, -50%) rotate(45deg);
    // background-color: $color-primary;
  }
  50% {
    top: 50%;
    transform: translate(-50%, -50%) rotate(0);
    // background-color: $color-primary;
  }
  100% {
    top: calc(50% - 6px);
    transform: translate(-50%, -50%) rotate(0);
    // background-color: $color-primary;
  }
}

@keyframes hum-bottom-close {
  0% {
    top: 50%;
    transform: translate(-50%, -50%) rotate(-45deg);
    // background-color: $color-primary;
  }
  50% {
    top: 50%;
    transform: translate(-50%, -50%) rotate(0);
    //  background-color: $color-primary;
  }
  100% {
    top: calc(50% + 6px);
    transform: translate(-50%, -50%) rotate(0);
    //  background-color: $color-primary;
  }
}


.hum-bg-enter-active,
.hum-bg-leave-active {
  // transition: opacity 2s ease;
  transition: opacity $transition-normal ease;
}

.hum-bg-enter-from,
.hum-bg-leave-to {
  opacity: 0;
}

.header__hum-bg{
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  right: 0;
  background-color: rgba($color-black, 0.85);
  display: none;
  z-index: 1000;
  @include tablet{
    display: block;

  }
}

@keyframes slide-menu {
  0% {
    transform: translateX(100%);
  }
  100% {
    transform: translateX(0%);
  }
}

@keyframes slide-menu-r {
  0% {
    transform: translateX(0%);
  }
  100% {
    transform: translateX(100%);
  }
}
.header-hum__nav-mobile{
  position: fixed;
  display: flex;
  justify-content: space-between;
  flex-direction: column;
  right: 0;
  top:0;
  bottom: 0;
  width: 400px;
  max-width: 100%;
  background-color: $color-black;
  padding: $spacing-xl;
  padding-right: $spacing-lg;
  // background: $color-white;
  color: $color-white;

  animation-duration: $transition-normal;
  animation-fill-mode: forwards;
  animation-timing-function: ease;
  animation-name: slide-menu-r;

  &.open{
    transform: translateX(0%);
    animation-direction: normal;
    animation-name: slide-menu;
  }

  @include mobile{
    width: 100%;
    padding:$spacing-md;
  }
}
.header-hum__nav-mobile-header{
  display: flex;
  justify-content: space-between;

  flex-direction: column;
  @include mobile{
    gap: 48px;
    margin-bottom: 32px;
  }
}

.header-hav__nam-list{
  display: flex;
  flex-direction: column;
  gap: 32px;
}
.header-nav__link-mobile{
  color: $color-white;
  font-size: 24px;
  font-weight: 500;
  transition: color $transition-fast;
  &:hover{
    color: $color-primary;
    text-decoration: none;
  }
}

.app-header__controls-profile{
  display: none;
  @include mobile{
    display: flex;
    gap: 12px;
  }
}
</style>
