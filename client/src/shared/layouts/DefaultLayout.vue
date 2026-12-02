<script setup lang="ts">
import AppHeader from '@/shared/components/Layout_Items/AppHeader.vue'
import AppFooter from '@/shared/components/Layout_Items/AppFooter.vue'
import { ref, onMounted, onUnmounted } from 'vue'
import scssVariables from '@/shared/styles/export.module.scss'

const props = defineProps({
  noFooter: Boolean
})

const scrollToTop = () => {
  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  })
}

const isShowScrollButton = ref(false)

// Шапка прячется, как только страница прокручена; вернуть её можно наведением мыши (см. CSS).
// На tablet и ниже наведения нет, поэтому там шапка возвращается ещё и при прокрутке вверх.
const HEADER_HIDE_OFFSET = 100
const SCROLL_DELTA = 5
const isHeaderHidden = ref(false)
let lastScrollY = 0
// тот же брейкпоинт, что у @include tablet
const tabletQuery = window.matchMedia(`(max-width: ${scssVariables.breakpointLg})`)

// Касание (touch/перо) спрятанной шапки показывает её и закрепляет: прокрутка её не прячет,
// пока не коснутся экрана вне шапки.
const headerWrapper = ref<HTMLElement | null>(null)
let isHeaderPinned = false
// касание, которое только достало шапку, не должно нажимать ссылку под пальцем
let suppressHeaderClick = false

const onHeaderPointerDown = (e: PointerEvent) => {
  suppressHeaderClick = false
  if (e.pointerType === 'mouse') return
  suppressHeaderClick = isHeaderHidden.value
  isHeaderHidden.value = false
  isHeaderPinned = true
}

const onHeaderClickCapture = (e: MouseEvent) => {
  if (!suppressHeaderClick) return
  suppressHeaderClick = false
  e.preventDefault()
  e.stopPropagation()
}

const onDocumentPointerDown = (e: PointerEvent) => {
  if (isHeaderPinned && !headerWrapper.value?.contains(e.target as Node)) {
    isHeaderPinned = false
  }
}

const onScroll = () => {
  const y = window.scrollY
  isShowScrollButton.value = y > 100

  if (isHeaderPinned) {
    // пока закреплена — только запоминаем позицию, чтобы после открепления не было скачка
  } else if (y <= HEADER_HIDE_OFFSET) {
    isHeaderHidden.value = false
  } else if (!tabletQuery.matches) {
    isHeaderHidden.value = true
  } else if (Math.abs(y - lastScrollY) >= SCROLL_DELTA) {
    isHeaderHidden.value = y > lastScrollY
  } else {
    return
  }
  lastScrollY = y
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('pointerdown', onDocumentPointerDown, true)
})
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  document.removeEventListener('pointerdown', onDocumentPointerDown, true)
})

</script>
<template>
  <div class="default-layout" :class="{ 'default-layout_no-footer': noFooter }">
    <div class="default-layout__wrapper-header"
      ref="headerWrapper"
      :class="{ _hidden: isHeaderHidden }"
      @pointerdown="onHeaderPointerDown"
      @click.capture="onHeaderClickCapture"
    >
      <div class="container">
        <AppHeader class="default-layout__header" />
      </div>
    </div>
    <main class="default-layout__main">
      <slot/>
      <div class="default-layout__buttons-bottom">
        <div class="default-layout__buttons-bottom-wrapper">
          <div class="default-layout__buttons-bottom-left">
            <Transition name="scroll-btn">
              <BaseButton v-if="isShowScrollButton"
                class="default-layout__button-scroll-up"
                color="primary" @click="scrollToTop"
              >
                <BaseIcon name="arrow-long-up" class="default-layout__icon-scroll-up"/>
              </BaseButton>
            </Transition>
          </div>
          <div class="container default-layout__buttons-bottom-container"/>
          <div class="default-layout__buttons-bottom-right"></div>
        </div>
      </div>
    </main>
    <AppFooter v-if="!noFooter"/>
  </div>
