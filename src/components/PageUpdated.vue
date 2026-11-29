<script setup lang="ts">
import { pageModified } from '@/composables/useSeo'

/**
 * 본문 끝의 갱신일 표시. 값은 사이트맵 lastmod·구조화 데이터 dateModified 와 같은 빌드 때 구운 날짜다.
 * AI 검색은 글이 언제 기준인지 보고 인용 여부를 정한다. 날짜를 모르면 아무것도 그리지 않는다.
 */
const { locale } = useI18n()

const route = useRoute()

const modified = computed(() => pageModified(route.path))

/** YYYY-MM-DD → 화면 언어의 날짜 표기. 시간대에 따라 하루 밀리지 않도록 UTC 로 만들고 UTC 로 읽는다. */
const label = computed(() => {
  if (!modified.value)
    return ''

  const [year, month, day] = modified.value.split('-').map(Number)

  return new Intl.DateTimeFormat(locale.value, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(year, month - 1, day)))
})
</script>

<template>
  <p
    v-if="modified"
    class="text-body-2 text-disabled text-center mt-8 mb-0"
  >
    {{ $t('page.lastUpdated') }}
    <time :datetime="modified">{{ label }}</time>
  </p>
</template>
