<script setup lang="ts">
import { ref } from 'vue'

import type { CommitteeMember, CommitteePageData } from '@shared/types/form/pages/home.pageData.types.shared'
import Slider from '@/shared/components/Slider.vue'
import CommitteeCard from './committee/components/CommitteeCard.vue'

defineProps<{
  data: CommitteePageData
}>()

const slider = ref<{ goNext: () => void; goPrev: () => void; currentPosition: number, count: number } | null>(null)

// Персона блока — запись из данных секции, а не из коллекции: id нет,
// ссылка — только своя. Описание всплывает поверх фото при наведении.
// Поля участника, которые редактор не заполнил, в данных блока отсутствуют
// совсем, а не приходят пустой строкой — отсюда ?. и || ''.
const toCard = (member: CommitteeMember) => ({
  name: [member.name?.last, member.name?.first, member.name?.middle].filter(Boolean).join(' '),
  photo: member.image || '',
  description: member.description || '',
  link: member.link || '',
})
</script>

<template>
<SectionLayout :id="data.id" :without-title="!data.title" theme="primary">
  <template #title>{{ data.title }}</template>
  <template #content>
    <p v-if="!data.members?.length" class="block-committee__message">
      {{ $t('common.emptyList') }}
    </p>

    <div v-else class="block-committee">
      <Slider :list="data.members" ref="slider" no-buttons no-dots>
        <template #listItem="{ item }">
          <CommitteeCard :guest="toCard(item)" class="block-committee__item"/>
        </template>
      </Slider>

      <!-- Кнопки по бокам линии карточек, по центру фото -->
      <div class="block-committee__control-buttons" v-if="slider && slider.count > 1">
        <div class="block-committee__button_prev_wrapper">
          <BaseButton icon="arrow-long-right" color="primary" variant="outline"
            class="block-committee__button "
            @click.capture.stop="slider.goPrev" :disabled="slider.currentPosition === 0"
          />
        </div>
        <BaseButton icon="arrow-long-right" color="primary" variant="outline"
          class="block-committee__button block-committee__button_next"
          @click.capture.stop="slider.goNext" :disabled="slider.currentPosition === slider.count - 1"
        />
      </div>
    </div>
  </template>
</SectionLayout>
</template>

<style lang="scss" scoped>
.block-committee__button_prev_wrapper{
  transform: rotate(180deg) translateX(50%);
}
.block-committee{
  position: relative;
}
.block-committee__item{
  width: width_cols(3);

  @include laptop{
    width: width_cols(4, 'lg');
  }

  @include tablet{
          // (cotainer - padding - gap) / cols
    width: calc( (100dvw - 30px - (16px*2))/3 );
    min-width: 240px;
  }
}
.block-committee__control-buttons{
  position: absolute;
  top: calc(50% - 22px);
  left: 0;
  right: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  // слой во всю ширину не должен перекрывать ховер карточек
  pointer-events: none;

  @include tablet{
    display: none;
  }
}
.block-committee__button{
  pointer-events: auto;
  width: 60px;
  height: 60px;
  // центр кнопки — на краю линии карточек
  &_prev{ transform: translateX(-50%); }
  &_next{ transform: translateX(50%); }

  @include desktop{
    width: 40px;
    height: 40px;
  }
  // у узкого контейнера полей нет — кнопки заходят внутрь линии
  @include tablet{
    &_prev{ transform: translateX($spacing-sm); }
    &_next{ transform: translateX(-$spacing-sm); }
  }
}
.block-committee__message{
  color: $color-white;
}
</style>