</template>

<style scoped lang="scss">
.default-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;


}
.default-layout__wrapper-header {
  // position: sticky;
  position: fixed;
  // не 100vw: vw включает ширину скроллбара и даёт горизонтальный скролл в Chrome
  left: 0;
  right: 0;
  --header-top: 24px;   // отступ шапки от верха окна
  --header-peek: 12px;  // сколько шапки выглядывает, когда она спрятана
  top: var(--header-top);
  z-index: 100;
  transition: transform $transition-normal ease;

  // Невидимые зоны наведения (hover на псевдоэлементе = hover на обёртке), активны только
  // у спрятанной шапки, чтобы в обычном состоянии не перекрывать клики по контенту:
  // ::before — промежуток над шапкой, держит выехавшую шапку;
  // ::after — полоса под шапкой: у спрятанной шапки она у верхнего края окна и ловит курсор.
  &::before,
  &::after{
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    pointer-events: none;
  }
  &::before{
    bottom: 100%;
    height: var(--header-top);
  }
  &::after{
    top: 100%;
    height: 20px;
  }

  &._hidden{
    &::before,
    &::after{
      pointer-events: auto;
    }
    &:not(:hover):not(:focus-within){
      transform: translateY(calc(-100% - var(--header-top) + var(--header-peek)));
    }
  }

  @include mobile{
    --header-top: 16px;
  }
}

.default-layout__main {
  position: relative;
  z-index: 1;
  flex: 1;
  display: flex;
  flex-direction: column;

  &>*{
    &:first-child{
      padding-top: $spacing-xxl * 3 + 16px;
    }
    &:nth-last-child(2)::after{
      content: '';
      display: block;
      padding-bottom: 148px;
    }
  }

  @include laptop{
    &>*{
      &:first-child{
        padding-top: 168px;
      }
      &:nth-last-child(2)::after{
        padding-bottom: 112px;
      }
    }
  }
  @include tablet{
    &>*{
      &:first-child{
        padding-top: 144px;
      }
      &:nth-last-child(2)::after{
        padding-bottom: 100px;
      }
    }
  }
  @include mobile{
    &>*{
      &:first-child{
        padding-top: 112px;
      }
    }
  }

  // без футера большой отступ снизу не нужен; селектор специфичнее брейкпоинтов выше
  .default-layout_no-footer &>:nth-last-child(2)::after{
    padding-bottom: 32px;
  }
}


.default-layout__buttons-bottom{
  position: sticky;
  width: 100%;
  z-index: 1;
  bottom: 0;
}
.default-layout__buttons-bottom-wrapper{
  width: 100dvw;
  display: flex;
  justify-content: center;
  padding: 0 16px;
  @include mobile{
    padding: 0 10px;
  }

}
.default-layout__buttons-bottom-container{
  margin: 0;
  min-width: unset;
  flex: 1 1 auto;

  // min-width: unset !important;
  min-width: unset;
  // @include mobile{
  //   min-width: unset !important;
  // }
}
.default-layout__buttons-bottom-left, .default-layout__buttons-bottom-right{
  flex-shrink: 0;
  width: 84px;
  @include laptop{
    width: 74px;
  };
}

// .default-layout__buttons-bottom-left{
// }
.default-layout__button-scroll-up{
  position: absolute;
  bottom: 40px;
  padding: 0;
  width: 64px;
  height: 64px;

  @include laptop{
    width: 48px;
    height: 48px;
  }
}

.default-layout__icon-scroll-up{
  width: 32px !important;
  height: 32px !important;

  @include laptop{
    width: 24px !important;
    height: 24px !important;
  }
}

.scroll-btn-enter-active,
.scroll-btn-leave-active {
  transition: opacity .3s, transform .3s;
}
.scroll-btn-enter-from,
.scroll-btn-leave-to {
  opacity: 0;
  transform: translateY(100px);
}
.scroll-btn-enter-to,
.scroll-btn-leave-from {
  opacity: 1;
  transform: translateY(0);
}
</style>
