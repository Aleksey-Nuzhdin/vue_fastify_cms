<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useGetBreakpointVariables } from '@/shared/composables/useGetBreakpointVariables'
const {breakpointsMap, sizeNameList} = useGetBreakpointVariables()


type NameBreakpoints = (typeof sizeNameList)[number]

type SizeItem = {
  width?:number
  height?:number
}

const props = defineProps<{
  src:string
  alt?:string
  loading?:'lazy'| 'eager'
  placeholderSrc?:string
  sizeMap?:Partial<Record<NameBreakpoints,SizeItem>>
}>()

const isError = ref(false)

const onError = () => {
  isError.value = true
}

// reset error state when the source changes
watch(() => props.src, () => {
  isError.value = false
})

//example
// size-map={
//   ultra:{width:1000, height:1000},
//   desktop:{width:800, height:800},
//   laptop:{width:500, height:500},
//   tablet:{width:500, height:500},
//   mobile:{width:200, height:200},
//   mobileOnly:{width:200, height:200},
// }
// Ключи можно пропускать: полосу каждого размера ограничивает брейкпоинт
// следующего переданного ключа, поэтому окно всегда получает размер
// ближайшего переданного брейкпоинта снизу (ниже всех — самый маленький
// из переданных). Самый широкий ключ — дефолт для всего, что выше,
// так что провалиться в исходную картинку из <img src> невозможно.

// VK CDN (*.userapi.com/s/v1/...): the image is not resized on request — `as` lists
// the pre-made copies, `cs=WxH` picks the smallest copy with width >= W (height is ignored).
// `quality` and `as` are signed by the hash in the path, so only `cs` may be changed.
const parseVkImgUrl = (src:string):{ url:URL, presets:{w:number, h:number}[] } | null => {
  let url:URL
  try {
    url = new URL(src)
  } catch {
    return null
  }
  const isVkUrl =
    url.hostname.endsWith('vkuserphoto.com') ||
    url.hostname.endsWith('vkuserphoto.ru') ||
    url.hostname.endsWith('userapi.com') ||
    url.hostname.endsWith('userapi.ru')

  if(!isVkUrl || !url.pathname.startsWith('/s/v1/')) return null

  const presets = (url.searchParams.get('as') || '')
    .split(',')
    .map(item => {
      const [w = 0, h = 0] = item.split('x').map(Number)
      return { w, h }
    })
    .filter(({ w, h }) => w > 0 && h > 0)
    .sort((a, b) => a.w - b.w)
  if(!presets.length) return null

  return { url, presets }
}

// the smallest copy covering the frame in both dimensions, otherwise the largest one
const getVkImgSrc = (vkImg:NonNullable<ReturnType<typeof parseVkImgUrl>>, width?:number, height?:number):string => {
  const { url, presets } = vkImg
  const preset = presets.find(({ w, h }) => w >= (width || 0) && h >= (height || 0))
    || presets[presets.length - 1]
  if(preset) url.searchParams.set('cs', `${preset.w}x0`)
  return url.toString()
}

const getStrSizeValue = (sizeItem:SizeItem):string => {
  const { width, height } = sizeItem
  const vkImg = parseVkImgUrl(props.src)
  const parts: string[] = []
  for(let i = 1; i <= 2; i++){
    if(vkImg){
      parts.push(`${getVkImgSrc(vkImg, width && width * i, height && height * i)} ${i}x`)
      continue
    }

    const widthQuery = width ? `width=${width * i}` : ''
    const heightQuery = height ? `height=${height * i}` : ''
    const res = [widthQuery, heightQuery].filter(Boolean).join('&')
    const separator = props.src.includes('?') ? '&' : '?'
    parts.push(`${props.src}${separator}${res} ${i}x`)
  }
  const result = parts.join(', ')

  return result
}

// <picture> берёт первый <source>, чей media подходит под окно, поэтому
// источники выстроены от узких полос к широким: верхняя граница каждого —
// брейкпоинт следующего переданного размера, а самому широкому media не
// нужна, он дефолт. Раньше max-width шли по убыванию в порядке «от широких
// к узким» — мелкие источники были недостижимы, а дыры между брейкпоинтами
// уводили браузер в исходный <img src>.
const imgSources = computed(() => {
  const map = props.sizeMap
  if(!map || !props.src || isError.value) return []

  // sizeNameList идёт от широких к узким — разворачиваем
  const passed = [...sizeNameList]
    .reverse()
    .map(name => ({ name, size: map[name] }))
    .filter((item): item is {name:NameBreakpoints, size:SizeItem} => Boolean(item.size))

  return passed.map(({name, size}, index) => {
    const next = passed[index + 1]
    return {
      name,
      srcset: getStrSizeValue(size),
      // верхняя граница полосы — брейкпоинт следующего переданного размера;
      // у последнего границы нет, он покрывает всё, что выше
      media: next ? `(max-width: ${breakpointsMap[next.name]}px)` : undefined,
    }
  })
})

</script>
<template>
<picture>
  <!-- без src нечего ресайзить: srcset из одного "?width=…" запросил бы саму страницу -->
  <source
    v-for="source in imgSources"
    :key="source.name"
    :srcset="source.srcset"
    :media="source.media"
  />
  <img class="base-img__img"
    :src="isError && placeholderSrc ? placeholderSrc : src"
    :alt
    :loading="loading || 'lazy'"
    @error="onError"
  >
</picture>

</template>
<style lang="scss" scoped>
.base-img__img{
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
