<script setup lang="ts">
import { computed } from 'vue';
type Props = {
  theme?: 'default' | 'primary' , // | 'accent' | 'transparent'
  id:string
  withoutTitle?:boolean
  titleTag?:'h1' | 'h2' // h1 — когда секция открывает отдельную страницу, а не идёт в списке секций
  isOverHeight?:boolean
}
const props = withDefaults(defineProps<Props>(), {
  theme: 'default',
  withoutTitle:false,
  titleTag:'h2',
  isOverHeight:false
})

const themeClass = computed(() => `section-layout--theme-${props.theme}`)


</script>
<template>
<section class="section-layout__wrapper"
  :id
  :class="themeClass"
>
  <slot name="background">
    <div class="section-layout__bacground"
      :class="{'section-layout__bacground--over-height':isOverHeight}"
    >
      <slot name="background-content"></slot>
    </div>
  </slot>
  <div class="container">
    <div class="section-layout__container ">
      <div class="section-layout__header" v-if="!withoutTitle">
        <slot name="header">
          <div class="section-layout__title-wrapper">
            <component :is="titleTag" class="section-layout__title">
              <slot name="title">{{ $t('common.sectionTitle') }}</slot>
            </component>
            <!-- <span class="section-layout__title-icon"/> -->
          </div>

          <div class="section-layout__header-content">
            <slot name="header-content"></slot>
          </div>
        </slot>
      </div>
      <div class="section-layout__content">
        <slot name="content"></slot>
      </div>
    </div>
  </div>
</section>
</template>
<style lang="scss" scoped>
.section-layout__wrapper{
  position: relative;
  margin-bottom:148px;

  @include desktop{
    margin-bottom: 120px;
  }
  @include laptop{
    margin-bottom: 100px;
  }
  @include mobile{
    margin-bottom: 80px;
  }
}
.section-layout__bacground{
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  right: 0;
  display: none;
  z-index: -1;
}

// .section-layout__container{

// }
.section-layout__header{
  display: flex;
  justify-content: space-between;
  margin-bottom: $spacing-xl;
  @include laptop{
    margin-bottom: 32px;
  }
  @include tablet{
    flex-wrap: wrap;
    margin-bottom: 24px;
  }
}
.section-layout__title{
  font-family: $font-title;
  text-transform: uppercase;
  min-width: 0;

  font-size: 54px;
  line-height: 1;
  font-weight: 600;
  letter-spacing: 0.04em;

  @include laptop{
    font-size: 38px;
  }
  @include mobile{
    font-size: 32px;
  }

  &>*{
    font-family: $font-title;
  }
}
.section-layout__title-icon{
  display: block;
  flex-shrink: 0;
  width: 30px;
  height: 6px;
  mask-image: url('/icons/3dots.svg');
  background-color: $color-accent;
}

.section-layout--theme-primary{
  padding: 112px 0;
  border-radius: $spacing-xxl;
  overflow: hidden;

  // Брендированный градиент+паттерн КС в ядро не переносится (ревью Q3):
  // тема остаётся, фон — сплошной цвет primary из палитры VFC
  .section-layout__bacground{
    display: block;
    background-color: $color-primary;
  }
  .section-layout__title{
    color:$color-white;
  }
  .section-layout__title-icon{
    background-color: $color-white;
  }

  @include laptop{

    border-radius: 48px;
  }
  @include tablet{

    border-radius: 32px;
  }
  @include mobile{
    border-radius: 24px;
  }
}

// .section-layout--theme-accent{
//   padding: $spacing-xxl 0;

//   .section-layout__bacground{
//     display: block;
//     background-color: $color-accent;
//   }
//   .section-layout__title{
//     color:$color-white;
//   }
//   .section-layout__title-icon{
//     background-color: $color-white;
//   }
// }

// .section-layout--theme-transparent{
//   .section-layout__bacground{
//     display: block;
//     background-color: transparent;
//   }

// }

.section-layout__title-wrapper{
  display: flex;
  align-items: center;
  gap: $spacing-md;
}
</style>
