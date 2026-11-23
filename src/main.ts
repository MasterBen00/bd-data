import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import './style.css'
import App from './App.vue'
import HomePage from './pages/HomePage.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomePage },
    { path: '/indicator/:id', name: 'indicator', component: () => import('./pages/IndicatorPage.vue') },
    { path: '/topic/:topic', name: 'topic', component: () => import('./pages/TopicPage.vue') },
    { path: '/compare', name: 'compare', component: () => import('./pages/ComparePage.vue') },
    { path: '/fuel', name: 'fuel', component: () => import('./pages/FuelPage.vue') },
    { path: '/fx', name: 'fx', component: () => import('./pages/FxPage.vue') },
    { path: '/sources', name: 'sources', component: () => import('./pages/SourcesPage.vue') },
    { path: '/:pathMatch(.*)*', name: 'notfound', component: () => import('./pages/NotFound.vue') },
  ],
  scrollBehavior: (to, from, saved) => saved ?? (to.path === from.path ? undefined : { top: 0 }),
})

createApp(App).use(router).mount('#app')
