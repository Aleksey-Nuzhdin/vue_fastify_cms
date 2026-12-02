<script setup lang="ts">
// Поле-галерея для FormGenerator: сетка превью + плитка «+». Нажал на плитку —
// выбрал картинку, она сразу видна в списке; у каждой картинки крестик.
//
// Компонент не ходит в сеть, он только правит массив в v-model. Загрузку делает
// страница по кнопке «Сохранить»: галерея нужна и на создании заявки, где id
// ещё нет и грузить файл некуда, — и потому же переиспользуема в CMS.
//
// Ещё не отправленная картинка лежит как { image: 'blob:...', file: File },
// уже сохранённая — как { image: '/upload/images/applications/...' } без file.
// Наличие file — единственный признак «нового» для useApplicationAttachments,
// так что существующим элементам его не приписываем: иначе файл перезальётся,
// а старый путь не попадёт в список «оставить» и пропадёт с сервера.
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { GalleryItem } from '@shared/types/form'

interface Props {
  id?: string
  type?: string
  label?: string
  placeholder?: string
  disabled?: boolean
  required?: boolean
  readonly?: boolean
  errorText?: string
  modelValue?: GalleryItem[]
  max?: number
  // Порядок картинок редактируется стрелками. Включать только там, где он
  // доедет до сервера: у userImages ручки «задать порядок» нет
  sortable?: boolean
  // Сколько плиток в строке на самом широком экране. Отдаём числом в класс, а
  // не в инлайновый стиль: ступени вниз по брейкпоинтам живут в SCSS обычными
  // медиазапросами, и скрипту про них знать не нужно
  lineLength?: number
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: () => [],
})

const emit = defineEmits<{
  'update:modelValue': [value: GalleryItem[]]
}>()

// Раздача /upload/images ресайзит по ?width=&height=, но только если размер
// запрошен: без него прилетит оригинал, а это десятки мегабайт на десять
// обложек. Двух ступеней хватает — BaseImg берёт первый подошедший <source>,
// и «десктопная» (max-width) перекрывает все, что ниже
const PREVIEW_SIZE_MAP = {
  ultra: { width: 300, height: 300 },
  desktop: { width: 300, height: 300 },
}

const inputRef = ref<HTMLInputElement | null>(null)

// Плитки квадратные, но высоту нельзя выводить из ширины средствами CSS: и
// aspect-ratio, и 100cqw, и padding-top: 100% теряются, когда предок меряет
// свою внутреннюю высоту — ширина там ещё неизвестна, выведенный размер
// считается нулём. Chrome такой замер кэширует, и наружу уходит высота на
// плитку меньше реальной: блок с кнопками налезает на форму.
//
// Поэтому сторону квадрата берём из фактической ширины первой колонки и
// отдаём в CSS обычными пикселями — такую высоту предок меряет правильно.
// Заодно не приходится дублировать в JS число колонок и зазор: и то, и другое
// уже посчитано гридом
const listRef = ref<HTMLElement | null>(null)
const tileSize = ref('')

const measureTile = () => {
  if (!listRef.value) return
  const columnWidth = parseFloat(getComputedStyle(listRef.value).gridTemplateColumns)
  if (Number.isFinite(columnWidth)) tileSize.value = `${columnWidth}px`
}

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  if (!listRef.value) return
  // Первый вызов приходит сразу при observe — до отрисовки, без скачка
  resizeObserver = new ResizeObserver(measureTile)
  resizeObserver.observe(listRef.value)
})

onUnmounted(() => resizeObserver?.disconnect())

const isLocked = computed(() => !!props.disabled || !!props.readonly)
const isLimitReached = computed(() => !!props.max && props.modelValue.length >= props.max)

const hintText = computed(() => {
  if (isLimitReached.value) return null
  return props.placeholder || null
})

const isBlob = (image: string) => image.startsWith('blob:')

// blob'ы, созданные этим полем. Чужие ссылки не трогаем — их отпустит тот, кто
// создал; свои отпустить обязаны, иначе выбранные и отменённые файлы висят в
// памяти вкладки до перезагрузки
const ownBlobUrls = new Set<string>()

const releaseBlobUrls = (kept: Set<string>) => {
  ownBlobUrls.forEach((url) => {
    if (kept.has(url)) return
    URL.revokeObjectURL(url)
    ownBlobUrls.delete(url)
  })
}

// Отпускаем всё, чего в модели больше нет. Сюда попадает и удаление крестиком,
// и подмена blob'ов серверными путями: после сохранения страница перечитывает
// заявку, и превью старого массива остаются ничьими
watch(
  () => props.modelValue.map(item => item.image),
  images => releaseBlobUrls(new Set(images)),
)

