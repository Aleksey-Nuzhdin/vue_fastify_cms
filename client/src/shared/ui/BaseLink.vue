<script setup lang="ts">
import { computed, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'

// Универсальная ссылка: сама определяет по href, что это, и рендерит нужный тег.
//   "#home-program"        → <a> + плавная прокрутка к секции
//   "/about#team"          → переход роутером + прокрутка к секции после перехода
//   "/register"            → <RouterLink>
//   "https://site.ru"      → <a target="_blank">
//   "mailto:", "tel:"      → <a>
// example
// <BaseLink href="#about"><BaseButton>О фестивале</BaseButton></BaseLink>

type Props = {
  href?: string
  blank?: boolean // принудительно открыть в новой вкладке (для внешних включено само)
  offset?: number // доп. отступ сверху при прокрутке к якорю
}

const props = withDefaults(defineProps<Props>(), {
  href: '',
  offset: 30,
})

const router = useRouter()
const route = useRoute()

const HEADER_SELECTOR = '.default-layout__header'
// контент страниц грузится асинхронно — после перехода секции может ещё не быть в DOM
const SCROLL_RETRY_LIMIT = 20
const SCROLL_RETRY_DELAY = 100

const EXTERNAL_RE = /^(https?:)?\/\/|^(mailto|tel|ftp):/i

type ParsedLink =
  | { kind: 'empty'; href: string }
  | { kind: 'external'; href: string }
  | { kind: 'route'; href: string }
  | { kind: 'anchor'; href: string; path: string; hash: string }

const link = computed<ParsedLink>(() => {
  const href = props.href.trim()

  if (!href) return { kind: 'empty', href }
  if (EXTERNAL_RE.test(href)) return { kind: 'external', href }

  // нет '#' — обычная страница ('/register')
  const hashIndex = href.indexOf('#')
  if (hashIndex === -1) return { kind: 'route', href }

  // есть '#' — режем на страницу и якорь:
  //   '#team'       → path: '',       hash: '#team'  (секция на текущей странице)
  //   '/about#team' → path: '/about', hash: '#team'  (секция на другой странице)
  return {
    kind: 'anchor',
    href,
    path: href.slice(0, hashIndex),
    hash: href.slice(hashIndex),
  }
})

const tag = computed(() => {
  if (link.value.kind === 'empty') return 'span'
  if (link.value.kind === 'route' && !props.blank) return 'RouterLink'
  return 'a'
})

const linkAttrs = computed(() => {
  const { kind, href } = link.value

  if (kind === 'empty') return {}
  if (kind === 'external' || props.blank) {
    return { href, target: '_blank', rel: 'noopener noreferrer' }
  }
  if (kind === 'route') return { to: href }

  // якорь: href оставляем настоящий, чтобы работал ctrl+click и был виден адрес
  return { href }
})

function scrollToSection(hash: string): boolean {
  const el = document.getElementById(hash.slice(1))
  if (!el) return false

  const header = document.querySelector(HEADER_SELECTOR) as HTMLElement | null
  const top = el.getBoundingClientRect().top + window.scrollY - (header?.offsetHeight ?? 0) - props.offset
  window.scrollTo({ top, behavior: 'smooth' })
  return true
}

async function scrollToSectionWhenReady(hash: string) {
  for (let i = 0; i < SCROLL_RETRY_LIMIT; i++) {
    if (scrollToSection(hash)) return
    await new Promise((resolve) => setTimeout(resolve, SCROLL_RETRY_DELAY))
  }
  console.warn(`[BaseLink] секция "${hash}" не найдена`)
}

async function onClick(event: MouseEvent) {
  if (link.value.kind !== 'anchor' || props.blank) return
  // не мешаем открытию в новой вкладке / средней кнопке
  if (event.defaultPrevented || event.button !== 0) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

  const { path, hash } = link.value

  event.preventDefault()

  // якорь на другой странице ('/about#team') — сначала переход, потом прокрутка
  if (path && path !== route.path) {
    await router.push({ path, hash })
    await nextTick()
    await scrollToSectionWhenReady(hash)
    return
  }

  // секции нет на текущей странице — просто ничего не делаем
  if (!scrollToSection(hash)) console.warn(`[BaseLink] секция "${hash}" не найдена`)
}
</script>

<template>
  <component :is="tag" class="base-link" v-bind="linkAttrs" @click="onClick">
    <slot />
  </component>
</template>

<style lang="scss" scoped>
.base-link {
  color: inherit;
  text-decoration: none;
  cursor: pointer;
}
</style>
