<script setup lang="ts">
import { useSeo } from '@/composables/useSeo'

const { t } = useI18n()

const { notices } = useLocalizedContent()

definePage({ meta: { layout: 'public' } })

useSeo({
  title: t('page.noticeTitle'),
  description:
    t('page.noticeSeoDesc'),
  webPage: { type: 'CollectionPage' },
})
</script>

<template>
  <PageHeader
    eyebrow="Notice"
    :title="$t('page.noticeTitle')"
    :lead="$t('page.noticeLead')"
  />

  <VContainer class="pb-16">
    <VList lines="two">
      <VListItem
        v-for="item in notices"
        :key="item.slug"
        :to="`/notice/${item.slug}`"
      >
        <!-- 글 제목은 h2 — 목록 화면의 제목 구조가 h1 하나뿐이면 검색·AI 가 글 단위를 나누지 못한다. -->
        <VListItemTitle
          tag="h2"
          class="text-h6"
        >
          {{ item.title }}
        </VListItemTitle>

        <VListItemSubtitle>
          {{ item.description }}
        </VListItemSubtitle>

        <template #append>
          <span class="text-disabled text-body-2">{{ item.date }}</span>
        </template>
      </VListItem>
    </VList>

    <!-- TODO: 페이지네이션 (목록이 20건 넘어가면 필수) -->
  </VContainer>
</template>
