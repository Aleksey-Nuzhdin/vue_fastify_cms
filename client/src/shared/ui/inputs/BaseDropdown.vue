<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'

// Дропдаун-фильтр: подпись со стрелкой + выпадающий список.
// В отличие от BaseSelect это не поле формы, а управляющий элемент секции —
// без рамки, подписи и placeholder-опции.
//
// <BaseDropdown v-model="day" :options="days" :placeholder="'Все гости'" />

export interface DropdownOption {
  value: string
  title: string
}

const props = withDefaults(defineProps<{
  options?: DropdownOption[]
  // подпись пустого значения: она же первый пункт списка («Все гости»)
  placeholder?: string
  align?: 'left' | 'right'
}>(), {
  options: () => [],
  placeholder: '',
  align: 'right',
})

const model = defineModel<string>({ default: '' })

const root = ref<HTMLElement | null>(null)
const isOpen = ref(false)

// Пустое значение — полноправный пункт списка, а не заглушка сверху
const allOptions = computed<DropdownOption[]>(() =>
  props.placeholder ? [{ value: '', title: props.placeholder }, ...props.options] : props.options,
)

const currentTitle = computed(() =>
  allOptions.value.find(option => option.value === model.value)?.title ?? props.placeholder,
)

const select = (value: string) => {
  model.value = value
  isOpen.value = false
}

// Список абсолютный и фокуса не держит — закрываем кликом мимо и по Esc.
// Клик по самому дропдауну сюда тоже долетает, поэтому проверяем контейнер.
const onDocumentClick = (event: MouseEvent) => {
  if (!root.value?.contains(event.target as Node)) isOpen.value = false
}
const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') isOpen.value = false
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
<div class="base-dropdown" ref="root">
  <button type="button" class="base-dropdown__trigger"
    :aria-expanded="isOpen"
    @click="isOpen = !isOpen"
  >
    <span class="base-dropdown__current">{{ currentTitle }}</span>
    <BaseIcon name="arrow-up" :size="16"
      class="base-dropdown__icon"
      :class="{ 'base-dropdown__icon--open': isOpen }"
    />
  </button>

  <Transition name="base-dropdown">
    <ul v-if="isOpen" class="base-dropdown__list"
      :class="`base-dropdown__list--${align}`"
    >
      <li v-for="option of allOptions" :key="'dropdown-' + option.value">
        <button type="button" class="base-dropdown__option"
          :class="{ 'base-dropdown__option--active': option.value === model }"
          @click="select(option.value)"
        >{{ option.title }}</button>
      </li>
    </ul>
  </Transition>
</div>
</template>

<style lang="scss" scoped>
.base-dropdown{
  position: relative;
  flex-shrink: 0;
}
.base-dropdown__trigger{
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  padding: 0;
  background: none;
  border: none;
  cursor: pointer;

  font-family: $font-title;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.2;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: $color-primary;

  @include mobile{
    font-size: 13px;
  }
}
.base-dropdown__icon{
  transition: transform $transition-normal;
}
.base-dropdown__icon--open{
  transform: rotate(180deg);
}
.base-dropdown__list{
  position: absolute;
  top: calc(100% + #{$spacing-sm});
  z-index: 5;

  min-width: 100%;
  width: max-content;
  padding: $spacing-sm 0;
  background-color: $color-white;
  border: 1px solid $color-body-line-gray;
  box-shadow: $shadow-md;
}
.base-dropdown__list--right{ right: 0; }
.base-dropdown__list--left{ left: 0; }

.base-dropdown__option{
  display: block;
  width: 100%;
  padding: $spacing-xs $spacing-md;
  background: none;
  border: none;
  cursor: pointer;

  font-family: $font-text;
  font-size: 14px;
  line-height: 1.3;
  text-align: left;
  white-space: nowrap;
  color: $color-black;
  transition: color $transition-fast;

  &:hover{
    color: $color-primary;
  }
}
.base-dropdown__option--active{
  color: $color-primary;
  font-weight: 500;
}

.base-dropdown-enter-active,
.base-dropdown-leave-active{
  transition: opacity $transition-fast, transform $transition-fast;
}
.base-dropdown-enter-from,
.base-dropdown-leave-to{
  opacity: 0;
  transform: translateY(-6px);
}
</style>
