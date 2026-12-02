<script setup lang="ts">
import { computed, useId } from 'vue'
import type { IconColor, IconName } from './BaseIcon.vue'

// Базовый аккордеон: шапка (всегда видна) + контент (раскрывается).
//
// Чем управляется раскрытие — решает проп `trigger`:
//   'head' (по умолчанию) — клик только по шапке,
//   'full'                — клик по всему аккордеону, включая контент,
//   'none'                — свой клик отключён совсем: состоянием управляют
//                           снаружи через v-model:open, слот-пропсы или ref.
//
// «Наружу торчащая» функция переключения доступна тремя способами:
//   1. v-model:open — состояние живёт в родителе;
//   2. слот-пропсы { isOpen, toggle, open, close } в #head и в контенте;
//   3. defineExpose — через ref на компонент, из любого места страницы.
//
// <BaseAccordion title="Вопрос">Ответ</BaseAccordion>
//
// <BaseAccordion trigger="full">…</BaseAccordion>
//
// <BaseAccordion ref="acc" trigger="none" :arrow="false">…</BaseAccordion>
// <BaseButton @click="acc?.toggle()">Развернуть</BaseButton>

export type AccordionTrigger = 'head' | 'full' | 'none'

/** Пропсы, которые аккордеон отдаёт в слоты — ими же он управляется снаружи */
export interface AccordionControl {
  isOpen: boolean
  toggle: () => void
  open: () => void
  close: () => void
}

const props = withDefaults(defineProps<{
  /** Тег корня: article для карточки в списке, div по умолчанию */
  tag?: string
  /** Текст шапки, если слот #head не задан */
  title?: string
  /** Что считается кликом по аккордеону */
  trigger?: AccordionTrigger
  /** Раскрывать нечего: клики игнорируются, стрелка не рисуется */
  disabled?: boolean
  /** Стрелка-кнопка справа в шапке */
  arrow?: boolean
  icon?: IconName
  iconSize?: number | string
  iconColor?: IconColor | string
  /** Подпись кнопки-стрелки для скринридера */
  ariaLabel?: string
  /** Свой id контента для aria-controls; по умолчанию генерируется */
  domId?: string
}>(), {
  tag: 'div',
  trigger: 'head',
  arrow: true,
  icon: 'arrow-up',
  iconSize: 20,
})

const emit = defineEmits<{
  /** Состояние сменилось изнутри или снаружи; v-model:open шлёт свой update:open */
  toggle: [value: boolean]
}>()

defineSlots<{
  head?(props: AccordionControl): unknown
  arrow?(props: AccordionControl): unknown
  default?(props: AccordionControl): unknown
}>()

// v-model:open не обязателен — без него аккордеон живёт сам по себе,
// с ним группа снаружи может держать открытым только один элемент
const isOpen = defineModel<boolean>('open', { default: false })

const uid = useId()
const contentId = computed(() => props.domId ?? `base-accordion-${uid}`)

const setOpen = (value: boolean) => {
  if (props.disabled || isOpen.value === value) return
  isOpen.value = value
  emit('toggle', value)
}

// toggle намеренно не смотрит на trigger: при trigger="none" это и есть
// единственный способ раскрыть аккордеон — снаружи
const toggle = () => setOpen(!isOpen.value)
const open = () => setOpen(true)
const close = () => setOpen(false)

const control = computed<AccordionControl>(() => ({
  isOpen: isOpen.value,
  toggle,
  open,
  close,
}))

// Клик внутри компонента вообще что-то делает?
const isClickable = computed(() => !props.disabled && props.trigger !== 'none')
const isRootClickable = computed(() => isClickable.value && props.trigger === 'full')
const isHeadClickable = computed(() => isClickable.value && props.trigger === 'head')
// При trigger="none" стрелка остаётся индикатором состояния, но не кнопкой
const isArrowButton = computed(() => isClickable.value)
// Клавиатурный путь обычно даёт кнопка-стрелка; без неё шапка сама становится кнопкой
const isHeadFocusable = computed(() => isClickable.value && !props.arrow)

const onRootClick = () => {
  if (isRootClickable.value) toggle()
}
const onHeadClick = () => {
  if (isHeadClickable.value) toggle()
}
const onArrowClick = () => {
  if (isArrowButton.value) toggle()
}
const onHeadKeydown = (event: KeyboardEvent) => {
  if (!isHeadFocusable.value) return
  if (event.key !== 'Enter' && event.key !== ' ') return
  event.preventDefault()
  toggle()
}

