<script setup lang="ts">
import { useSignUpUrl } from '@/composables/useSignUpUrl'
import { useSeo } from '@/composables/useSeo'

// 가입 경로(?from=채널)를 받아 둔 방문자면 가입 화면 주소에도 붙인다.
const signUpUrl = useSignUpUrl()

const { t } = useI18n()

const { activityGroups, findActivityGroup } = useLocalizedContent()

definePage({ meta: { layout: 'public' } })

const route = useRoute('activities-slug')

const group = computed(() => findActivityGroup(String(route.params.slug)))

const requiredItems = computed(() => group.value?.items.filter(item => item.required && !item.requiredPercent) ?? [])
const optionalItems = computed(() => group.value?.items.filter(item => !item.required && !item.requiredPercent) ?? [])

// 랜덤 필수 — 날마다 정해진 확률로 필수가 되는 활동. 확률은 공개한다
const randomItems = computed(() => group.value?.items.filter(item => item.requiredPercent) ?? [])

/** 내부 링크용 다른 그룹. 내부 링크는 색인에 크게 기여한다. */
const relatedGroups = computed(() =>
  activityGroups.value.filter(item => item.slug !== group.value?.slug).slice(0, 3))

useSeo({
  title: group.value?.title ?? t('page.activitiesTitle'),
  description: group.value?.description ?? t('page.activityFallbackDesc'),
  noindex: !group.value,
  breadcrumbs: group.value
    ? [{ name: t('nav.activityTopics'), path: '/activities' }, { name: group.value.title, path: `/activities/${group.value.slug}` }]
    : undefined,

  /*
   * 활동 목록은 따라 하는 절차가 아니라 고르는 목록이라 HowTo 가 아니라 ItemList 다.
   * (구글은 HowTo 결과 표시도 끝냈다.) 항목마다 설명과 인증 방법을 함께 준다.
   */
  jsonLd: group.value
    ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        'name': group.value.title,
        'description': group.value.description,
        'inLanguage': 'ko-KR',
        'numberOfItems': group.value.items.length,
        'itemListElement': group.value.items.map((item, index) => ({
          '@type': 'ListItem',
          'position': index + 1,
          'name': item.name,
          'description': t('page.activityProofJsonLd', { desc: item.description, proof: item.proof }),
        })),
      }
    : undefined,
})
</script>

<template>
  <template v-if="group">
    <PageHeader
      :eyebrow="group.category"
      :title="group.title"
      :lead="group.description"
    />

    <VContainer class="pb-16">
      <VRow>
        <VCol
          cols="12"
          md="8"
        >
          <p class="text-body-1 mb-8">
            {{ group.intro }}
          </p>

          <VAlert
            v-if="group.requiredPercent"
            type="info"
            variant="tonal"
            class="mb-8"
          >
            {{ $t('page.activityGroupRandom', { n: formatNumber(group.requiredPercent) }) }}
          </VAlert>

          <!-- 👉 기본 활동 -->
          <template v-if="requiredItems.length">
            <h2 class="text-h5 mb-2">
              {{ $t('page.activityRequired') }}
            </h2>

            <p class="text-body-2 mb-4">
              {{ $t('page.activityRequiredLead') }}
            </p>

            <VCard
              v-for="item in requiredItems"
              :key="item.name"
              variant="outlined"
              class="mb-3"
            >
              <VCardText>
                <div class="d-flex align-center gap-x-2 mb-2">
                  <h3 class="text-h6 mb-0">
                    {{ item.name }}
                  </h3>

                  <VChip
                    size="x-small"
                    color="primary"
                    variant="tonal"
                  >
                    {{ $t('page.activityRequiredChip') }}
                  </VChip>
                </div>

                <p class="text-body-2 mb-2">
                  {{ item.description }}
                </p>

                <p class="text-body-2 text-disabled mb-0">
                  {{ $t('page.activityProof', { proof: item.proof, type: item.proofType }) }}
                </p>
              </VCardText>
            </VCard>
          </template>

          <!-- 👉 확률로 필수가 되는 활동 -->
          <template v-if="randomItems.length">
            <h2 class="text-h5 mt-10 mb-2">
              {{ $t('page.activityRandom') }}
            </h2>

            <p class="text-body-2 mb-4">
              {{ $t('page.activityRandomLead') }}
            </p>

            <VCard
              v-for="item in randomItems"
              :key="item.name"
              variant="outlined"
              class="mb-3"
            >
              <VCardText>
                <div class="d-flex align-center flex-wrap gap-x-2 mb-2">
                  <h3 class="text-h6 mb-0">
                    {{ item.name }}
                  </h3>

                  <VChip
                    size="x-small"
                    color="warning"
                    variant="tonal"
                  >
                    {{ $t('page.activityRandomChip', { n: formatNumber(item.requiredPercent) }) }}
                  </VChip>
                </div>

                <p class="text-body-2 mb-2">
                  {{ item.description }}
                </p>

                <p class="text-body-2 text-disabled mb-0">
                  {{ $t('page.activityProof', { proof: item.proof, type: item.proofType }) }}
                </p>
              </VCardText>
            </VCard>
          </template>

          <!-- 👉 선택 활동 -->
          <template v-if="optionalItems.length">
            <h2 class="text-h5 mt-10 mb-2">
              {{ $t('page.activityOptional') }}
            </h2>

            <p class="text-body-2 mb-4">
              {{ $t('page.activityOptionalLead') }}
            </p>

            <VCard
              v-for="item in optionalItems"
              :key="item.name"
              variant="outlined"
              class="mb-3"
            >
              <VCardText>
                <h3 class="text-h6 mb-2">
                  {{ item.name }}
                </h3>

                <p class="text-body-2 mb-2">
                  {{ item.description }}
                </p>

                <p class="text-body-2 text-disabled mb-0">
                  {{ $t('page.activityProof', { proof: item.proof, type: item.proofType }) }}
                </p>
              </VCardText>
            </VCard>
          </template>
        </VCol>

        <!-- 👉 사이드 -->
        <VCol
          cols="12"
          md="4"
        >
          <VCard
            variant="tonal"
            color="primary"
            class="mb-6"
          >
            <VCardText>
              <h2 class="text-h6 mb-2">
                {{ $t('page.activityStartHere') }}
              </h2>

              <p class="text-body-2 mb-4">
                {{ $t('page.activitiesTargets', { list: group.targets.join(', ') }) }}
              </p>

              <VBtn
                :href="signUpUrl"
                block
              >
                {{ $t('cta.signUp') }}
              </VBtn>
            </VCardText>
          </VCard>

          <VCard variant="outlined">
            <VCardText>
              <h2 class="text-h6 mb-3">
                {{ $t('page.activityOther') }}
              </h2>

              <ul
                class="d-flex flex-column gap-y-2 ps-0"
                style="list-style: none;"
              >
                <li
                  v-for="related in relatedGroups"
                  :key="related.slug"
                >
                  <RouterLink :to="`/activities/${related.slug}`">
                    {{ related.title }}
                  </RouterLink>
                </li>
              </ul>

              <VDivider class="my-4" />

              <RouterLink to="/guide">
                {{ $t('page.activityHowToProve') }}
              </RouterLink>
            </VCardText>
          </VCard>
        </VCol>
      </VRow>
    </VContainer>
  </template>

  <VContainer
    v-else
    class="py-16 text-center"
  >
    <h1 class="text-h5 mb-4">
      {{ $t('page.activityMissing') }}
    </h1>

    <VBtn to="/activities">
      {{ $t('cta.allActivities') }}
    </VBtn>
  </VContainer>
</template>
