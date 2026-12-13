import { onScopeDispose } from 'vue'
import { reloadTo } from '@core/utils/autoReloadOnStaleAssets'
import { getI18n } from '@/plugins/i18n'

/**
 * 탭으로 돌아올 때 새 판이 올라갔는지 보고, 올라갔으면 새로 연다.
 *
 * - 화면은 빌드 때 박힌 번호(VITE_BUILD_ID)를 들고 있고, 돌아올 때 dist/version.json 을 캐시 없이 읽어 견준다.
 *   숨어 있는 동안에도 HIDDEN_CHECK_MS 에 한 번까지 본다.
 * - 다르면
 *   - AWAY_MS 넘게 떠나 있었고 건드리면 안 되는 상태가 아니면: 지금 주소 그대로 조용히 새로고침.
 *   - 아니면: 위에 "새 버전이 있어요 · 새로고침" 띠만 띄운다. 누르면 새로고침.
 * - 새로고침은 autoReloadOnStaleAssets 의 쉬는 시간 표시를 같이 쓴다. 서버가 옛 index.html 을 주는 동안
 *   새로고침을 되풀이하지 않는다(그때는 띠로 넘어간다).
 *
 * 건드리면 안 되는 상태: 입력 칸에 포커스가 있거나 글이 적혀 있음(편집기 포함), 대화창(모달)이 열림,
 * 그리고 각 화면이 registerUpdateBlocker 로 등록한 것(채팅 입력 중·AI 답변 받는 중·파일 올리는 중 등).
 */
const BUILD_ID: string = import.meta.env.VITE_BUILD_ID ?? ''

// 이만큼 넘게 떠나 있었으면 조용히 새로고침해도 하던 일을 끊지 않는다고 본다.
const AWAY_MS = 5 * 60 * 1000

// 숨어 있는 동안 확인하는 간격의 최소.
const HIDDEN_CHECK_MS = 30 * 60 * 1000

// 탭을 자주 오갈 때 확인을 이보다 자주 하지 않는다(오래 떠나 있었으면 바로 본다).
const MIN_CHECK_GAP_MS = 60 * 1000

const BANNER_ID = 'app-update-banner'

type UpdateBlocker = () => boolean

const blockers = new Set<UpdateBlocker>()

/**
 * 지금 새로고침하면 안 되는 상태를 알려 주는 함수를 등록한다. 돌려준 함수를 부르면 등록을 푼다.
 * 예) registerUpdateBlocker(() => sending.value || !!draft.value.trim())
 */
export const registerUpdateBlocker = (blocker: UpdateBlocker) => {
  blockers.add(blocker)

  return () => {
    blockers.delete(blocker)
  }
}

/** 컴포넌트 setup 에서 쓴다. 컴포넌트가 사라지면 등록도 풀린다. */
export const useUpdateBlocker = (blocker: UpdateBlocker) => {
  onScopeDispose(registerUpdateBlocker(blocker))
}

const isEditable = (element: Element | null) => {
  if (!element)
    return false
  if (element instanceof HTMLTextAreaElement)
    return !element.readOnly && !element.disabled
  if (element instanceof HTMLInputElement)
    return !element.readOnly && !element.disabled && !['button', 'checkbox', 'radio', 'submit', 'reset', 'range', 'color', 'file', 'hidden'].includes(element.type)

  return (element as HTMLElement).isContentEditable
}

const isShown = (element: Element) => element.getClientRects().length > 0

// 편집기에 사진·영상만 넣은 글도 쓰는 중이다(글자가 없어도).
const hasText = (element: Element) => element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement
  ? !!element.value.trim()
  : !!element.textContent?.trim() || !!element.querySelector('img, video')

/** 지금 새로고침하면 쓰던 것이 사라지는 상태인지. 옛 조각 실패(autoReloadOnStaleAssets)도 같은 기준을 쓴다. */
export const isBusy = () => {
  if (isEditable(document.activeElement))
    return true
  if (document.querySelector('.v-overlay--active .v-dialog'))
    return true

  // 포커스를 옮겼어도 적어 둔 글이 남아 있으면 지우지 않는다(검색 칸에 남은 글도 같이 걸리지만 띠로 넘어갈 뿐이다).
  if ([...document.querySelectorAll('input, textarea, [contenteditable="true"]')].some(element => isEditable(element) && isShown(element) && hasText(element)))
    return true

  for (const blocker of blockers) {
    try {
      if (blocker())
        return true
    }
    catch {}
  }

  return false
}

