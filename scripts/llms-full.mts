/**
 * llms-full.txt — llms.txt 가 링크로만 가리키는 공개 글의 본문을 마크다운 한 파일로 묶는다.
 *
 * AI 검색이 페이지를 하나씩 받지 않고도 서비스 전체를 정확히 요약·인용하게 하려는 것이다.
 * 공개 글이 많지 않아 한 파일로 충분하다.
 *
 * ══════════════════════════════════════════════════════════════
 *  ⚠️ 공개 콘텐츠 경계
 *
 *  공개 사이트 화면에 이미 실린 글만 넣는다: 소개·기능·이용 가이드·FAQ·멤버십·활동 주제·앱 다운로드.
 *  활동·FAQ·멤버십은 공개 API 가 준 것(빌드 때 수집한 생성 파일)만 쓴다.
 *  비공개 활동·등급·전용 화면에 관한 내용을 여기에 손으로 더하지 말 것.
 *  문구는 한국어 화면 문구(ko.json)를 그대로 읽는다 — 화면과 어긋나지 않게.
 * ══════════════════════════════════════════════════════════════
 */
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { activityGroups, commonActivities } from '../src/@variables/activities.js'
import { differentiators, serviceSteps } from '../src/@variables/features.js'
import { faqs } from '../src/@variables/faqs.js'
import { membershipPlans } from '../src/@variables/membership.js'
import { appLabelsByStatus, siteConfig } from '../src/@variables/site'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

interface Messages { [key: string]: string | Messages }

const ko = JSON.parse(readFileSync(resolve(root, 'src/plugins/i18n/locales/ko.json'), 'utf-8')) as Messages

/** 화면의 $t 와 같은 일을 하는 최소 구현. 이 파일이 쓰는 문구에는 {이름} 끼우기 말고 다른 문법이 없다. */
const t = (key: string, params: Record<string, string | number> = {}): string => {
  const value = key.split('.').reduce<string | Messages | undefined>(
    (node, part) => (node && typeof node === 'object' ? node[part] : undefined),
    ko,
  )

  if (typeof value !== 'string')
    throw new Error(`llms-full: 문구 키가 없다 — ${key}`)

  return value.replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? `{${name}}`))
}

/** 문장 끝 마침표가 빠진 답(관리자 게시판 원문)을 보정한다. */
const sentence = (text: string) => (/[.!?。」)]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`)

const totalActivities = activityGroups.reduce((sum, group) => sum + group.items.length, 0)

/** 기능 1단계 문장의 끼울 값. 화면(pages/features.vue)과 같은 계산. */
const stepParams = {
  groups: activityGroups.length,
  examples: activityGroups.slice(0, 6).map(group => group.category).join(', '),
}

/** 이용 가이드 단계. 화면(pages/guide.vue)과 같은 순서·값. */
const guideSteps = [
  { title: t('guide.step1Title'), body: t('guide.step1Body') },
  { title: t('guide.step2Title'), body: t('guide.step2Body') },
  { title: t('guide.step3Title'), body: t('guide.step3Body', { groups: activityGroups.length }) },
  { title: t('guide.step4Title'), body: t('guide.step4Body') },
  { title: t('guide.step5Title'), body: t('guide.step5Body', { list: commonActivities.map(item => item.name).join(', ') }) },
  { title: t('guide.step6Title'), body: t('guide.step6Body') },
  { title: t('guide.step7Title'), body: t('guide.step7Body') },
]

const ios = siteConfig.apps.ios
const mac = siteConfig.apps.mac

const appLines = [
  ios.status === 'available' ? `- iPhone: ${t('download.iphoneBody')} iOS ${ios.minOs} 이상, 버전 ${ios.version}, 무료. App Store: ${ios.url}` : '',
  mac.status === 'available' ? `- Mac: ${t('download.macBody')} ${t('download.requirementValue')}, 버전 ${mac.version}, 무료. ${t('download.intelNote')}` : '',
  ...appLabelsByStatus('preparing').map(label => `- ${label}: ${t('download.preparing')}`),
  `- ${t('download.webTitle')}: ${t('download.webBody')} ${siteConfig.platformUrl}`,
].filter(Boolean)

export const buildLlmsFull = (): string => `# ${siteConfig.name} (${siteConfig.nameEn}) — 공개 안내 전문

