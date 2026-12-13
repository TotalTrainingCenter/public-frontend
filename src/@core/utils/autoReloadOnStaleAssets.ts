import type { Router } from 'vue-router'
import { isBusy, showBanner } from '@core/utils/versionCheck'

/**
 * 배포 뒤 열어 둔 탭이 지워진 옛 화면 조각(assets)을 부르다 실패하면 한 번 새로고침한다.
 *
 * 새 판이 올라가면 옛 판의 조각 파일은 서버에서 사라진다. 그래서 오래 열어 둔 탭은 아직 안 연
 * 화면으로 옮길 때 조각을 못 받아 빈 화면이 된다.
 *
 * 잡는 곳은 네 군데다. 브라우저·경로마다 실패가 나오는 곳이 달라서 하나만 받으면 샌다.
 * 화면을 옮기다 실패하면 지금 주소가 아니라 가려던 주소로 새로 연다.
 *
 * 화면을 옮기는 중이 아니면(사진 넣기·신분증 가림·코드 강조처럼 화면 안에서 부른 조각) 쓰던 것이 있을 수 있다.
 * 그때 쓰는 중(versionCheck 의 isBusy)이면 새로고침하지 않고 "새 버전이 있어 이 기능을 열 수 없다" 띠만 띄운다.
 * 회원이 저장한 뒤 띠의 새로고침을 누르면 된다. 쓰는 중이 아니면 지금처럼 새로고침한다.
 * - 라우터의 onError: 화면 조각을 못 받으면 여기로 온다.
 * - vite:preloadError: 미리 받기(modulepreload·CSS)가 실패할 때 Vite 가 낸다.
 * - unhandledrejection: 라우터 밖에서 부른 import() 실패.
 * - error(잡기 단계): <script>·<link> 로 부른 조각이 없을 때.
 *
 * ⚠️ 새로고침은 시각을 적어 두고 COOLDOWN_MS 안에는 다시 하지 않는다. 진짜로 깨진 판이면
 *    계속 새로고침만 돌기 때문이다. 예전에는 한 번 적으면 지우지 않아서, 같은 탭에서
 *    두 번째 배포 뒤에는 다시 고치지 않았다.
 */
const KEY = 'app:stale-reload-at'
const OLD_KEY = 'app:reload-once'
const COOLDOWN_MS = 60_000

// 브라우저마다 문구가 다르다. 소문자로 견준다.
const CHUNK_ERRORS = [
  'failed to fetch dynamically imported module', // 크롬·엣지
  'importing a module script failed', // 사파리
  'error loading dynamically imported module', // 파이어폭스
  'unable to preload css', // Vite 의 CSS 미리 받기
  'loading chunk',
  'chunkloaderror',
]

const isChunkLoadIssue = (error: unknown) => {
  const message = String((error as any)?.message ?? error ?? '').toLowerCase()

  return CHUNK_ERRORS.some(text => message.includes(text))
}

let reloading = false

/**
 * 쉬는 시간 안이 아니면 시각을 적고 true.
 * 저장소를 못 쓰면(막은 브라우저·샌드박스 iframe) false — 쉬는 시간을 적을 수 없어 깨진 판에서 새로고침이
 * 끝없이 돈다. 그때는 부르는 쪽이 띠를 띄우고, 새로고침은 사람이 누른다.
 */
const mayReload = () => {
  if (reloading)
    return false

  try {
    sessionStorage.removeItem(OLD_KEY)

    const last = Number(sessionStorage.getItem(KEY) ?? 0)
    if (last && Date.now() - last < COOLDOWN_MS)
      return false

    sessionStorage.setItem(KEY, String(Date.now()))
  }
  catch {
    return false
  }

  reloading = true

  return true
}

/**
 * 쉬는 시간(COOLDOWN_MS) 안이 아니면 새로고침하고 true. 새 판 확인(versionCheck)도 같은 표시를 써서
 * 둘이 번갈아 새로고침을 되풀이하지 않는다.
 */
export const reloadTo = (reason: string, href?: string): boolean => {
  if (!mayReload())
    return false

  console.warn('[auto-reload]', reason)

  if (href && href !== window.location.href)
    window.location.assign(href)
  else
    window.location.reload()

  return true
}

export function setupAutoReloadOnStaleAssets(router?: Router) {
  /*
   * 지금 가는 중인 화면의 주소. 조각 실패는 vite:preloadError 가 라우터보다 먼저 올 때가 많아서,
   * 어느 쪽에서 잡든 이 주소로 새로 열어야 눌렀던 이동이 사라지지 않는다.
   */
  let pendingHref: string | undefined

  /**
   * 조각을 못 받았을 때 한 곳에서 정한다. 화면을 옮기는 중이면 가려던 주소로 새로 열고(지금 화면은 어차피 떠난다),
   * 아니면 쓰는 중일 때 띠만 띄운다. 새로고침을 못 했으면(쉬는 시간·저장소 없음) 역시 띠로 넘어간다.
   * 새로고침했으면 true.
   */
  const recover = (reason: string): boolean => {
    if (!pendingHref && isBusy()) {
      showBanner('stale')

      return false
    }
    if (reloadTo(reason, pendingHref))
      return true

    showBanner('stale')

    return false
  }

  if (router) {
    router.beforeEach(to => {
      pendingHref = new URL(router.resolve(to).href, window.location.origin).href
    })
    router.afterEach(() => {
      pendingHref = undefined
    })
    router.onError(error => {
      if (isChunkLoadIssue(error))
        recover(`router: ${(error as any)?.message ?? error}`)
    })
  }

  window.addEventListener('vite:preloadError', event => {
    // 기본 동작은 오류를 다시 던지는 것이다. 새로고침할 때만 막는다 — 안 할 때는 부른 쪽의 catch 가 받아야 한다.
    if (recover(`vite:preloadError: ${(event as any).payload?.message ?? ''}`))
      event.preventDefault()
  })

  window.addEventListener('unhandledrejection', event => {
    if (isChunkLoadIssue(event.reason))
      recover(`unhandledrejection: ${(event.reason as any)?.message ?? event.reason}`)
  })

  window.addEventListener(
    'error',
    event => {
      const target = event.target as any
      const url: string | undefined = target?.src || target?.href
      if (!url)
        return

      const isAppAsset = url.includes('/assets/') && (url.endsWith('.js') || url.endsWith('.css'))

      if (isAppAsset)
        recover(`resource error: ${url}`)
    },
    true,
  )
}
