/**
 * 공개 소개 사이트 전역 설정.
 * 네비게이션 / 푸터 / 사이트맵 / 메타가 모두 이 파일을 단일 출처로 사용한다.
 */

import { businessInfo } from './BusinessInfo'

/**
 * import.meta.env 안전 접근.
 *
 * 이 파일은 Vite 번들뿐 아니라 Node 에서 실행되는
 * scripts/generate-sitemap.mts 에서도 임포트된다.
 * Node 에는 import.meta.env 가 없으므로 반드시 이 헬퍼를 거칠 것.
 */
const env = (key: string): string | undefined =>
  (import.meta as unknown as { env?: Record<string, string> }).env?.[key]

export const siteConfig = {
  name: '종합 훈련 센터',
  nameEn: 'Total Training Center',
  shortName: 'TTC',
  slogan: '일상을 루틴으로, 일상을 훈련으로',
  description:
    '혼자서는 무너지는 습관, 사람이 매일 직접 확인해 드립니다. 종합 훈련 센터는 활동을 골라 하고 인증하면 사람이 직접 보고 판정하는 습관 관리 구독 서비스입니다.',

  /** 공개 사이트 정본 주소 (apex). www 는 여기로 301. */
  url: env('VITE_SITE_URL') || 'https://training-center.org',

  /** 로그인이 필요한 공식 플랫폼(기존 SPA) 주소. */
  platformUrl: env('VITE_PLATFORM_URL') || 'https://total.training-center.org',

  /**
   * 가입 화면(auth) 주소. 본문 CTA 는 여기로 바로 보낸다(가입 → 메일 인증 → 체험 시작).
   * 로그인은 상단 '공식 플랫폼 바로가기'(platformUrl)로 그대로 갈 수 있다.
   */
  signUpUrl: `${env('VITE_AUTH_URL') || 'https://auth.training-center.org'}/register`,

  /**
   * 사이트맵/RSS 등 로케일 개념이 없는 산출물의 기본값.
   * ⚠️ 페이지 메타의 og:locale 은 이걸 쓰지 않는다. useSeo 가 현재 언어로 만든다.
   */
  locale: 'ko_KR',
  ogImage: '/og-image.png',

  /**
   * 문의 메일은 쓰임별로 나눈다. 고객 문의·신고는 하단 사업자 정보(BusinessInfo)와 같은 값을 쓴다.
   * ⚠️ 한 화면에 한 주소만 적으면 AI 검색이 그 주소를 모든 문의 창구로 인용한다. 쓰임에 맞는 것을 고를 것.
   */
  contact: {
    /** 이용·고객 문의(사업자 정보에 적힌 메일). */
    help: businessInfo.email,

    /** 기업·학교·공공기관 제휴 문의. */
    partnership: 'contact@training-center.org',

    /** 불법촬영물 등 신고 전용. */
    report: businessInfo.reportEmail,
  },

  /**
   * 앱 내려받기(/download).
   *
   * ⚠️ 앱 출시 상태의 단일 출처다. 홈 안내 문장·다운로드 화면·llms.txt·구조화 데이터가 모두 status 를 읽는다.
   *    출시 상태가 바뀌면 이 값만 바꾼다. 문장을 손으로 고치면 화면마다 어긋나고, AI 검색이 어긋난 문장을 그대로 인용한다.
   * ℹ️ 맥 설치 파일 주소는 판이 바뀌어도 그대로인 고정 링크다. 새 판을 올리면 version·크기·sha256 만 바꾼다.
   * ℹ️ 순서가 곧 화면 표시 순서다.
   */
  apps: {
    /** iPhone 앱(App Store). 아이패드에서도 돌지만 아이폰 화면을 키운 것이라 안내는 iPhone 으로만 한다. */
    ios: {
      label: 'iPhone',
      status: 'available',
      url: 'https://apps.apple.com/kr/app/id6823595030',
      version: '1.0.5',
      minOs: '17.0',
    },

    mac: {
      label: 'Mac',
      status: 'available',
      url: 'https://training-center.org/downloads/mac/TTC.dmg',
      version: '1.0.5',
      sizeBytes: 92_811_395,
      sha256: 'd77c74029c5c1268c36b8d3d9bb4010bf79c5bff97f41027e674dc5573e862af',
    },

    android: {
      label: 'Android',
      status: 'preparing',
    },
  },

  /** 약관·정책 원문이 있는 곳. 공개 사이트는 중복 게시하지 않고 이곳으로 보낸다. */
  policyUrl: env('VITE_POLICY_URL') || 'https://policy.training-center.org',

  sns: {
    instagram: 'https://www.instagram.com/kr.ttc.ceo.ktm',
    threads: 'https://www.threads.com/@kr.ttc.ceo.ktm',
    facebook: 'https://www.facebook.com/kr.ttc.ceo.ktm',
    x: 'https://x.com/KRTTC0001',

    // TODO: 네이버 검색 대응의 핵심. 개설 후 주소를 채울 것.
    naverBlog: '',
    naverCafe: '',
  },
} as const