onUnmounted(() => releaseBlobUrls(new Set()))

const openFileDialog = () => {
  if (isLocked.value || isLimitReached.value) return
  inputRef.value?.click()
}

const selectFiles = (event: Event) => {
  const target = event.target as HTMLInputElement
  const files = Array.from(target.files ?? []).filter(file => file.type.startsWith('image/'))
  // Инпут держит выбранное: без сброса повторный выбор того же файла не даст change
  target.value = ''

  if (isLocked.value || !files.length) return

  // Лимит режем здесь, а не только разметкой: в диалоге можно выбрать больше,
  // чем осталось мест
  const free = props.max ? props.max - props.modelValue.length : files.length
  if (free <= 0) return

  const added: GalleryItem[] = files.slice(0, free).map((file) => {
    const image = URL.createObjectURL(file)
    ownBlobUrls.add(image)
    return { image, file }
  })

  emit('update:modelValue', [...props.modelValue, ...added])
}

const removeItem = (index: number) => {
  if (isLocked.value) return
  emit('update:modelValue', props.modelValue.filter((_, i) => i !== index))
}

// Перестановка одной функцией — поверх неё потом ляжет drag-and-drop,
// не переписывая саму работу с моделью
const moveItem = (index: number, offset: number) => {
  if (isLocked.value || !props.sortable) return
  const target = index + offset
  if (target < 0 || target >= props.modelValue.length) return

  const next = [...props.modelValue]
  next.splice(target, 0, ...next.splice(index, 1))
  emit('update:modelValue', next)
}

// Одна плитка переставляться не с чем
const isSortable = computed(() => !!props.sortable && !isLocked.value && props.modelValue.length > 1)
</script>

<template>
  <div class="base-gallery">
    <label v-if="label" class="base-gallery__label">
      {{ label }}
      <span v-if="required" class="base-gallery__required">*</span>
    </label>
    <div
      class="base-gallery__list"
      :class="lineLength && `base-gallery__list--${lineLength}`"
      ref="listRef"
      :style="{ '--gallery-tile': tileSize }"
    >
      <div class="base-gallery__item" v-for="(item, index) in modelValue" :key="item.image">
        <!-- blob показываем голым <img>: ресайза у него нет, а sizeMap собрал бы
             srcset с ?width= — по такой ссылке превью не откроется -->
        <img v-if="isBlob(item.image)"
          class="base-gallery__item-img"
          :src="item.image"
          :alt="label"
        />
        <BaseImg v-else
          class="base-gallery__item-img"
          :src="item.image"
          :alt="label"
          :size-map="PREVIEW_SIZE_MAP"
        />
        <!-- Место под кнопку родителя (например «перекинуть в витрину»):
             позицию задаёт галерея, содержимое — тот, кто её поставил -->
        <div v-if="$slots.item" class="base-gallery__slot">
          <slot name="item" :item="item" :index="index" />
        </div>
        <button v-if="!isLocked"
          type="button"
          class="base-gallery__remove"
          :title="$t('gallery.remove')"
          :aria-label="$t('gallery.remove')"
          @click="removeItem(index)"
        >
          <BaseIcon color="white" name="close" size="24"/>
        </button>
        <!-- Ссылка без ?width= — раздача отдаёт оригинал, а не превью плитки.
             Доступна и в readonly: скачать бывает нужно именно при просмотре.
             У blob'а не показываем — это файл, который только что выбрали с диска -->
        <a v-if="!isBlob(item.image)"
          class="base-gallery__download"
          :href="item.image"
          download
          :title="$t('gallery.download')"
          :aria-label="$t('gallery.download')"
        >
          <BaseIcon color="white" name="download" size="20"/>
        </a>
        <!-- У крайних плиток кнопку не гасим, а убираем: погашенная поверх
             фотографии читается хуже, чем её отсутствие -->
        <template v-if="isSortable">
          <button v-if="index > 0"
            type="button"
            class="base-gallery__move base-gallery__move--back"
            :title="$t('gallery.moveBack')"
            :aria-label="$t('gallery.moveBack')"
            @click="moveItem(index, -1)"
          >
            <BaseIcon color="white" name="arrow-left" size="24"/>
          </button>
          <button v-if="index < modelValue.length - 1"
            type="button"
            class="base-gallery__move base-gallery__move--forward"
            :title="$t('gallery.moveForward')"
            :aria-label="$t('gallery.moveForward')"
            @click="moveItem(index, 1)"
          >
            <BaseIcon color="white" name="arrow-right" size="24"/>
          </button>
        </template>
      </div>
      <button v-if="!isLocked && !isLimitReached"
        type="button"
        class="base-gallery__item base-gallery__item--add"
        :disabled="isLimitReached"
        :title="$t('gallery.add')"
        :aria-label="$t('gallery.add')"
        @click="openFileDialog"
      >
        <div class="base-gallery__item-add--icon">
          <BaseIcon color="white" name="plus" size="50px"/>
        </div>
      </button>
    </div>
    <input
      :id="id"
      ref="inputRef"
      class="base-gallery__field"
      type="file"
      accept="image/*"
      multiple
      tabindex="-1"
      :disabled="isLocked"
      @change="selectFiles"
    />
    <div v-if="max || hintText" class="base-gallery__footer">
      <span class="base-gallery__hint">
        {{ isLimitReached ? $t('gallery.limitReached', { max }) : hintText }}
      </span>
      <!-- <span v-if="max" class="base-gallery__counter">{{ modelValue.length }}/{{ max }}</span> -->
      <span v-if="max" class="base-gallery__counter">{{ $t('gallery.max') }} {{ max }}</span>
    </div>
    <span v-if="errorText" class="base-gallery__error">{{ errorText }}</span>
  </div>
