import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import i18n, { getLocale } from './i18n'

const app = createApp(App)

app.config.globalProperties.$appName = import.meta.env.VITE_APP_NAME || 'NodeVue Boilerplate'

document.documentElement.setAttribute('lang', getLocale())

app.use(createPinia())
app.use(router)
app.use(i18n)

app.mount('#app')
