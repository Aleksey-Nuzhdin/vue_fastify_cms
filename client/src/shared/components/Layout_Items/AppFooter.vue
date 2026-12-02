<script setup lang="ts">
import { usePageData } from '@/shared/composables/content/usePageData'
import type { Footer } from '@shared/types/form/pages'
import { computed } from 'vue'

const { pageData } = usePageData<Footer.PageData>('footer')

// Три колонки ссылок рисуются одинаково — в шаблоне один цикл вместо трёх копий.
// filter(Boolean): в базе может лежать документ старой формы (nav+contacts) —
// до перессева рисуем только то, что есть, а не падаем на undefined
const columns = computed<Footer.FooterLinkColumn[]>(() => {
  const data = pageData.value?.data
  return data ? [data.nav, data.festival, data.info].filter(Boolean) : []
})

// Якорь скроллит по странице, остальное — обычная навигация роутером;
// с галочкой «в новой вкладке» ссылка в любом случае уходит в <a target="_blank">
const isAnchor = (url: string) => url.startsWith('#')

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

</script>

<template>
  <footer class="footer">
    <div class="footer__container container">
      <div class="footer__content">
        <div class="footer__logo-wrapper">
          <RouterLink to="/" class="footer__logo"  :alt="$t('common.logoAlt')"/>
        </div>
        <div class="footer__nav-container">
          <div class="footer__nav" v-for="(column, i) in columns" :key="i">
            <div class="footer__block-title">{{ column.title }}</div>
            <div v-for="link in column.links" :key="link.url">
              <a v-if="link.blank" class="footer__nav-link"
                :href="link.url"
                target="_blank"
                rel="noopener noreferrer"
              >{{ link.title }}</a>
              <a v-else-if="isAnchor(link.url)" class="footer__nav-link"
                :href="link.url"
                @click="scrollToSection"
              >{{ link.title }}</a>
              <RouterLink v-else class="footer__nav-link" :to="link.url">{{ link.title }}</RouterLink>
            </div>
          </div>
        </div>
        <div class="footer__social">
          <a class="footer__social-link" v-for="s in pageData?.data.social"
            :key="s.icon"
            :href="s.url"
            :target="s.blank ? '_blank' : undefined"
            :rel="s.blank ? 'noopener noreferrer' : undefined"
          >
            <BaseButton color="primary" :icon="s.icon" icon-size="24" variant="filled" size="md"
              class="footer__social-icon-btn"
            />
          </a>
        </div>
      </div>
      <div class="hr"/>
      <div class="footer_bottom">
        <div class="footer-bottom__dev">
          <span>{{ $t('footer.developedBy') }}</span>
          <div class="dot"/>
          <span>{{ $t('footer.org') }}</span>
        </div>
        <div class="footer-bottom__year">{{ new Date().getFullYear() }}</div>
      </div>
    </div>
  </footer>
</template>
<!-- <BaseButton color="primary" :icon="link.icon" icon-size="24" variant="outline" size="md"/> -->

<style scoped lang="scss">
.footer {
  border-top: 1px solid $color-border;
  padding: $spacing-xxl 0;
  background-color: $color-black;
  color:$color-white;
}
.footer__container {
  display: flex;
  flex-direction: column;
  gap: 48px;
  font-size: 16px;

  @include laptop{
    gap: 32px;
  }

  @include tablet{
    gap: 24px;
  }

}
.footer__content{
  display: flex;
  justify-content: space-between;
  gap: 24px;

  @include tablet{
    width: 100%;
    flex-direction: row;
    flex-wrap: wrap;
  }
}
.footer__logo-wrapper{
  @include tablet{
    order:-2;
    max-width: calc(50% - 24px);
  }
  @include mobile{
    max-width: calc(50% - 6px);
  }
}
.footer__logo {
  display: block;
  mask-image: url('/images/logo_with_text.svg');
  mask-size: contain;
  mask-repeat: no-repeat;
  background-color: $color-white;
  height: 88px;
  width: 184px;
  @include desktop{
    width: 128px;
    height: 48px;
  }
}
.footer__nav-container{
  display: flex;
  gap: 24px;
  justify-content: space-around;
  flex-grow: 1;
  @include tablet{
    padding-top: 24px;
    border-top: 1px solid $color-white;
    flex:1 0 100%;
    justify-content: space-between;
  }
  @include mobile{
    flex-wrap: wrap;
  }
}

.footer__nav{
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.footer__block-title{
  color: $color-text-gray;
  font-size: 18px;
  font-weight: 500;
  line-height: 110%;
  text-transform: uppercase;

  @include laptop{
    font-size: 14px;
  }
}

.footer__nav-link{
  font-size: 16px;
  padding-bottom: 4px;
  transition: color $transition-fast;

  &:hover{
    color: $color-accent;
  }
  @include laptop{
    font-size: 12px;
  }
}

.footer__social{
  display: flex;
  gap: 16px;

  @include tablet{
    order:-1;
    max-width: calc(50% - 24px);
  }
  @include mobile{
    max-width: calc(50% - 6px);
  }
}
.footer__social-link{
  flex-shrink: 0;
}
.footer__social-icon-btn, .footer__social-link{
  height: 48px;
  width: 48px;
  @include laptop{
    height: 40px;
    width: 40px;
  }

}

.footer_bottom{
  display: flex;
  justify-content: space-between;
}
.footer-bottom__dev{
  display: flex;
  gap: 8px;
  align-items: center;
  &>.dot{
    margin-top: 3px;
    background-color: $color-primary;
  }

  @include laptop{
    font-size: 12px;
  }
}
.footer-bottom__year{
  @include laptop{
    font-size: 12px;
  }
}
</style>
