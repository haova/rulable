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
    path: '/color/',
    component: () => import('./views/ColorView.vue'),
  },
  {
    path: '/docs/:name/',
    component: () => import('./views/DocView.vue'),
  },
];
