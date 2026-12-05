import 'vue-router'
declare module 'vue-router' {
  interface RouteMeta {
    action?: string
    subject?: string
    layoutWrapperClasses?: string
    navActiveLink?: RouteLocationRaw
    layout?: 'blank' | 'public'
    unauthenticatedOnly?: boolean
    public?: boolean

    /** 화면 맨 위 로딩 막대를 이 화면에서는 띄우지 않는다(주기적으로 서버에 묻는 화면). */
    hideLoadingIndicator?: boolean
  }
}
