import { useHead } from '@unhead/vue'
import { useRoute } from 'vue-router'
import { getI18n } from '@/plugins/i18n'
import { businessInfo } from '@variables/BusinessInfo'
import { pageLastmod } from '@variables/generated/page-lastmod'
import { organizationId, siteConfig } from '@variables/site'

/** vue-i18n 로케일 → og:locale 표기. */
const OG_LOCALE: Record<string, string> = {
  ko: 'ko_KR',
  ja: 'ja_JP',
  en: 'en_US',
}

export interface SeoOptions {

  /** 페이지 고유 제목. "제목 | 종합 훈련 센터" 형태로 조합된다. */
  title: string

  /** 페이지 고유 설명. 검색결과 스니펫으로 쓰이므로 페이지마다 달라야 한다. */
  description: string

  /** OG 이미지 경로(절대/상대). 미지정 시 사이트 기본값. */
  image?: string

  /** 검색 색인 제외 여부. */
  noindex?: boolean

  /** 추가 JSON-LD 구조화 데이터. */
  jsonLd?: Record<string, unknown> | Record<string, unknown>[]

  /** og:type. 공지 글처럼 날짜가 있는 글은 'article'. 기본 'website'. */
  ogType?: 'website' | 'article'

  /** og:type 이 article 일 때 article:published_time·modified_time (YYYY-MM-DD). */
  article?: { published?: string; modified?: string }

  /**
   * 빵부스러기 경로. 홈은 자동으로 맨 앞에 붙는다. 마지막 항목이 지금 페이지다.
   * 주면 BreadcrumbList 구조화 데이터를 낸다.
   */
  breadcrumbs?: { name: string; path: string }[]

  /**
   * 이 페이지 자체를 설명하는 WebPage 계열 노드(AboutPage·ContactPage·CollectionPage 등).
   * dateModified 는 빌드 때 구운 실제 수정일(page-lastmod)을 쓴다. 운영 주체는 Organization @id 로 가리킨다.
   */
  webPage?: { type: 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage' }
}

/** 지금 주소의 마지막 수정일(YYYY-MM-DD). 사이트맵 lastmod 와 같은 값. 모르면 undefined. */
export const pageModified = (path: string): string | undefined =>
  pageLastmod[path === '/' ? '/' : path.replace(/\/$/, '')]

/** 구조화 데이터에서 운영 주체를 가리킬 때 쓰는 최소 노드. 홈 밖에서도 이름·로고를 함께 준다. */
export const organizationRef = () => ({
  '@type': 'Organization',
  '@id': organizationId,
  'name': siteConfig.name,
  'logo': { '@type': 'ImageObject', 'url': `${siteConfig.url}/ttc_logo.png`, 'width': 512, 'height': 512 },
})

/**
 * 페이지별 메타/OG/canonical/JSON-LD 를 설정한다.
 *
 * ⚠️ 모든 공개 페이지는 반드시 이 컴포저블을 호출해야 한다.
 *    호출하지 않으면 index.html 의 기본 메타를 그대로 쓰게 되어
 *    검색엔진이 중복 페이지로 판단한다.
 */
export const useSeo = (options: SeoOptions) => {
  const route = useRoute()

  /*
   * 사이트명은 화면에 보이는 문자열이라 로케일을 따른다.
   *
   * ⚠️ 이 값은 setup 시점에 한 번 정해진다. 페이지 안에서 언어를 바꿔도
   *    <title> 은 새로고침 전까지 그대로다. 프리렌더는 __PRERENDER_LOCALE__ 로
   *    ko 가 강제되므로 색인용 HTML 은 언제나 한국어다.
   */
  const { t, locale } = useI18n()

  /* og:locale 은 언어_지역 형식이라 로케일 코드를 그대로 쓸 수 없다. */
  const ogLocale = OG_LOCALE[locale.value] ?? OG_LOCALE.en

  const canonical = `${siteConfig.url}${route.path === '/' ? '/' : route.path.replace(/\/$/, '')}`
  const title = `${options.title} | ${t('site.name')}`

  const image = options.image
    ? (options.image.startsWith('http') ? options.image : `${siteConfig.url}${options.image}`)
    : `${siteConfig.url}${siteConfig.ogImage}`

  const jsonLdList = options.jsonLd
    ? (Array.isArray(options.jsonLd) ? options.jsonLd : [options.jsonLd])
    : []

  const breadcrumbList = options.breadcrumbs?.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        'itemListElement': [{ name: t('nav.home'), path: '/' }, ...options.breadcrumbs].map((crumb, index) => ({
          '@type': 'ListItem',
          'position': index + 1,
          'name': crumb.name,
          'item': `${siteConfig.url}${crumb.path === '/' ? '/' : crumb.path}`,
        })),
      }
    : undefined