> ${siteConfig.description}

이 파일은 ${siteConfig.url} 공개 사이트에 실린 글을 한곳에 모은 것입니다. 요약은 ${siteConfig.url}/llms.txt 에 있습니다.
가격·혜택·활동 목록은 바뀔 수 있으며, 기준은 각 화면(멤버십·활동 주제)입니다.
서비스 지역: 대한민국.

## ${t('about.title')}

출처: ${siteConfig.url}/about

### ${t('about.whyHeading')}

${t('about.whyP1')}

${t('about.whyP2')}

### ${t('about.whatHeading')}

${t('about.whatP1a')} ${t('about.whatStrong')}${t('about.whatP1b')} ${t('about.whatP1c', { groups: activityGroups.length, activities: totalActivities })}

### ${t('about.diffHeading')}

${differentiators.map(item => `- **${t(item.titleKey)}**: ${t(item.bodyKey)}`).join('\n')}

### ${t('about.goalHeading')}

${t('about.goalP1')}

${t('about.goalP2')}

## ${t('page.featuresTitle')}

출처: ${siteConfig.url}/features

${t('page.featuresLead')}

${serviceSteps.map((step, index) => `### ${index + 1}. ${t(step.titleKey)}

${t(step.bodyKey, stepParams)}`).join('\n\n')}

## ${t('guide.title')}

출처: ${siteConfig.url}/guide

${t('guide.lead', { n: guideSteps.length })}

${guideSteps.map((step, index) => `${index + 1}. **${step.title}**: ${step.body}`).join('\n')}

**${t('guide.rejectStrong')}**: ${t('guide.rejectBody')}

## ${t('member.title')}

출처: ${siteConfig.url}/membership (가격·혜택은 이 화면이 기준입니다)

${t('member.lead')}

${membershipPlans.map(plan => `- **${plan.name}**: ${plan.price} / ${plan.period} — ${plan.summary}${plan.features.length
  ? ` (${plan.features.map(feature => `${feature.available ? '' : '없음: '}${t(feature.labelKey, feature.labelParams ?? {})}`).join(', ')})`
  : ''}`).join('\n')}

- ${t('member.diffSameStrong')} ${t('member.diffSameRest')}
- ${t('member.diffPeriodPre')} ${t('member.diffPeriodStrong')}${t('member.diffPeriodRest')}
- ${t('member.kindsCoreStrong')}${t('member.kindsCoreRest')} ${t('member.kindsOptStrong')}${t('member.kindsOptRest')}
- ${t('member.kindsCommonPre')} ${t('member.kindsCommonStrong')}${t('member.kindsCommonRest')}
- ${t('member.groupNote')}
- ${t('member.refundNote')} 원문: ${siteConfig.policyUrl}

## ${t('page.activitiesTitle')}

출처: ${siteConfig.url}/activities

활동 주제 ${activityGroups.length}개, 세부 활동 ${totalActivities}개. 활동마다 인증 수단(사진·영상·텍스트)이 정해져 있고, 수행 직후의 원본만 인증으로 인정합니다.

${commonActivities.length
? `### 공통 활동(회원 등록 시 모두에게 주어짐)

${commonActivities.map(item => `- ${item.name}: ${sentence(item.description)} 인증: ${item.proof}`).join('\n')}

`
: ''}${activityGroups.map(group => `### ${group.title}

출처: ${siteConfig.url}/activities/${group.slug}

${group.intro}${group.targets.length ? ` 추천 대상: ${group.targets.join(', ')}.` : ''}

${group.items.map(item => `- ${item.name}${item.required ? '(기본)' : '(선택)'}: ${sentence(item.description)} 인증: ${item.proof}`).join('\n')}`).join('\n\n')}

## ${t('page.faqTitle')}

출처: ${siteConfig.url}/faq

${faqs.map(faq => `### ${faq.question}

${sentence(faq.answer)}`).join('\n\n')}

## ${t('download.title')}

출처: ${siteConfig.url}/download

${appLines.join('\n')}

## 문의

- 이용 문의: ${siteConfig.contact.help}
- 제휴 문의(기업·학교·공공기관): ${siteConfig.contact.partnership} · ${siteConfig.url}/partnership
- 불법촬영물 등 신고: ${siteConfig.contact.report}
`
