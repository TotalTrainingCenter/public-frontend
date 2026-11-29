import { activityGroups } from '../src/@variables/activities'
import { releases } from '../src/@variables/changelog'
import { faqsUpdated } from '../src/@variables/faqs'
import { notices } from '../src/@variables/notices'
import { stories } from '../src/@variables/stories'

// ESM 에서는 .mts 를 .mjs 로 적어야 tsx 가 찾는다. 린트 규칙과 맞지 않아 이 줄만 끈다.
// eslint-disable-next-line import/extensions
import { latestDate } from './git-lastmod.mjs'
import type { LastmodSource } from './git-lastmod.mjs'

export interface RouteEntry {
  path: string

  /** true 면 프리렌더는 하되 sitemap.xml 에는 넣지 않는다 (noindex 페이지). */
  excludeFromSitemap?: boolean

  /** 사이트맵 우선순위 (0.0 ~ 1.0). */
  priority: number

  /** 변경 주기. */
  changefreq: 'daily' | 'weekly' | 'monthly' | 'yearly'

  /** 내용의 최종 수정일 (YYYY-MM-DD). 공개 API 의 수정 시각 등. */
  lastmod?: string

  /**
   * 고정 페이지를 이루는 파일·문구 구역. 사이트맵이 git 이력에서 마지막 수정일을 구해 lastmod 와 견준다.
   * ⚠️ 둘 다 없으면 lastmod 를 빼고 내보낸다. 빌드한 날짜로 채우지 말 것 — 검색엔진이 값을 믿지 않게 된다.
   */
  lastmodFrom?: LastmodSource
}

/** 공지 중 가장 늦은 수정일. 공지 목록·홈은 새 공지가 오르면 바뀐다. */
const latestNotice = latestDate(...notices.map(item => item.updated ?? item.date))

/**
 * 프리렌더 + 사이트맵이 공유하는 단일 라우트 목록.
 *
 * ⚠️ 새 페이지를 만들면 반드시 여기에 추가할 것.
 *    누락되면 정적 HTML이 생성되지 않아 네이버에서 영원히 안 잡힌다.
 */
export const getRoutes = (): RouteEntry[] => [
  {
    path: '/',
    priority: 1.0,
    changefreq: 'weekly',
    lastmod: latestNotice,
    lastmodFrom: { files: ['src/pages/index.vue', 'src/views/landing', 'src/views/front-pages/landing-page'], localeSections: ['landing'] },
  },
  {
    path: '/about',
    priority: 0.9,
    changefreq: 'monthly',
    lastmodFrom: { files: ['src/pages/about.vue', 'src/@variables/features.ts'], localeSections: ['about', 'diff'] },
  },
  {
    path: '/features',
    priority: 0.9,
    changefreq: 'monthly',
    lastmodFrom: { files: ['src/pages/features.vue', 'src/@variables/features.ts'], localeSections: ['step'], localeKeyPattern: '"features[A-Z]' },
  },

  // 활동 목록은 공개 API 에서 오는데, API 에 수정 시각이 없다. 화면 파일·문구만 본다.
  {
    path: '/activities',
    priority: 0.9,
    changefreq: 'weekly',
    lastmodFrom: { files: ['src/pages/activities/index.vue'], localeKeyPattern: '"activities[A-Z]' },
  },
  {
    path: '/guide',
    priority: 0.8,
    changefreq: 'monthly',
    lastmodFrom: { files: ['src/pages/guide.vue'], localeSections: ['guide'] },
  },
  {
    path: '/membership',
    priority: 0.8,
    changefreq: 'monthly',
    lastmodFrom: { files: ['src/pages/membership.vue', 'src/@variables/membership-meta.ts'], localeSections: ['member'] },
  },
  {
    path: '/partnership',
    priority: 0.7,
    changefreq: 'monthly',
    lastmodFrom: { files: ['src/pages/partnership.vue'], localeSections: ['partner'] },
  },
  {
    path: '/faq',
    priority: 0.7,
    changefreq: 'monthly',
    lastmod: faqsUpdated || undefined,
    lastmodFrom: { files: ['src/pages/faq.vue'], localeKeyPattern: '"faq[A-Z]' },
  },
  {
    path: '/download',
    priority: 0.7,
    changefreq: 'monthly',
    lastmodFrom: { files: ['src/pages/download.vue', 'src/@variables/site.ts'], localeSections: ['download'] },
  },

  // 변경 기록은 GitHub 저장소에서 빌드 때 가져온다(scripts/fetch-changelog.mts). 최신 배포일을 lastmod 로.
  { path: '/changelog', priority: 0.5, changefreq: 'weekly', lastmod: releases[0]?.date },

  // 정책 원문은 policy.training-center.org 에 있다. 중복 색인을 피해 사이트맵에서 제외.
  { path: '/policy', priority: 0.3, changefreq: 'yearly', excludeFromSitemap: true },

  /*
   * 404 페이지. Apache 의 ErrorDocument 가 이 스냅샷을 쓴다.
   * 없는 주소가 200 으로 랜딩 페이지를 돌려주면(soft 404) 검색엔진이
   * 중복 콘텐츠로 보고 오타 URL 까지 색인한다.
   */
  { path: '/404', priority: 0.1, changefreq: 'yearly', excludeFromSitemap: true },
  {
    path: '/notice',
    priority: 0.7,
    changefreq: 'weekly',
    lastmod: latestNotice,
    lastmodFrom: { files: ['src/pages/notice/index.vue'], localeKeyPattern: '"notice[A-Z]' },
  },

  // 후기가 없으면 빈 페이지라 noindex 로 굽는다(pages/stories/index.vue). 사이트맵에도 넣지 않는다.
  { path: '/stories', priority: 0.8, changefreq: 'weekly', excludeFromSitemap: stories.length === 0 },

  /*
   * ⚠️ 활동 주제는 공개 API(/v1/public/activities)에 수정 시각이 없다. 예전처럼 고정 날짜(2026-01-01)를 적지 않고
   *    화면 파일의 변경일만 쓴다. API 가 수정 시각을 주게 되면 fetch-content 에서 date 로 받아 lastmod 에 넣는다.
   */
  ...activityGroups
    .filter(item => !item.noindex)
    .map(item => ({
      path: `/activities/${item.slug}`,
      priority: 0.8,
      changefreq: 'monthly' as const,
      lastmod: item.date,
      lastmodFrom: { files: ['src/pages/activities/[slug].vue'] },
    })),

  ...notices
    .filter(item => !item.noindex)
    .map(item => ({ path: `/notice/${item.slug}`, priority: 0.5, changefreq: 'yearly' as const, lastmod: item.updated ?? item.date })),

  ...stories
    .filter(item => !item.noindex)
    .map(item => ({ path: `/stories/${item.slug}`, priority: 0.7, changefreq: 'yearly' as const, lastmod: item.updated ?? item.date })),
]