const fetchLatestBuild = async (): Promise<string | null> => {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: 'no-store' })
    if (!response.ok)
      return null

    const body = await response.json()

    return typeof body?.build === 'string' ? body.build : null
  }
  catch {
    return null
  }
}

/**
 * 위에 새 판 띠를 띄운다. 'stale' 은 옛 판이라 방금 누른 기능을 열지 못했을 때 — 쓰던 것을 저장한 뒤 새로고침하라고 알린다.
 * 이미 떠 있으면 문구만 바꾼다.
 */
export const showBanner = (kind: 'available' | 'stale' = 'available') => {
  const { t } = getI18n().global
  const message = kind === 'stale' ? t('versionCheck.stale') : t('versionCheck.available')

  const shown = document.getElementById(BANNER_ID)
  if (shown) {
    if (kind === 'stale') {
      const label = shown.querySelector('span')
      if (label)
        label.textContent = message
    }

    return
  }

  const banner = document.createElement('div')

  banner.id = BANNER_ID
  banner.setAttribute('role', 'status')
  Object.assign(banner.style, {
    // 좌우를 12px 씩 띄우고 가운데로. 좁은 화면에서도 반 폭으로 줄어들지 않는다.
    position: 'fixed',
    top: '12px',
    left: '12px',
    right: '12px',
    marginInline: 'auto',
    inlineSize: 'fit-content',
    zIndex: '3000',
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8px 12px',
    boxSizing: 'border-box',
    padding: '8px 8px 8px 16px',
    borderRadius: '8px',
    background: 'rgb(var(--v-theme-primary))',
    color: 'rgb(var(--v-theme-on-primary))',
    boxShadow: '0 4px 16px rgba(0,0,0,.2)',
    fontSize: '14px',
    lineHeight: '1.4',
  })

  const text = document.createElement('span')

  text.textContent = message

  const reload = document.createElement('button')

  reload.type = 'button'
  reload.textContent = t('versionCheck.reload')
  reload.style.cssText = 'padding:4px 12px;border:0;border-radius:6px;background:rgb(var(--v-theme-on-primary));color:rgb(var(--v-theme-primary));font-weight:600;cursor:pointer'

  // 사람이 누른 새로고침은 쉬는 시간과 상관없이 한다.
  reload.addEventListener('click', () => window.location.reload())

  const dismiss = document.createElement('button')

  dismiss.type = 'button'
  dismiss.textContent = '✕'
  dismiss.setAttribute('aria-label', t('versionCheck.dismiss'))
  dismiss.style.cssText = 'padding:4px 8px;border:0;background:transparent;color:inherit;cursor:pointer'
  dismiss.addEventListener('click', () => banner.remove())

  banner.append(text, reload, dismiss)
  document.body.append(banner)
}

let hiddenAt: number | null = null
let lastCheckAt = 0
let checking = false

/** 새 판이면 조용히 새로 열거나(떠나 있었고 바쁘지 않을 때) 띠를 띄운다. */
const check = async (awayMs: number) => {
  if (checking)
    return

  checking = true
  try {
    const latest = await fetchLatestBuild()

    lastCheckAt = Date.now()
    if (!latest || latest === BUILD_ID)
      return

    if (awayMs >= AWAY_MS && !isBusy() && reloadTo(`new build ${latest}`))
      return

    showBanner()
  }
  finally {
    checking = false
  }
}

export function setupVersionCheck() {
  // 개발 서버에는 version.json 이 없다.
  if (import.meta.env.DEV || !BUILD_ID)
    return

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now()

      return
    }

    const away = hiddenAt === null ? 0 : Date.now() - hiddenAt

    hiddenAt = null
    if (away >= AWAY_MS || Date.now() - lastCheckAt >= MIN_CHECK_GAP_MS)
      check(away)
  })

  // 숨어 있는 동안에도 가끔 본다. 오래 숨어 있었으면 사람이 안 보는 사이에 새로 열어 둔다.
  setInterval(() => {
    if (document.visibilityState !== 'hidden' || hiddenAt === null)
      return
    if (Date.now() - lastCheckAt < HIDDEN_CHECK_MS)
      return

    check(Date.now() - hiddenAt)
  }, 60 * 1000)
}