</template>

<style scoped lang="scss">
.base-gallery {
  display: flex;
  flex-direction: column;
}
.base-gallery__label {
  font-weight: 500;
  font-size: 14px;
  line-height: 1;
  margin-bottom: 6px;
}
.base-gallery__required {
  color: $color-error;
}
.base-gallery__error {
  font-size: 0.75rem;
  color: $color-error;
}

// Число колонок живёт только здесь — measureTile берёт ширину колонки уже
// посчитанной гридом, так что менять раскладку можно не трогая скрипт.
// Этот блок — раскладка по умолчанию, когда lineLength не передали
.base-gallery__list{
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
  align-items: start;

  @include tablet{
    grid-template-columns: repeat(3, 1fr);
  }
  @include mobile-only{
    grid-template-columns: repeat(2, 1fr);
  }
}
.base-gallery__list--7{
  grid-template-columns: repeat(7, 1fr);

  @include tablet{
    grid-template-columns: repeat(5, 1fr);
  }
  @include mobile-only{
    grid-template-columns: repeat(2, 1fr);
  }
}

// Раскладки под lineLength: класс base-gallery__list--N со своей лестницей
// вниз по брейкпоинтам. Писать их нужно ниже блока выше — специфичность
// у одного класса та же, так что решает порядок в файле

.base-gallery__item{
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  border: 1px solid $color-body-line-gray;
  // --gallery-tile ставит скрипт по фактической ширине колонки. Пока замера
  // нет (первый кадр, отключённый JS), height невалидна и работает запасной
  // aspect-ratio — плитка всё равно квадратная
  aspect-ratio: 1;
  height: var(--gallery-tile);
}
.base-gallery__item--add{
  @include flex-center;
  cursor: pointer;

  &:disabled{
    cursor: default;
    opacity: 0.4;
  }
}

.base-gallery__item-add--icon{
  @include flex-center;
  border-radius: 50%;
  background-color: $color-accent;
  padding: 5px;
}


.base-gallery__item-img{
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.base-gallery__remove{
  position: absolute;
  top: $spacing-xs;
  right: $spacing-xs;
  @include flex-center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  cursor: pointer;
  background-color: rgba($color-black, 0.5);
  transition: background-color $transition-fast;

  &:hover{
    background-color: $color-error;
  }
}
.base-gallery__download{
  position: absolute;
  bottom: $spacing-xs;
  right: $spacing-xs;
  @include flex-center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: rgba($color-black, 0.5);
  transition: background-color $transition-fast;

  &:hover{
    background-color: $color-accent;
  }
}

// Зеркально крестику. Размеры кнопки задаёт родитель — галерея отвечает
// только за то, где на плитке эта кнопка стоит
.base-gallery__slot{
  position: absolute;
  top: $spacing-xs;
  left: $spacing-xs;
  z-index: 1;
}

.base-gallery__move{
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  @include flex-center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  cursor: pointer;
  background-color: rgba($color-black, 0.5);
  transition: background-color $transition-fast;

  &:hover{
    background-color: $color-accent;
  }
}
.base-gallery__move--back{
  left: $spacing-xs;
}
.base-gallery__move--forward{
  right: $spacing-xs;
}


// Инпут нужен только как источник диалога выбора — прячем, но оставляем в DOM
.base-gallery__field{
  width: 0;
  height: 0;
  opacity: 0;
  z-index: -1000;
}


.base-gallery__footer{
  display: flex;
  justify-content: space-between;
  gap: $spacing-sm;
  margin-top: $spacing-xs;
  font-size: 14px;
  color: $color-text-secondary;
}
</style>
