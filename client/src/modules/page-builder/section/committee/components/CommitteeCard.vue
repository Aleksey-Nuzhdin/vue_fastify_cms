<script setup lang="ts">
import { computed } from 'vue'

// Карточка персоны блока block-committee. Персона описана прямо в данных
// секции, а не живёт в коллекции, поэтому у карточки нет id и страницы
// персоны — только имя, фото и, при желании, своя ссылка и описание,
// которое всплывает поверх фото при наведении.
const { guest } = defineProps<{
  guest: {
    name: string
    photo: string
    description?: string
    link?: string
  }
}>()

// своя ссылка важнее всего
const href = computed(() => guest.link || '')

</script>

<template>
  <article class="committee-card">
    <div class="committee-card__photo">
      <BaseImg class="committee-card__img"
        :src="guest.photo"
        :alt="guest.name"
        placeholder-src="/images/placeholder/placeholder_person.svg"
        loading="lazy"
        :size-map="{
          ultra: { width:405, height:405 },
          laptop:{ width:310, height:310 },
          mobile:{ width:375, height:375 },
        }"
      />
      <!-- оверлей растянут на фото: на тач-устройствах ховера нет,
           но прозрачная ссылка остаётся кликабельной -->
      <HoverBgCard v-if="href || guest.description" :href :description="guest.description">
        {{ $t('home.more') }}
      </HoverBgCard>
    </div>

    <div class="committee-card__body">
      <h3 class="committee-card__name">{{ guest.name }}</h3>
    </div>
  </article>
</template>

<style lang="scss" scoped>
.committee-card{
  display: flex;
  flex-direction: column;
  height: 100%;
}
.committee-card__photo{
  position: relative;
  overflow: hidden;
  aspect-ratio: 1 / 1;
  flex-shrink: 0;
  background-color: $color-body-line-gray;
}
.committee-card__img{
  display: block;
  width: 100%;
  height: 100%;

  :deep(.base-img__img){
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}
.committee-card__body{
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  background-color: $color-gray-100;

  @include laptop{
    gap: 6px;
    padding: 16px;
  }
}
.committee-card__name{
  font-family: $font-title;
  font-size: 28px;
  font-weight: 600;
  line-height: 130%;
  text-transform: capitalize;

  @include laptop{
    font-size: 20px;
  }
}
</style>
