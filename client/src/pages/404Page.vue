<script setup lang="ts">
</script>

<template>
  <SectionLayout id="not-found" withoutTitle theme="primary" class="not-found__section">
    <template #content>
      <div class="not-found__container">
        <p class="not-found__code" aria-hidden="true">404</p>
        <h1 class="not-found__title">{{ $t('notFound.title') }}</h1>
        <p class="not-found__text">{{ $t('notFound.text') }}</p>
        <RouterLink to="/" class="not-found__link">
          <BaseButton color="primary" border-color="transparent" class="not-found__button">
            {{ $t('common.home') }}
          </BaseButton>
        </RouterLink>
      </div>
    </template>
  </SectionLayout>
</template>

<style lang="scss" scoped>
// фон и паттерн — как у баннера главной (SectionLayout theme="primary"), но на весь экран
.not-found__section{
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 100dvh;
  margin: 0;
  padding: 48px 0;
  border-radius: 0;
  // фон SectionLayout лежит на z-index: -1 — держим его внутри секции
  isolation: isolate;

  @include laptop{
    border-radius: 0;
  }
  @include tablet{
    border-radius: 0;
  }
  @include mobile{
    padding: 32px 0;
    border-radius: 0;
  }
}

.not-found__container{
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  color: $color-white;
}

.not-found__code{
  font-family: $font-title;
  font-weight: 400;
  // цифры масштабируются от ширины, но не вылезают за высоту экрана
  font-size: min(36vw, 64dvh);
  line-height: 0.8;
  letter-spacing: -0.02em;
  color: rgba($color-white, 0.3);
  user-select: none;
  margin-bottom: 48px;

  @include laptop{
    margin-bottom: 32px;
  }
  @include mobile{
    font-size: 44vw;
    margin-bottom: 24px;
  }
}

.not-found__title{
  font-family: $font-title;
  font-size: 54px;
  line-height: 1;
  font-weight: 500;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  margin-bottom: 20px;

  @include laptop{
    font-size: 38px;
    margin-bottom: 16px;
  }
  @include mobile{
    font-size: 26px;
  }
}

.not-found__text{
  max-width: 500px;
  font-size: 18px;
  line-height: 1.4;
  margin-bottom: 52px;

  @include laptop{
    font-size: 16px;
    margin-bottom: 40px;
  }
  @include mobile{
    font-size: 14px;
    margin-bottom: 32px;
  }
}

.not-found__link{
  @include mobile{
    width: 100%;
    max-width: 400px;
  }
}

.not-found__button{
  justify-content: center;
  min-width: 260px;

  @include mobile{
    width: 100%;
    min-width: 0;
  }
}
</style>
