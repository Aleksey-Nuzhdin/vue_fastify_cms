<script setup lang="ts">
import { ref } from 'vue'
import Slider from '@/shared/components/Slider.vue';
import type { DirectionPersonListPageData } from '@shared/types/form/pages/directions.pageData.types.shared'
import PersonCard from './components/PersonCard.vue';

// Список персон лежит прямо в данных секции и правится формой блока
// в админке конструктора; вне этого блока этим данным нигде нет потребителя.
defineProps<{
  data: DirectionPersonListPageData
}>()

const slider = ref<{ goNext: () => void; goPrev: () => void; currentPosition: number, count:number } | null>(null)

</script>

<template>
<SectionLayout :id="data.id" :without-title="!data.title" title-tag="h2">
  <template #title>{{ data.title }}</template>
  <template #header-content>
    <div class="direction-perosn-list__control-buttons" v-if="slider && slider.count > 1">
      <BaseButton icon="arrow-left"  color="primary" size="md"
        variant="outline"
        @click.capture.stop="slider.goPrev" :disabled="slider.currentPosition === 0"
      />
      <BaseButton icon="arrow-right" color="primary" size="md"
        variant="outline"
        @click.capture.stop="slider.goNext" :disabled="slider.currentPosition === slider.count - 1"
      />
    </div>
  </template>
  <template #content>

    <p v-if="!data?.members?.length" class="direction-perosn-list__message">
      {{ $t('common.emptyList') }}
    </p>

    <div v-else class="direction-perosn-list">
      <Slider :list="data.members" no-buttons ref="slider" no-dots>
        <template #listItem="{ item }">
          <PersonCard :person="item" class="direction-perosn-list__item"/>
        </template>

      </Slider>

      <div class="direction-perosn-list__control-buttons_moblie" v-if="slider && slider.count > 1">
        <BaseButton icon="arrow-left"  color="primary" size="md"
          variant="outline"
          @click.capture.stop="slider.goPrev" :disabled="slider.currentPosition === 0"
        />
        <BaseButton icon="arrow-right" color="primary" size="md"
          variant="outline"
          @click.capture.stop="slider.goNext" :disabled="slider.currentPosition === slider.count - 1"
        />
      </div>
    </div>
  </template>
</SectionLayout>
</template>

<style lang="scss" scoped>
.direction-perosn-list__control-buttons{
  display: flex;
  gap: 24px;

  @include mobile{
    display: none;
  }
}
.direction-perosn-list__item{
  width: 320px;

  @include laptop{
    width: 309px;
  }
  @include tablet{
    width: 332px;
  }
  @include mobile{
    width: 340;
  }
}

.direction-perosn-list{
  position: relative;
}
.direction-perosn-list__control-buttons_moblie{
  display: none;
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  transform: translateY(-50%);
  justify-content: space-between;
  padding: 0 12px;
  height: 0;


  @include mobile{
    display: flex;
  }
}

</style>
