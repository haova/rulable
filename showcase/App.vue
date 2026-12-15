<script setup lang="ts">
import { useHead } from '@unhead/vue';
import { useTheme } from './composables/useTheme';

const { css } = useTheme();

useHead({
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
    <RouterLink to="/" class="brand" aria-label="Rulable">Rulable</RouterLink>
    <nav class="header-nav">
      <RouterLink to="/">Home</RouterLink>
      <RouterLink to="/theme/">Theme</RouterLink>
      <a href="https://github.com/haova/rulable">GitHub</a>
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
</template>