  if (options.webPage) {
    const modified = pageModified(route.path)

    jsonLdList.push({
      '@context': 'https://schema.org',
      '@type': options.webPage.type,
      '@id': `${canonical}#webpage`,
      'url': canonical,
      'name': options.title,
      'description': options.description,
      'inLanguage': 'ko-KR',
      'isPartOf': { '@type': 'WebSite', '@id': `${siteConfig.url}/#website` },
      'publisher': { '@id': organizationId },
      ...(options.webPage.type === 'AboutPage' || options.webPage.type === 'ContactPage' ? { mainEntity: { '@id': organizationId } } : {}),
      ...(modified ? { dateModified: modified } : {}),
    })
  }

  if (breadcrumbList)
    jsonLdList.push(breadcrumbList)

  useHead({
    title,
    link: [{ rel: 'canonical', href: canonical }],
    meta: [
      { name: 'description', content: options.description },
      { name: 'robots', content: options.noindex ? 'noindex, nofollow' : 'index, follow' },

      { property: 'og:type', content: options.ogType ?? 'website' },
      ...(options.ogType === 'article' && options.article?.published ? [{ property: 'article:published_time', content: options.article.published }] : []),
      ...(options.ogType === 'article' && options.article?.modified ? [{ property: 'article:modified_time', content: options.article.modified }] : []),
      { property: 'og:site_name', content: t('site.name') },
      { property: 'og:locale', content: ogLocale },
      { property: 'og:title', content: title },
      { property: 'og:description', content: options.description },
      { property: 'og:url', content: canonical },
      { property: 'og:image', content: image },

      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: title },
      { name: 'twitter:description', content: options.description },
      { name: 'twitter:image', content: image },
    ],
    script: jsonLdList.map(item => ({
      type: 'application/ld+json',
      innerHTML: JSON.stringify(item),
    })),
  })
}

/**
 * 한국 주소 한 줄 → PostalAddress. '부산광역시 해운대구 나머지' 꼴을 시·도 / 시·군·구 / 나머지로 나눈다.
 * 모양이 다르면 통째로 streetAddress 에 넣는다(틀린 칸에 넣는 것보다 낫다).
 */
const postalAddress = (address: string) => {
  const match = address.match(/^(\S+(?:특별시|광역시|특별자치시|특별자치도|도))\s+(\S+[시군구])\s+(\S.*)$/)

  return match
    ? { '@type': 'PostalAddress', 'addressCountry': 'KR', 'addressRegion': match[1], 'addressLocality': match[2], 'streetAddress': match[3] }
    : { '@type': 'PostalAddress', 'addressCountry': 'KR', 'streetAddress': address }
}

/*
 * 사이트 전역 Organization / WebSite 구조화 데이터. 랜딩에서 1회만 사용.
 *
 * 컴포저블이 아니라 i18n 인스턴스에서 직접 꺼낸다.
 * ⚠️ Organization.name 은 법인/브랜드 식별자라 번역하지 않는다.
 *    영문 표기는 alternateName 이 맡는다. 설명문과 사이트 표시명만 로케일을 따른다.
 */
export const organizationJsonLd = () => ([
  {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': organizationId,
    'name': siteConfig.name,
    'alternateName': siteConfig.nameEn,
    'legalName': businessInfo.companyName,
    'url': siteConfig.url,
    'logo': { '@type': 'ImageObject', 'url': `${siteConfig.url}/ttc_logo.png`, 'width': 512, 'height': 512 },
    'description': getI18n().global.t('site.description'),

    /*
     * 연락처·주소·등록번호는 하단에 이미 공개된 법정 사업자 정보(BusinessInfo) 그대로다.
     * ⚠️ 대표 개인 이름(founder)은 넣지 않는다 — 사업자 표시 의무 밖의 개인 노출이다(2026-11-29 결정).
     */
    'email': businessInfo.email,
    'telephone': `+82-${businessInfo.tel.replace(/^0/, '')}`,
    'taxID': businessInfo.regNo,
    'address': postalAddress(businessInfo.address),
    'areaServed': { '@type': 'Country', 'name': 'KR' },
    'contactPoint': [
      { '@type': 'ContactPoint', 'contactType': 'customer support', 'email': siteConfig.contact.help, 'telephone': `+82-${businessInfo.tel.replace(/^0/, '')}`, 'areaServed': 'KR', 'availableLanguage': ['ko'] },
      { '@type': 'ContactPoint', 'contactType': 'sales', 'name': '제휴 문의', 'email': siteConfig.contact.partnership, 'areaServed': 'KR', 'availableLanguage': ['ko'] },
      { '@type': 'ContactPoint', 'contactType': 'report', 'name': '불법촬영물 등 신고', 'email': siteConfig.contact.report, 'areaServed': 'KR', 'availableLanguage': ['ko'] },
    ],
    'sameAs': Object.values(siteConfig.sns).filter(Boolean),
  },
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteConfig.url}/#website`,
    'name': getI18n().global.t('site.name'),
    'url': siteConfig.url,
    'inLanguage': 'ko-KR',
    'publisher': { '@id': organizationId },
  },
])
