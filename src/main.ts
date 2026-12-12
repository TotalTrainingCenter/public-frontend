import '@/utils/polyfills'

import { createApp } from 'vue'

import App from '@/App.vue'
import { setupAutoReloadOnStaleAssets } from '@core/utils/autoReloadOnStaleAssets'
import { setupVersionCheck } from '@core/utils/versionCheck'
import { registerPlugins } from '@core/utils/plugins'
import { router } from '@/plugins/1.router'

// Styles
import '@core/scss/template/index.scss'
import '@styles/styles.scss'

// Create vue app
const app = createApp(App)

// 배포로 지워진 옛 화면 조각을 부르다 실패하면 새로고침한다. 첫 화면을 받는 중에도 잡히게 먼저 건다.
setupAutoReloadOnStaleAssets(router)
setupVersionCheck()

// Register plugins
registerPlugins(app)

// Mount vue app
app.mount('#app')
