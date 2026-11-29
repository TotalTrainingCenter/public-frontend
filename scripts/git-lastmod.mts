/**
 * 고정 페이지의 사이트맵 lastmod 를 git 이력에서 구한다.
 *
 * ══════════════════════════════════════════════════════════════
 *  왜 git 인가
 *
 *  예전에는 고정 페이지 lastmod 를 빌드한 날짜로 적었다. 그러면 글이 그대로여도
 *  배포할 때마다 "오늘 바뀌었다"고 알리게 되고, 검색엔진은 그 값을 믿지 않게 된다.
 *  페이지를 이루는 파일(화면 .vue·한국어 문구 구역)이 마지막으로 바뀐 날을 쓰면
 *  같은 내용을 몇 번 다시 빌드해도 값이 그대로다.
 *
 *  ℹ️ 작성일(%as)을 쓴다. 커밋일(%cs)은 가지를 리베이스할 때마다 바뀐다.
 *  ℹ️ 문구는 한국어(ko.json)만 본다. 색인되는 프리렌더 HTML 이 한국어로 고정돼 있다.
 *  ⚠️ git 이 없거나(도커 빌드 등) 이력이 없으면 undefined 를 돌려준다.
 *     그때는 lastmod 를 아예 빼는 편이 지어낸 날짜보다 낫다.
 * ══════════════════════════════════════════════════════════════
 */
import { execFileSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const KO_LOCALE_FILE = 'src/plugins/i18n/locales/ko.json'

export interface LastmodSource {

  /** 페이지를 이루는 파일·폴더(저장소 루트 기준). */
  files?: string[]

  /** ko.json 의 최상위 구역 이름(예: 'about'). 구역 전체의 마지막 변경일을 본다. */
  localeSections?: string[]

  /** ko.json 안에서 이 페이지 문구 키를 가리키는 정규식(예: '"faq[A-Z]'). 여러 페이지가 섞인 구역(page)용. */
  localeKeyPattern?: string
}

const gitDate = (args: string[]): string | undefined => {
  try {
    const out = execFileSync('git', args, { cwd: root, encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] })
    const first = out.split('\n')[0]?.trim()

    return /^\d{4}-\d{2}-\d{2}$/.test(first ?? '') ? first : undefined
  }
  catch {
    return undefined
  }
}

/** 여러 날짜(YYYY-MM-DD) 중 가장 늦은 것. 모두 비면 undefined. */
export const latestDate = (...dates: (string | undefined | null)[]): string | undefined =>
  dates.filter((date): date is string => Boolean(date)).sort().at(-1)

const cache = new Map<string, string | undefined>()

/** 출처 묶음의 마지막 수정일. */
export const gitLastmod = (source: LastmodSource): string | undefined => {
  const key = JSON.stringify(source)
  if (cache.has(key))
    return cache.get(key)

  const dates: (string | undefined)[] = []

  if (source.files?.length)
    dates.push(gitDate(['log', '-1', '--format=%as', '--', ...source.files]))

  for (const section of source.localeSections ?? [])
    dates.push(gitDate(['log', '-1', '--format=%as', '--no-patch', '-L', `/^  "${section}": {/,/^  }/:${KO_LOCALE_FILE}`]))

  if (source.localeKeyPattern)
    dates.push(gitDate(['log', '-1', '--format=%as', `-G${source.localeKeyPattern}`, '--', KO_LOCALE_FILE]))

  const result = latestDate(...dates)

  cache.set(key, result)

  return result
}

/**
 * 주소 하나의 실제 수정일. 내용 날짜(공개 API 수정 시각 등)와 화면 파일의 git 변경일 중 늦은 쪽.
 * 사이트맵과 화면의 갱신일 표시가 같은 값을 쓰도록 이 함수 하나로 계산한다.
 */
export const routeLastmod = (route: { lastmod?: string; lastmodFrom?: LastmodSource }): string | undefined =>
  latestDate(route.lastmod, route.lastmodFrom ? gitLastmod(route.lastmodFrom) : undefined)
