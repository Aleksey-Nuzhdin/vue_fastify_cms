<script setup lang="ts">
import { computed } from 'vue'
import type { PersonListMember } from '@shared/types/form/pages/directions.pageData.types.shared'

const { person } = defineProps<{
  person: PersonListMember
}>()

const fullName = computed(() => `${person.name.first} ${person.name.last}`)
</script>

<template>
<div class="direction-person-card">
  <div class="direction-person-card__image">
    <BaseImg :src="person.image" :alt="fullName" />
    <HoverBgCard>
      <template #content>
        <div class="direction-person-card__description">
          {{ person.description }}
        </div>
      </template>
    </HoverBgCard>
  </div>
  <div class="direction-person-card__name">
    <p>
      {{ person.name.last }}
    </p>
    <p>
      {{ person.name.first }}
    </p>
    <p>
      {{ person.name.middle }}
    </p>
  </div>

</div>
</template>

<style lang="scss" scoped>
.direction-person-card{
  width: 100%;
}
.direction-person-card__image{
  position: relative;
  aspect-ratio: 1/1;
}
.direction-person-card__description{
  display: flex;
  width: 272px;
  padding: 16px;
  align-items: center;
  gap: 10px;
  background-color: $color-white;
}
.direction-person-card__name{
  background-color: $color-gray-100;
  padding: 24px;
  font-family: $font-text;
  font-size: 24px;
  font-weight: 600;
  line-height: 130%;
  text-transform: capitalize;
}
</style>
