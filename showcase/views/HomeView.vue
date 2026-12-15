<script setup lang="ts">
import { useHead } from '@unhead/vue';
import readme from '../../README.md?raw';
import { renderMarkdown } from '../utils/markdown';

const html = renderMarkdown(readme);

useHead({
  title: 'Rulable',
});
</script>

<template>
  <article class="prose" v-html="html"></article>
</template>
