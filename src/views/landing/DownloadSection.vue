<script setup lang="ts">
import type { AppPlatform } from '@variables/site'
import { appLabelsByStatus, siteConfig } from '@variables/site'

const { t, locale } = useI18n()

const PLATFORM_ICON: Record<AppPlatform, string> = {
  ios: 'tabler-brand-apple',
  mac: 'tabler-device-laptop',
  android: 'tabler-brand-android',
}

/** 출시 상태는 siteConfig.apps 한 곳에서 읽는다. 여기서 따로 정하지 말 것. */
const platforms = (Object.keys(siteConfig.apps) as AppPlatform[]).map(key => ({
  key,
  icon: PLATFORM_ICON[key],
  label: siteConfig.apps[key].label,
  ready: siteConfig.apps[key].status === 'available',
}))

/** 'iPhone·Mac' 처럼 이름을 잇는다. 영어는 'iPhone and Mac'. */
const joinLabels = (labels: string[]) => locale.value === 'en'
  ? new Intl.ListFormat('en', { type: 'conjunction' }).format(labels)
  : labels.join(locale.value === 'ja' ? '・' : '·')

/** 안내 문장도 같은 값으로 만든다. 준비 중인 앱이 없으면 뒷문장을 뺀다. */
const lead = computed(() => {
  const available = appLabelsByStatus('available')
  const preparing = appLabelsByStatus('preparing')

  return [
    available.length ? t('landing.downloadLeadAvailable', { apps: joinLabels(available) }) : '',
    preparing.length ? t('landing.downloadLeadPreparing', { apps: joinLabels(preparing) }) : '',
  ].filter(Boolean).join(' ')
})
</script>

<template>
  <!-- 홈의 앱 안내. 자세한 내용(설치 방법·확인값)은 /download 에서 본다. -->
  <section
    id="download"
    class="download-section"
  >
    <VContainer>
      <div class="text-center">
        <VChip
          label
          color="primary"
          size="small"
          class="mb-4"
        >
          Download
        </VChip>

        <h2 class="d-flex align-center text-h4 mb-1 flex-wrap justify-center">
          <div class="position-relative me-2">
            <div class="section-title">
              {{ $t('landing.downloadHeadingA') }}
            </div>
          </div>
          {{ $t('landing.downloadHeadingB') }}
        </h2>

        <p class="text-body-1 mb-6">
          {{ lead }}
        </p>

        <div class="d-flex flex-wrap justify-center gap-3 mb-8">
          <VChip
            v-for="item in platforms"
            :key="item.key"
            :color="item.ready ? 'success' : undefined"
            :prepend-icon="item.icon"
            variant="tonal"
          >
            {{ item.label }} · {{ $t(item.ready ? 'download.available' : 'download.preparing') }}
          </VChip>
        </div>

        <VBtn
          to="/download"
          prepend-icon="tabler-download"
        >
          {{ $t('landing.downloadCta') }}
        </VBtn>
      </div>
    </VContainer>
  </section>
</template>

<style lang="scss" scoped>
.download-section {
  background-color: rgb(var(--v-theme-background));
  padding-block: 1rem 5rem;
}

/* Vuexy 랜딩의 섹션 제목 강조(밑줄 브러시)를 동일하게 쓴다 */
.section-title::after {
  position: absolute;
  background: url("../../assets/images/front-pages/icons/section-title-icon.png") no-repeat left bottom;
  background-size: contain;
  block-size: 100%;
  content: "";
  inline-size: 120%;
  inset-block-end: 0;
  inset-inline-start: -12%;
}

.section-title {
  font-size: 24px;
  font-weight: 800;
  line-height: 36px;
}
</style>
