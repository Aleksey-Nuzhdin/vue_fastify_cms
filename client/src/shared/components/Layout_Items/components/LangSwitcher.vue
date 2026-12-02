<script setup lang="ts">
import { ref } from 'vue'
import { onClickOutside } from '@vueuse/core'
import { useLocale } from '@/shared/composables/useLocale'
import { SUPPORTED_LANGS, type Lang } from '@shared/types/form'

/**
 * LangSwitcher — выпадающий список выбора языка.
 * Триггер: текущий язык + стрелка (BaseIcon 'arrow-down'), которая переворачивается при открытии.
 */
const { lang, setLang } = useLocale()

const isOpen = ref(false)
const rootRef = ref<HTMLElement | null>(null)

onClickOutside(rootRef, () => {
  isOpen.value = false
})

function select(newLang: Lang) {
  setLang(newLang)
  isOpen.value = false
}
</script>

<template>
  <div class="lang-switcher" ref="rootRef" @keydown.esc="isOpen = false">
    <button
      type="button"
      class="lang-switcher__btn"
      aria-haspopup="listbox"
      :aria-expanded="isOpen"
      @click="isOpen = !isOpen"
    >
      <span class="lang-switcher__value">{{ lang }}</span>
      <BaseIcon
        class="lang-switcher__chevron"
        :class="{ open: isOpen }"
        name="arrow-down"
        color="primary"
      />
    </button>

    <ul class="lang-switcher__list" :class="{ open: isOpen }" role="listbox">
      <li v-for="item in SUPPORTED_LANGS" :key="item">
        <button
          type="button"
          class="lang-switcher__option"
          :class="{ active: item === lang }"
          role="option"
          :aria-selected="item === lang"
          @click="select(item)"
        >
          {{ item }}
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped lang="scss">
.lang-switcher {
  position: relative;
}

.lang-switcher__btn {
  display: flex;
  align-items: center;
  gap:6px;
}

.lang-switcher__value,
.lang-switcher__option {
  color: $color-primary;
  font-family: $font-title;
  font-size: $fz-text-md;
  font-weight: 600;
  line-height: 110%;
  letter-spacing: 0.36px;
  text-transform: uppercase;

  @include laptop{
    font-size: 14px;
  }
}

.lang-switcher__chevron {
  transition: transform $transition-normal;
  &.open {
    transform: rotate(180deg);
  }
  @include laptop {
    width: 18px !important;
    height: 18px  !important;
  }
}

.lang-switcher__list {
  position: absolute;
  top: calc(100% + #{$spacing-sm});
  left: 0;
  z-index: 10;
  min-width: 100%;
  width: max-content;

  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
  padding: $spacing-sm $spacing-md;

  background-color: $color-white;
  border-radius: $radius-sm;
  filter: drop-shadow(0 4px 4px rgba(24, 39, 75, 0.08))
    drop-shadow(0 2px 4px rgba(24, 39, 75, 0.12));

  transform: scaleY(0);
  transform-origin: top;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: transform $transition-normal, opacity $transition-normal, visibility $transition-normal;

  &.open {
    transform: scaleY(1);
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
  }
}

.lang-switcher__option {
  color: $color-black;
  transition: color $transition-fast;

  &:hover,
  &.active {
    color: $color-primary;
  }
}
</style>
