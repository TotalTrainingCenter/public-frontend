<script setup lang="ts">
import { serviceSteps } from '@variables/features'
import { siteConfig } from '@variables/site'
import { useSignUpUrl } from '@/composables/useSignUpUrl'
import { pageModified, useSeo } from '@/composables/useSeo'

// 가입 경로(?from=채널)를 받아 둔 방문자면 가입 화면 주소에도 붙인다.
const signUpUrl = useSignUpUrl()

const { t, locale } = useI18n()

const { activityGroups } = useLocalizedContent()

/**
 * 1단계(주제 선택) 문장에 끼울 값. 주제 수와 예시는 실제 활동 목록에서 가져온다.
 * 예시 여섯 개를 문장에 박아 두면 주제가 30개인데 6개뿐인 것처럼 읽힌다.
 */
const stepParams = computed(() => ({
  groups: activityGroups.value.length,
  examples: activityGroups.value.slice(0, 6).map(group => group.category).join(locale.value === 'ja' ? '、' : ', '),
}))

definePage({ meta: { layout: 'public' } })

useSeo({
  title: t('page.featuresTitle'),
  description: t('page.featuresSeoDesc'),
  jsonLd: {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    'name': t('page.featuresFlowName'),
    'inLanguage': 'ko-KR',
    'dateModified': pageModified('/features'),
    'step': serviceSteps.map((step, index) => ({
      '@type': 'HowToStep',
      'position': index + 1,
      'name': t(step.titleKey),
      'text': t(step.summaryKey, stepParams.value),
      'url': `${siteConfig.url}/features#${step.anchor}`,
    })),
  },
})
</script>

<template>
  <PageHeader
    eyebrow="Features"
    :title="$t('page.featuresTitle')"
    :lead="$t('page.featuresLead')"
  />

  <VContainer class="pb-16">
    <div
      class="mx-auto"
      style="max-inline-size: 46rem;"
    >
      <section
        v-for="(step, index) in serviceSteps"
        :id="step.anchor"
        :key="step.anchor"
        class="mb-10"
      >
        <div class="d-flex align-center gap-x-3 mb-3">
          <VAvatar
            color="primary"
            size="36"
          >
            {{ index + 1 }}
          </VAvatar>

          <h2 class="text-h5 mb-0">
            {{ $t(step.titleKey) }}
          </h2>
        </div>

        <p class="text-body-1 mb-0">
          {{ $t(step.bodyKey, stepParams) }}
        </p>
      </section>

      <VAlert
        type="info"
        variant="tonal"
        class="mb-8"
      >
        {{ $t('page.featuresGuidePre') }}
        <RouterLink to="/guide">
          {{ $t('nav.guide') }}
        </RouterLink>
        {{ $t('page.featuresGuidePost') }}
      </VAlert>

      <div class="text-center">
        <VBtn
          :href="signUpUrl"
          size="large"
        >
          {{ $t('cta.signUp') }}
        </VBtn>
      </div>

      <PageUpdated />
    </div>
  </VContainer>
</template>
