<script setup lang="ts">
import { useHead } from '@unhead/vue';
import { ref } from 'vue';
import { useTheme } from './composables/useTheme';

const { css, code, theme, toggleTheme } = useTheme();
const isDrawerOpen = ref(false);

useHead({
  htmlAttrs: {
    'data-theme': () => theme.value,
  },
  style: [
    {
      key: 'rulable-theme',
      textContent: () => css.value,
    },
  ],
});
</script>

<template>
  <header class="container">
    <RouterLink to="/" class="brand" aria-label="Rulable">
      <span class="brand-logo" aria-hidden="true"></span>
    </RouterLink>
    <nav class="header-nav">
      <RouterLink to="/color/">Color</RouterLink>
      <a href="https://github.com/haova/rulable">GitHub</a>
      <button type="button" @click="toggleTheme">
        {{ theme === 'light' ? 'Dark' : 'Light' }}
      </button>
    </nav>
  </header>

  <main class="container">
    <RouterView />
  </main>

  <footer class="container">
    <p>
      Rulable &mdash;
      <a href="https://github.com/haova/rulable">github.com/haova/rulable</a>
    </p>
  </footer>

  <button
    type="button"
    class="code-drawer-fab"
    :aria-expanded="isDrawerOpen"
    @click="isDrawerOpen = true"
  >
    code
  </button>

  <div
    v-if="isDrawerOpen"
    class="code-drawer-backdrop"
    @click="isDrawerOpen = false"
  />

  <aside class="code-drawer" :class="{ 'is-open': isDrawerOpen }">
    <div class="code-drawer-header">
      <button
        type="button"
        aria-label="Close code drawer"
        @click="isDrawerOpen = false"
      >
        &times;
      </button>
    </div>
    <pre><code>{{ code }}</code></pre>
  </aside>
</template>