defineExpose({ toggle, open, close, isOpen })
</script>

<template>
<component :is="tag" class="base-accordion"
  :class="{
    'base-accordion--open': isOpen,
    'base-accordion--disabled': disabled,
    'base-accordion--clickable-root': isRootClickable,
    'base-accordion--clickable-head': isHeadClickable,
  }"
  @click="onRootClick"
>
  <div class="base-accordion__head"
    :role="isHeadFocusable ? 'button' : undefined"
    :tabindex="isHeadFocusable ? 0 : undefined"
    :aria-expanded="isHeadFocusable ? isOpen : undefined"
    :aria-controls="isHeadFocusable ? contentId : undefined"
    @click="onHeadClick"
    @keydown="onHeadKeydown"
  >
    <div class="base-accordion__head-body">
      <slot name="head" v-bind="control">
        <span class="base-accordion__title">{{ title }}</span>
      </slot>
    </div>

    <component v-if="arrow && !disabled"
      :is="isArrowButton ? 'button' : 'span'"
      class="base-accordion__arrow"
      :type="isArrowButton ? 'button' : undefined"
      :aria-expanded="isArrowButton ? isOpen : undefined"
      :aria-controls="isArrowButton ? contentId : undefined"
      :aria-label="isArrowButton ? (ariaLabel ?? $t('common.expand')) : undefined"
      @click.stop="onArrowClick"
    >
      <slot name="arrow" v-bind="control">
        <BaseIcon :name="icon" :size="iconSize" :color="iconColor"
          class="base-accordion__arrow-icon"
        />
      </slot>
    </component>
  </div>

  <!-- контент остаётся в DOM ради анимации, inert убирает его из таб-порядка -->
  <div class="base-accordion__content-wrapper"
    :id="contentId"
    role="region"
    :inert="!isOpen"
  >
    <div class="base-accordion__content">
      <div class="base-accordion__content-body">
        <slot v-bind="control" />
      </div>
    </div>
  </div>
</component>
</template>

<style lang="scss" scoped>
// Базовый компонент намеренно без «шкурки»: рамки, фон и отступы задаёт место
// использования. Здесь только раскладка, курсор и анимация раскрытия.
//
// Настройки — через CSS-переменные: их можно задать из scoped-стиля места
// использования (.my-accordion{ --accordion-head-align: flex-start }). Тут они
// только читаются, поэтому конфликта специфичности со своим стилем не будет:
//   --accordion-gap             зазор между шапкой и стрелкой
//   --accordion-head-align      выравнивание стрелки по шапке
//   --accordion-content-offset  отступ контента от шапки
//   --accordion-arrow-color / --accordion-arrow-color-hover
.base-accordion--clickable-root{
  cursor: pointer;
}
.base-accordion--disabled .base-accordion__head{
  cursor: default;
}

.base-accordion__head{
  display: flex;
  align-items: var(--accordion-head-align, center);
  justify-content: space-between;
  gap: var(--accordion-gap, #{$spacing-md});
}
.base-accordion--clickable-head .base-accordion__head{
  cursor: pointer;
}
.base-accordion__head-body{
  flex: 1;
  min-width: 0;
}
.base-accordion__title{
  font-family: $font-text;
  font-size: $fz-text-sm;
  font-weight: 500;
  line-height: 140%;
  color: inherit;
}

.base-accordion__arrow{
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  background: none;
  color: var(--accordion-arrow-color, inherit);
  transition: color $transition-normal;
}
button.base-accordion__arrow{
  cursor: pointer;

  &:hover{
    color: var(--accordion-arrow-color-hover, #{$color-accent});
  }
}
// закрыт — стрелка вниз, открыт — вверх
.base-accordion__arrow-icon{
  transform: rotate(180deg);
  transition: transform $transition-normal;
}
.base-accordion--open .base-accordion__arrow-icon{
  transform: rotate(0deg);
}

// плавное раскрытие без фиксированной высоты: 0fr → 1fr
.base-accordion__content-wrapper{
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows $transition-normal ease;
}
.base-accordion--open .base-accordion__content-wrapper{
  grid-template-rows: 1fr;
}
.base-accordion__content{
  overflow: hidden;
}
// отступ живёт на внутреннем блоке: на самом __content он бы не схлопывался
// вместе со строкой грида и контент дёргался бы при закрытии

</style>
