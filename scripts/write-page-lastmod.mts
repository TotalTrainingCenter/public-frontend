/**
 * 주소별 마지막 수정일을 `src/@variables/generated/page-lastmod.ts` 로 굽는다.
 *
 * 사이트맵 lastmod 와 같은 계산(scripts/routes.mts 의 lastmod·lastmodFrom)을 쓴다.
 * 화면 끝의 갱신일 표시와 구조화 데이터의 dateModified 가 이 값을 읽는다.
 * ⚠️ 브라우저에는 git 이 없다. 그래서 빌드 앞 단계(fetch:content)에서 미리 구워 둔다.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// ESM 에서는 .mts 를 .mjs 로 적어야 tsx 가 찾는다. 린트 규칙과 맞지 않아 이 줄만 끈다.
// eslint-disable-next-line import/extensions
import { routeLastmod } from './git-lastmod.mjs'
// eslint-disable-next-line import/extensions
import { getRoutes } from './routes.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outFile = resolve(root, 'src/@variables/generated/page-lastmod.ts')

const entries = getRoutes()
  .map(route => [route.path, routeLastmod(route)] as const)
  .filter((entry): entry is readonly [string, string] => Boolean(entry[1]))

mkdirSync(dirname(outFile), { recursive: true })
writeFileSync(outFile, `/**
 * ⚠️ 자동 생성 파일 — 직접 고치지 말 것. scripts/write-page-lastmod.mts 가 매 빌드마다 덮어쓴다.
 * 주소 → 마지막 수정일(YYYY-MM-DD). 사이트맵 lastmod 와 같은 값이다.
 */
export const pageLastmod: Record<string, string> = {
${entries.map(([path, date]) => `  '${path}': '${date}',`).join('\n')}
}
`, 'utf-8')

console.log(`✅ page-lastmod.ts (${entries.length}개 주소)`)
