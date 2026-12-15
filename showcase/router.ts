import type { RouteRecordRaw } from 'vue-router';

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('./views/HomeView.vue'),
  },
  {
    path: '/theme/',
    component: () => import('./views/ThemeView.vue'),
  },
  {
    path: '/docs/:name/',
    component: () => import('./views/DocView.vue'),
  },
];
