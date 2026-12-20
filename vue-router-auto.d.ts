/*
 * 'vue-router/auto' 형 선언.
 *
 * vue-router 4.6 이 'vue-router/auto' 자리에 빈 선언 파일(모듈 아님)을 싣고 나오면서,
 * unplugin-vue-router 0.8 의 client.d.ts 에 있는 같은 이름의 ambient 선언이 가려졌다
 * (TS2306 "is not a module"). 실행 때는 unplugin-vue-router 가 이 이름을 가상 모듈로
 * 바꿔 주므로 문제가 없고, 형 검사만 깨진다.
 * tsconfig 의 paths 로 이 파일을 가리키게 해 client.d.ts 의 선언 내용을 그대로 옮겨 둔다.
 * unplugin-vue-router 를 올려 'vue-router' + 'vue-router/auto-routes' 로 옮기면 지울 것.
 */
import type { RouteNamedMap } from 'vue-router/auto-routes'
import type {
  NavigationGuardTyped,
  RouteLocationNormalizedLoadedTypedList,
  RouterLinkPropsTyped,
  RouterLinkTyped,
  UseLinkFnTyped,
  _RouterOptions,
  _RouterTyped,
} from 'unplugin-vue-router/types'

export * from 'vue-router'
export type {
  Router,
  RouteLocationNormalized,
  RouteRecordName,
  RouteLocationNormalizedLoaded,
  RouteLocation,
  RouteLocationAsRelativePath,
  RouteLocationRaw,
  RouteLocationResolved,
  RouteParams,
  RouteParamsRaw,
  NavigationGuard,
  NavigationGuardWithThis,
} from 'unplugin-vue-router/types'

export type RouterTyped = _RouterTyped<RouteNamedMap>
export function useRouter(): _RouterTyped<RouteNamedMap>
export function useRoute<
  Name extends keyof RouteNamedMap = keyof RouteNamedMap,
>(name?: Name): RouteLocationNormalizedLoadedTypedList<RouteNamedMap>[Name]
export const useLink: UseLinkFnTyped<RouteNamedMap>
export function onBeforeRouteLeave(guard: NavigationGuardTyped<RouteNamedMap>): void
export function onBeforeRouteUpdate(guard: NavigationGuardTyped<RouteNamedMap>): void
export const RouterLink: RouterLinkTyped<RouteNamedMap>
export const RouterLinkProps: RouterLinkPropsTyped<RouteNamedMap>
export function createRouter(options: _RouterOptions): _RouterTyped<RouteNamedMap>

export { definePage, DataLoaderPlugin, NavigationResult } from 'unplugin-vue-router/runtime'
