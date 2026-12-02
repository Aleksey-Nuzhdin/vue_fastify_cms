<script setup lang="ts" generic="T extends string | number = string">
import { computed } from 'vue'

// Радиокнопка одиночного выбора. Появилась под сайдбар фильтров /schedule:
// направления выбираются по одному, а BaseCheckbox в массивном режиме этого
// не даёт. Кружок рисуется css — готовых иконок, как у чекбокса, нет.
const props = defineProps<{
  modelValue: T
  value: T
  name?: string
  label?: string
  disabled?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: T]
}>()

const isChecked = computed(() => props.modelValue === props.value)
</script>

<template>
  <label class="base-radio" :class="{ 'base-radio--disabled': disabled }">
    <input
      type="radio"
      class="base-radio__input"
      :name
      :value
      :checked="isChecked"
      :disabled
      @change="emit('update:modelValue', value)"
    />
    <span class="base-radio__box" :class="{ 'base-radio__box--checked': isChecked }" />
    <slot>
      <span v-if="label" class="base-radio__label">{{ label }}</span>
    </slot>
  </label>
</template>

<style scoped lang="scss">
.base-radio {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  cursor: pointer;
  user-select: none;
}
.base-radio--disabled {
  cursor: default;
  opacity: 0.6;
}

.base-radio__input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.base-radio__box {
  position: relative;
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  border: 2px solid $color-primary;
  border-radius: 50%;
}

// Заливка кружка — по isChecked, а не по нативному :checked: страницу может
// рендерить две группы радио с одним name (десктопная + мобильная копии
// фильтров), и браузер тогда снимает отметку с видимой копии, когда Vue
// отмечает радио в скрытой. Состояние модели — единственный источник правды.
.base-radio__box--checked::after {
  content: '';
  position: absolute;
  inset: 2px;
  border-radius: 50%;
  background-color: $color-primary;
}

.base-radio__input:focus-visible + .base-radio__box {
  box-shadow: 0 0 0 2px rgba($color-primary, 0.2);
}

.base-radio__label {
  font-size: 16px;
  color: $color-text;
}
</style>
