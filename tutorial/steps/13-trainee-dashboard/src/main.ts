import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

const app = createApp(App)

// Pinia before the router: chapter 09's route guard uses a store.
app.use(createPinia())
app.use(router)

app.mount('#app')
