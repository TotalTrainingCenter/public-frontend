import { parse } from 'cookie-es'
import { ofetch } from 'ofetch'
import { getI18n } from '@/plugins/i18n'

export const $api = ofetch.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  retry: 1,
  retryDelay: 500,
  retryStatusCodes: [401, 403],
  async onRequest({ options }) {
    const accessToken = useCookie('accessToken').value
    if (accessToken)
      options.headers.append('Authorization', `Bearer ${accessToken}`)
  },
  async onResponseError({ response }) {
    const cookieExpired = useCookie<boolean>('expired')

    if ([401, 403].includes(response.status)) {
      // 다른 탭에서 새로 로그인했으면 만료로 표시하지 않는다. 표시는 모든 탭이 함께 써서 그 로그인까지 풀린다.
      const shared = parse(document.cookie).accessToken
      if (!shared || shared === useCookie('accessToken').value)
        cookieExpired.value = true
    }
    else {
      // eslint-disable-next-line no-alert
      alert(response._data.message || getI18n().global.t('message.requestFailed'))
    }
  },
})
