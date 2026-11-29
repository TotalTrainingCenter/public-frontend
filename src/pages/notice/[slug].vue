<script setup lang="ts">
import { organizationId, siteConfig } from '@variables/site'
import { organizationRef, useSeo } from '@/composables/useSeo'

const { t } = useI18n()

const { findNotice, notices } = useLocalizedContent()

definePage({ meta: { layout: 'public' } })

const route = useRoute('notice-slug')

const notice = computed(() => findNotice(String(route.params.slug)))

const others = computed(() => notices.value.filter(item => item.slug !== notice.value?.slug))

const canonical = `${siteConfig.url}/notice/${String(route.params.slug)}`

/** 본문 첫 이미지, 없으면 사이트 기본 og 이미지. */
const articleImage = notice.value?.image ? `${siteConfig.url}${notice.value.image}` : `${siteConfig.url}${siteConfig.ogImage}`

useSeo({
  title: notice.value?.title ?? t('page.noticeTitle'),
  description: notice.value?.description ?? t('page.noticeFallbackDesc'),
  noindex: !notice.value,
  image: notice.value?.image || undefined,
  ogType: notice.value ? 'article' : 'website',
  article: { published: notice.value?.date, modified: notice.value?.updated ?? notice.value?.date },
  breadcrumbs: notice.value
    ? [{ name: t('page.noticeTitle'), path: '/notice' }, { name: notice.value.title, path: `/notice/${notice.value.slug}` }]
    : undefined,

  // 작성자는 운영 주체(Organization)다. 공지는 회사 이름으로 낸다 — 개인 이름을 적지 않는다.
  jsonLd: notice.value
    ? {
        '@context': 'https://schema.org',
        '@type': 'Article',
        'headline': notice.value.title,
        'description': notice.value.description,
        'datePublished': notice.value.date,
        'dateModified': notice.value.updated ?? notice.value.date,
        'image': [articleImage],
        'inLanguage': 'ko-KR',
        'mainEntityOfPage': { '@type': 'WebPage', '@id': canonical },
        'author': { '@type': 'Organization', '@id': organizationId, 'name': siteConfig.name, 'url': siteConfig.url },
        'publisher': organizationRef(),
      }
    : undefined,
})
</script>

<template>
  <template v-if="notice">
    <PageHeader
      :eyebrow="notice.date"
      :title="notice.title"
    />

    <VContainer class="pb-16">
      <div
        class="mx-auto"
        style="max-inline-size: 46rem;"
      >
        <!--
          본문은 scripts/tiptap-html.mts 가 허용 목록 방식으로 만든 HTML 이다.
          텍스트는 전부 이스케이프되고, 거기서 만들어 내는 태그만 나갈 수 있다.
          eslint-disable-next-line 은 여는 태그 줄에만 걸려 정작 v-html 줄을 덮지 못하므로
          블록으로 끈다.
        -->
        <!-- eslint-disable vue/no-v-html -->
        <div
          class="content-body"
          v-html="notice.html"
        />
        <!-- eslint-enable vue/no-v-html -->

        <VDivider class="my-10" />

        <h2 class="text-h6 mb-3">
          {{ $t('page.noticeOther') }}
        </h2>

        <ul
          class="d-flex flex-column gap-y-2 ps-0"
          style="list-style: none;"
        >
          <li
            v-for="item in others"
            :key="item.slug"
          >
            <RouterLink :to="`/notice/${item.slug}`">
              {{ item.title }}
            </RouterLink>
          </li>
        </ul>

        <VBtn
          to="/notice"
          variant="tonal"
          class="mt-6"
        >
          {{ $t('page.noticeBackToList') }}
        </VBtn>
      </div>
    </VContainer>
  </template>

  <VContainer
    v-else
    class="py-16 text-center"
  >
    <h1 class="text-h5 mb-4">
      {{ $t('page.noticeMissing') }}
    </h1>

    <VBtn to="/notice">
      {{ $t('page.noticeBackToList') }}
    </VBtn>
  </VContainer>
</template>