/**
 * 구조화 데이터에서 운영 주체(Organization)를 가리키는 고유 식별자.
 * 홈의 Organization 에 이 @id 를 주고, 다른 페이지의 publisher·provider 는 이 값을 가리킨다.
 * AI 검색이 여러 페이지의 운영 주체를 하나로 묶어 이해하게 하려는 것이다.
 */
export const organizationId = `${siteConfig.url}/#organization`

/** 앱 출시 상태. available = 내려받을 수 있음, preparing = 준비 중. */
export type AppStatus = 'available' | 'preparing'

export type AppPlatform = keyof typeof siteConfig.apps

/** 출시 상태별 플랫폼 이름(표시 순서대로). 안내 문장을 손으로 쓰지 않고 이 값으로 만든다. */
export const appLabelsByStatus = (status: AppStatus): string[] =>
  (Object.values(siteConfig.apps) as { label: string; status: AppStatus }[])
    .filter(app => app.status === status)
    .map(app => app.label)

export interface NavItem {

  /**
   * i18n 메시지 키. 화면에 그릴 때 컴포넌트가 $t() 로 푼다.
   *
   * ⚠️ 이 파일은 scripts/generate-sitemap.mts 에서도 임포트된다.
   *    Node 에는 vue-i18n 이 없으므로 여기에 번역문이나 $t 를 두면 안 된다.
   *    사이트맵은 `to` 만 읽으므로 키만 들고 있어도 문제없다.
   */
  titleKey: string
  to?: string
  href?: string
  children?: NavItem[]
}

/** 상단 GNB. TheNavbar 와 sitemap 생성 스크립트가 공유한다. */
export const navigation: NavItem[] = [
  {
    titleKey: 'nav.about',
    to: '/about',
    children: [
      { titleKey: 'nav.aboutService', to: '/about' },
      { titleKey: 'nav.features', to: '/features' },
      { titleKey: 'nav.download', to: '/download' },
      { titleKey: 'nav.changelog', to: '/changelog' },
    ],
  },
  {
    titleKey: 'nav.activities',
    to: '/activities',
    children: [
      { titleKey: 'nav.activityTopics', to: '/activities' },
      { titleKey: 'nav.guide', to: '/guide' },
    ],
  },
  { titleKey: 'nav.membership', to: '/membership' },
  {
    titleKey: 'nav.news',
    to: '/notice',
    children: [
      { titleKey: 'nav.notice', to: '/notice' },
      { titleKey: 'nav.stories', to: '/stories' },
    ],
  },
  { titleKey: 'nav.partnership', to: '/partnership' },
  { titleKey: 'nav.faq', to: '/faq' },
]

/**
 * 약관·정책 문서.
 *
 * ⚠️ 원문은 policy.training-center.org 한 곳에만 둔다.
 *    공개 사이트에 같은 내용을 복제하면
 *    (1) 두 도메인 간 중복 콘텐츠로 평가가 깎이고
 *    (2) 법적 문서가 두 벌이 되어 개정 시 어긋난다.
 */
export const policyDocuments: NavItem[] = [
  { titleKey: 'policy.terms', href: `${siteConfig.policyUrl}/policy2` },
  { titleKey: 'policy.privacy', href: `${siteConfig.policyUrl}/policy1` },
  { titleKey: 'policy.refund', href: `${siteConfig.policyUrl}/policy3` },
  { titleKey: 'policy.community', href: `${siteConfig.policyUrl}/policy4` },
  { titleKey: 'policy.adult', href: `${siteConfig.policyUrl}/policy5` },
  { titleKey: 'policy.youth', href: `${siteConfig.policyUrl}/policy7` },
  { titleKey: 'policy.marketing', href: `${siteConfig.policyUrl}/policy8` },
]

/** 푸터 하단 법적 고지 링크. */
export const policyLinks: NavItem[] = [
  { titleKey: 'policy.terms', href: `${siteConfig.policyUrl}/policy2` },
  { titleKey: 'policy.privacy', href: `${siteConfig.policyUrl}/policy1` },
  { titleKey: 'policy.youth', href: `${siteConfig.policyUrl}/policy7` },
  { titleKey: 'policy.all', to: '/policy' },
]
