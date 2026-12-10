<script setup lang="ts">
import { computed } from 'vue'
import type { DirectionAboutPageData } from '@shared/types/form/pages/directions.pageData.types.shared'

// Два столбца: слева текст, документы и контакты, справа картинка.
// Каждая из трёх частей необязательна — пустой массив или пустая строка
// просто не рисуются, поэтому один блок закрывает и страницу с документами,
// и страницу без них.
const props = defineProps<{
  data: DirectionAboutPageData
}>()

// Картинка выступает за плашку, поэтому смещение и масштаб задаёт редактор:
// у каждой страницы своя картинка со своими пропорциями. Сид кладёт числа,
// форма — строки, поэтому приводим сами; пустое или нечисловое значение
// оставляет то, что стоит в стилях.
const size = (value: number | string, unit: string) => {
  return value === '' || value == null || Number.isNaN(+value) ? undefined : +value + unit
}

const imageStyle = computed(() => {
  const image = props.data.image
  if (!image) return {}
  return {
    top: size(image.top, 'px'),
    right: size(image.right, 'px'),
    transform: image.scale && !Number.isNaN(+image.scale) ? `scale(${+image.scale / 100})` : undefined,
  }
})
</script>

<template>
<SectionLayout :id="data.id" :without-title="!data.title" title-tag="h2">
  <template #title>{{ data.title }}</template>

  <template #content>
    <div class="direction-about">
      <div class="direction-about__main">
        <div v-if="data.description" class="direction-about__text">
          <QuillText :html="data.description" allowLinks class="direction-about__quill" />
        </div>

        <ul v-if="data.documents.length" class="direction-about__documents">
          <li v-for="(document, index) of data.documents" :key="'document-' + index">
            <!-- BaseLink с пустым href рендерит span: документ, которому ещё не
                 выбрали файл, остаётся видимым, но некликабельным -->
            <BaseLink :href="document.file" blank class="direction-about__document">
              <span class="direction-about__badge">
                <BaseIcon name="note-send" color="white" class="direction-about__badge-icon"/>
              </span>
              {{ document.title }}
            </BaseLink>
          </li>
        </ul>

        <div v-if="data.contacts.length" class="direction-about__contacts">
          <h3 v-if="data.contactsTitle" class="direction-about__contacts-title">
            {{ data.contactsTitle }}
          </h3>
          <div class="direction-about__contacts-list">
            <div v-for="(contact, index) of data.contacts"
              :key="'contact-' + index"
              class="direction-about__contact"
            >
              <span class="direction-about__badge">
                <BaseIcon name="profile" color="white" class="direction-about__badge-icon"/>
              </span>
              <div class="direction-about__contact-body">
                <p v-if="contact.role" class="direction-about__contact-role">{{ contact.role }}</p>
                <p v-if="contact.name" class="direction-about__contact-name">{{ contact.name }}</p>
                <a v-if="contact.phone" :href="'tel:' + contact.phone" class="direction-about__contact-link">
                  {{ contact.phone }}
                </a>
                <a v-if="contact.email" :href="'mailto:' + contact.email" class="direction-about__contact-link">
                  {{ contact.email }}
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div v-if="data.image?.url || data.image?.text" class="direction-about__aside">
        <div class="direction-about__image-wrapper">
          <BaseImg v-if="data.image.url"
            class="direction-about__image"
            :src="data.image.url"
            :alt="data.title"
            :style="imageStyle"
          />
        </div>
        <!-- надпись правится редактором и допускает <br> -->
        <div v-if="data.image.text" class="direction-about__aside-text"
          v-dompurify-html="data.image.text"
        />
      </div>
    </div>
  </template>
</SectionLayout>
</template>

<style lang="scss" scoped>
.direction-about{
  display: flex;
  gap: 24px;
  justify-content: space-between;

  @include tablet{
    flex-direction: column;
  }
}
.direction-about__main{
  width: width_cols(6);
  display: flex;
  flex-direction: column;

  @include laptop{
    width: width_cols(6, 'lg');
  }
  @include tablet{
    width: 100%;
  }
}
.direction-about__text{

  margin-bottom: 48px;

  @include laptop{
    margin-bottom: 32px;
  }

}
.direction-about__quill{
  font-family: $font-text;
  font-size: 20px;
  @include laptop{
    font-size: 14px;
  }
}
.direction-about__documents{
  display: flex;
  flex-direction: column;
  list-style: none;
  padding: 0;
  margin-bottom: 64px;
  gap: 16px;

  @include laptop{
    margin-bottom: 48px;
  }
}
.direction-about__document{
  display: flex;
  align-items: center;
  gap: 12px;
  font-family: $font-text;
  color: $color-blue;
  font-size: 18px;
  line-height: 130%;

  @include laptop{
    font-size: 14px;
  }
}
.direction-about__badge{
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background-color: $color-primary;

  @include laptop{
    width: 40px;
    height: 40px;
  }
}
.direction-about__badge-icon{
  @include laptop{
    width: 20px !important;
    height: 20px !important;
  }
}
.direction-about__contacts{
  display: flex;
  flex-direction: column;
}
.direction-about__contacts-title{
  font-family: $font-title;
  text-transform: uppercase;
  font-size: 32px;
  font-weight: 600;
  line-height: 130%;
  margin-bottom: 24px;

  @include laptop{
    font-size: 26px;
    margin-bottom: 16px;
  }
}

.direction-about__contacts-list{
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.direction-about__contact{
  display: flex;
  align-items: center;
  gap: 12px;
}
.direction-about__contact-body{
  display: flex;
  flex-direction: column;
  font-family: $font-text;
  font-size: 18px;
  line-height: 130%;
  gap: 6px;

  @include laptop{
    font-size: 16px;
  }

  @include tablet{
    font-size: 14px;
  }
}
.direction-about__contact-role{
  font-size: 16px;
  color: $color-gray-500;

  @include laptop{
    font-size: 14px;
  }
  @include tablet{
    font-size: 12px;
  }
}
.direction-about__contact-name{
  font-weight: 600;
}
.direction-about__contact-link{
  color: $color-blue;
  text-decoration: none;
}


.direction-about__aside{
  width: width_cols(4);
  height: width_cols(4);
  background-color: $color-accent-2;
  position: relative;
  padding: 24px;
  overflow: hidden;
  display: flex;
  align-items: flex-end;

  @include laptop{
    width: width_cols(4, 'lg');
    height: width_cols(4, 'lg');
    padding: 16px;
  }

  @include tablet{
    width: 340px;
    height: 340px;
    margin: 0 auto;
  }
}

.direction-about__image-wrapper{
  position: absolute;
  top: 0;
  left: -1000px;
  right: 0;
  bottom: -1000px;
  transform-origin: top right;

  @include laptop{
    transform: scale(0.5);
  }
}
.direction-about__image{
  position: absolute;
  display: block;
  height: 343px;
  width: auto;
  top: -5px;
  right: -210px;
}

.direction-about__aside-text{
  color: $color-white;
  font-family: $font-title;
  font-size: 54px;
  font-weight: 600;
  line-height: 130%;
  text-transform: uppercase;

  @include laptop{
    font-size: 28px;
  }
}
</style>
